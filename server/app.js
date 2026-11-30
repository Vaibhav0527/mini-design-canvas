import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import canvasRoutes from './routes/canvasRoutes.js';
import authRoutes from './routes/authRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import { requireAccountAccess, requireTrustedOrigin } from './middleware/accountAccess.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

const app = express();
app.set('trust proxy', 1);

const allowedOrigin = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/+$/, '');

// Allow requests from the frontend origin
app.use(
  cors({
    origin: allowedOrigin,
    credentials: true,
  })
);

app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);

// Root status endpoint
app.get('/', (req, res) => {
  res.status(200).json({ status: 'ok', message: 'Mini Design Canvas API is running' });
});

// Health check endpoint to verify server and database status
app.get('/api/health', (req, res) => {
  const isConnected = mongoose.connection.readyState === 1;
  res.status(200).json({
    status: 'ok',
    database: isConnected ? 'connected' : 'disconnected',
  });
});

// Mount canvas CRUD REST API routes
app.use('/api/canvases', requireTrustedOrigin, requireAccountAccess(), express.json({ limit: '15mb' }), canvasRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
