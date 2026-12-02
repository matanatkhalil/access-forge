import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import cors from 'cors';

// Create the ESM equivalent of __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Point to the root .env (one folder up from /server)
dotenv.config({ path: path.resolve(__dirname, '../.env') });

if (!process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be set');
}

import pool from './db/db.js';
import boardsRouter from './routes/boards.js'; // Import AAC boards router
import authRouter from './routes/auth.js';

const app = express();
const PORT = process.env.PORT || 5000;
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

// Health Check Route
app.get('/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');

    res.status(200).json({
      status: 'ok',
      message: 'Access Forge Server is healthy',
      database: 'connected',
      environment: process.env.NODE_ENV,
    });
  } catch (error) {
    console.error('Health check failed:', error.message);

    res.status(503).json({
      status: 'error',
      message: 'Database connection failed',
      database: 'disconnected',
      environment: process.env.NODE_ENV,
    });
  }
});

// AAC Board Routes
app.use('/api/aac', boardsRouter);
app.use('/api', authRouter);

app.listen(PORT, '0.0.0.0', async () => {
  console.log(`Server running on http://localhost:${PORT}`);

  try {
    const res = await pool.query('SELECT NOW()');
    console.log('Database Connected:', res.rows[0].now);
  } catch (error) {
    console.error('Database connection error:', error.message);
  }

  if (process.env.NODE_ENV === 'development') {
    console.log('Dev Mode: Detailed logging enabled');
  } else {
    console.log('Production Mode: Performance optimized');
  }
});
