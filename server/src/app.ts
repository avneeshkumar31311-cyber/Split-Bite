import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { env } from './config/env.js';
import { getFoodProvider } from './providers/providerFactory.js';
import { authRouter } from './routes/authRoutes.js';
import { historyRouter } from './routes/historyRoutes.js';
import { restaurantRouter } from './routes/restaurantRoutes.js';
import { roomRouter } from './routes/roomRoutes.js';
import { settlementRouter } from './routes/settlementRoutes.js';
import { errorHandler } from './utils/errors.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(
    cors({
      origin: env.CLIENT_URL.split(',').map((s) => s.trim()),
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));

  app.use(
    '/api',
    rateLimit({
      windowMs: 60 * 1000,
      max: 240,
      standardHeaders: true,
      legacyHeaders: false,
    }),
  );

  app.get('/api/health', (_req, res) => {
    const provider = getFoodProvider();
    res.json({
      ok: true,
      data: {
        status: 'healthy',
        provider: provider.getMeta(),
        timestamp: new Date().toISOString(),
      },
    });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/restaurants', restaurantRouter);
  app.use('/api/rooms', roomRouter);
  app.use('/api/settlements', settlementRouter);
  app.use('/api/history', historyRouter);

  app.use((_req, res) => {
    res.status(404).json({ ok: false, error: { message: 'Route not found', code: 'NOT_FOUND' } });
  });

  app.use(errorHandler);
  return app;
}
