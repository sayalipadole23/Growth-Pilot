import mongoose from 'mongoose';

export function isDBConnected() {
  return mongoose.connection.readyState === 1;
}

export async function connectDB(uri) {
  const mongoUri = uri || process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/growthpilot';
  mongoose.set('strictQuery', true);
  await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 6000,
    socketTimeoutMS: 20000,
  });
  return mongoose.connection;
}
