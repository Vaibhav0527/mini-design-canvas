import mongoose from 'mongoose';

/**
 * Connects the application to MongoDB Atlas using MONGODB_URI.
 */
async function connectDB() {
  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri) {
    throw new Error('MONGODB_URI is missing in server/.env');
  }

  try {
    const connection = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 8000,
    });
    console.log(`MongoDB connected: ${connection.connection.host}`);
  } catch (error) {
    if (
      error.message.includes('whitelist') ||
      error.message.includes('Could not connect to any servers') ||
      error.message.includes('alert number 80') ||
      error.message.includes('tlsv1 alert')
    ) {
      console.error(
        'MongoDB Atlas connection blocked by IP Whitelist. Go to MongoDB Atlas -> Network Access -> Add IP Address -> Allow Access from Anywhere (0.0.0.0/0).'
      );
    }
    throw error;
  }
}

export default connectDB;
