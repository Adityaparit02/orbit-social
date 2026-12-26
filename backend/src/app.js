import compression from 'compression';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { isDBConnected } from './config/db.js';
import { env } from './config/env.js';
import { errorHandler, notFound } from './middleware/errors.js';
import { authRoutes } from './routes/authRoutes.js';
import { postRoutes } from './routes/postRoutes.js';

export const app = express();

// Render puts one proxy in front of the app; this gives the rate limiter real client IPs.
app.set('trust proxy', 1);

// The front end is on another domain, so it must be allowed to load post images.
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: env.clientOrigins, maxAge: 86_400 }));
app.use(compression());
app.use(express.json({ limit: '20kb' }));

app.get('/', (_req, res) => res.json({ name: 'Orbit Social API', health: '/api/health' }));
app.get('/api/health', (_req, res) => {
  const ok = isDBConnected();
  res.status(ok ? 200 : 503).json({ status: ok ? 'ok' : 'database unavailable' });
});
app.use('/api/auth', authRoutes);
app.use('/api/posts', postRoutes);

app.use(notFound);
app.use(errorHandler);
