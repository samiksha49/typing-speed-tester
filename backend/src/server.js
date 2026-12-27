import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import { query, pool } from './db.js';
import authRoutes from './routes/auth.js';
import passageRoutes from './routes/passages.js';
import resultRoutes from './routes/results.js';
import leaderboardRoutes from './routes/leaderboard.js';

dotenv.config();
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 24) {
  console.error('JWT_SECRET must be set in backend/.env and contain at least 24 characters.');
  process.exit(1);
}
const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '20kb' }));
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 30 }), authRoutes);
app.get('/api/health', async (_req, res) => {
  try { await query('SELECT 1'); res.json({ status: 'ok', database: 'connected' }); }
  catch { res.status(503).json({ status: 'error', database: 'unavailable' }); }
});
app.use('/api/passages', passageRoutes);
app.use('/api/results', resultRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use((req, res) => res.status(404).json({ message: `Route not found: ${req.method} ${req.path}` }));
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ message: 'Something went wrong on the server.' });
});
const port = Number(process.env.PORT) || 4000;
const server = app.listen(port, () => console.log(`TypeMaster API running at http://localhost:${port}`));
process.on('SIGINT', async () => { server.close(); await pool.end(); process.exit(0); });
