import 'dotenv/config';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';
import { seedDatabase } from './seed/seedData.js';

const PORT = Number(process.env.PORT) || 5000;

let httpServer = null;
let mongodInstance = null;
let shuttingDown = false;
let reconnectingDb = false;

function getSafeEmbeddedDbPath() {
  // Store WiredTiger files outside OneDrive so cloud file sync never locks/crashes mongod
  const baseDir = process.env.LOCALAPPDATA || os.tmpdir();
  const safePath = path.join(baseDir, 'growthpilot-mongodb');
  const legacyPath = path.resolve(process.cwd(), '.mongodb-data');

  if (!fs.existsSync(safePath) && fs.existsSync(legacyPath)) {
    try {
      fs.mkdirSync(safePath, { recursive: true });
      fs.cpSync(legacyPath, safePath, {
        recursive: true,
        filter: (src) => path.basename(src) !== 'mongod.lock',
      });
      console.log(`Migrated embedded MongoDB data out of OneDrive -> ${safePath}`);
    } catch (err) {
      console.warn('Could not migrate legacy .mongodb-data, starting fresh DB:', err.message);
    }
  }

  fs.mkdirSync(safePath, { recursive: true });
  return safePath;
}

async function startEmbeddedMongoAndConnect() {
  const { MongoMemoryServer } = await import('mongodb-memory-server');
  const dbPath = getSafeEmbeddedDbPath();
  const lockFile = path.join(dbPath, 'mongod.lock');

  try {
    mongodInstance = await MongoMemoryServer.create({
      instance: {
        dbPath,
        storageEngine: 'wiredTiger',
      },
    });
    console.log(`Connected to persistent embedded MongoDB (${dbPath})`);
  } catch (err) {
    if (String(err.message).includes('DBPathInUse')) {
      // Check if lock is stale from a crash or truly in use; fallback cleanly if locked
      if (fs.existsSync(lockFile) && fs.readFileSync(lockFile, 'utf8').trim() === '') {
        fs.unlinkSync(lockFile);
        mongodInstance = await MongoMemoryServer.create({
          instance: { dbPath, storageEngine: 'wiredTiger' },
        });
      } else {
        console.warn('Primary DB path busy; starting clean ephemeral MongoDB instance.');
        mongodInstance = await MongoMemoryServer.create();
      }
    } else {
      throw err;
    }
  }

  await connectDB(mongodInstance.getUri());

  // Self-heal if embedded mongod exits unexpectedly
  const child = mongodInstance?.instanceInfo?.instance?.childProcess;
  if (child) {
    child.once('exit', async (code) => {
      if (shuttingDown || reconnectingDb) return;
      reconnectingDb = true;
      console.warn(`Embedded mongod exited unexpectedly (code ${code}). Restarting MongoDB...`);
      try {
        await mongoose.disconnect().catch(() => {});
        await startEmbeddedMongoAndConnect();
        await seedDatabase();
      } catch (err) {
        console.error('Failed to recover embedded MongoDB:', err.message);
      } finally {
        reconnectingDb = false;
      }
    });
  }
}

async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`\nReceived ${signal}, shutting down GROWTHPILOT server cleanly...`);

  try {
    if (httpServer) {
      await new Promise((resolve) => httpServer.close(resolve));
    }
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
    if (mongodInstance) {
      await mongodInstance.stop();
    }
  } catch (err) {
    console.error('Error during shutdown:', err.message);
  } finally {
    process.exit(0);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Promise Rejection:', reason);
});

async function start() {
  let usingEmbedded = false;

  if (process.env.MONGODB_URI && process.env.USE_EMBEDDED_MONGO !== 'true') {
    try {
      await connectDB(process.env.MONGODB_URI);
      console.log('Connected to MongoDB');
    } catch (err) {
      if (process.env.MONGODB_URI.includes('127.0.0.1') || process.env.MONGODB_URI.includes('localhost')) {
        console.warn('Local MongoDB not reachable, starting persistent embedded MongoDB...');
        usingEmbedded = true;
      } else {
        throw err;
      }
    }
  } else {
    usingEmbedded = true;
  }

  if (usingEmbedded) {
    await startEmbeddedMongoAndConnect();
  }

  await seedDatabase();

  const app = createApp();
  httpServer = app.listen(PORT, () => {
    console.log(`GROWTHPILOT server listening on http://localhost:${PORT}`);
  });

  httpServer.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`Port ${PORT} is already in use by another process.`);
    } else {
      console.error('HTTP server error:', err);
    }
    shutdown('SERVER_ERROR');
  });
}

start().catch((err) => {
  console.error('Failed to start GROWTHPILOT server:', err);
  shutdown('STARTUP_ERROR');
});
