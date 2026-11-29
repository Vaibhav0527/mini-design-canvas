import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import canvasRoutes from './routes/canvasRoutes.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

const app = express();

// Allow requests from the frontend origin
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
  })
);

// Parse incoming JSON request bodies (15mb limit to support imported images)
app.use(express.json({ limit: '15mb' }));

// Health check endpoint to verify server and database status
app.get('/api/health', (req, res) => {
  const isConnected = mongoose.connection.readyState === 1;
  res.status(200).json({
    status: 'ok',
    database: isConnected ? 'connected' : 'disconnected',
  });
});

// Mount canvas CRUD REST API routes
app.use('/api/canvases', canvasRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
