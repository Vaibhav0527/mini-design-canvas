import mongoose from 'mongoose';

/**
 * Connects the application to MongoDB Atlas using MONGODB_URI.
 */
async function connectDB() {
  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri) {
    throw new Error('MONGODB_URI is missing in server/.env');
  }

  const connection = await mongoose.connect(mongoUri);
  console.log(`MongoDB connected: ${connection.connection.host}`);
}

export default connectDB;
