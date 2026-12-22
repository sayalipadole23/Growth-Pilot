import mongoose from 'mongoose';
import { connectDB } from '../server/src/config/db.js';
import { createApp } from '../server/src/app.js';
import { seedDatabase } from '../server/src/seed/seedData.js';

const app = createApp();
let initPromise = null;

async function ensureReady() {
  if (mongoose.connection.readyState === 1) return;
  if (!initPromise) {
    initPromise = (async () => {
      if (!process.env.MONGODB_URI) {
        throw new Error('MONGODB_URI environment variable is required for Vercel deployment.');
      }
      await connectDB(process.env.MONGODB_URI);
      await seedDatabase();
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  await initPromise;
}

export default async function handler(req, res) {
  try {
    await ensureReady();
    return app(req, res);
  } catch (err) {
    console.error('[Vercel API Handler Error]:', err.message);
    return res.status(500).json({
      message: err.message || 'Database initialization failed',
    });
  }
}
