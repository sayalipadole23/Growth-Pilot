import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';
import { seedDatabase } from './seed/seedData.js';

const PORT = process.env.PORT || 5000;

async function start() {
  let usingEmbedded = false;

  if (process.env.MONGODB_URI && process.env.USE_EMBEDDED_MONGO !== 'true') {
    try {
      await connectDB(process.env.MONGODB_URI);
      console.log('Connected to MongoDB');
    } catch (err) {
      if (process.env.MONGODB_URI.includes('127.0.0.1') || process.env.MONGODB_URI.includes('localhost')) {
        console.warn('Local MongoDB not reachable, starting embedded MongoDB instance...');
        usingEmbedded = true;
      } else {
        throw err;
      }
    }
  } else {
    usingEmbedded = true;
  }

  if (usingEmbedded) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const dbPath = path.resolve(process.cwd(), '.mongodb-data');
    if (!fs.existsSync(dbPath)) {
      fs.mkdirSync(dbPath, { recursive: true });
    }
    const mongod = await MongoMemoryServer.create({
      instance: {
        dbPath,
        storageEngine: 'wiredTiger',
      },
    });
    await connectDB(mongod.getUri());
    console.log('Connected to persistent embedded MongoDB (.mongodb-data)');
    await seedDatabase();
  }

  const app = createApp();
  app.listen(PORT, () => {
    console.log(`WorkSpace AI server listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
