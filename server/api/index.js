import 'dotenv/config';
import app from '../app.js';
import connectDB from '../config/db.js';

let dbPromise = null;

export default async function handler(req, res) {
  if (!dbPromise) {
    dbPromise = connectDB().catch((err) => {
      dbPromise = null;
      console.error('MongoDB connection error:', err.message);
    });
  }
  await dbPromise;
  return app(req, res);
}
