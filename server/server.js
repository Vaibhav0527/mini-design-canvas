import 'dotenv/config';
import app from './app.js';
import connectDB from './config/db.js';

const PORT = process.env.PORT || 5000;

async function startServer() {
  // Start listening immediately so health check and API endpoints are reachable
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });

  try {
    await connectDB();
  } catch (error) {
    console.warn(
      '⚠️ MongoDB Atlas initial connection failed. The server will keep running and retry when Atlas Network Access is updated.'
    );
  }
}

startServer();
