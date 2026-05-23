import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { generalLimiter } from './middleware/rateLimiter.middleware.js';
import { requestId } from './middleware/requestId.middleware.js';
import { errorHandler } from './middleware/errorHandler.middleware.js';
import { authRoutes } from './routes/auth.routes.js';
import { pageRoutes } from './routes/pages.routes.js';
import { tokenRoutes } from './routes/tokens.routes.js';
import { assetRoutes } from './routes/assets.routes.js';
import { marketplaceRoutes } from './routes/marketplace.routes.js';
import { projectRoutes } from './routes/projects.routes.js';
export function createApp(): express.Application {
  const app = express();

  app.use(helmet());

  app.use(
    cors({
      origin:
        process.env['NODE_ENV'] === 'production'
          ? process.env['APP_URL']
          : ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:5175', 'http://localhost:4173'],
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  app.use(generalLimiter);
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: false, limit: '2mb' }));
  app.use(requestId);

  app.get('/health', (_req, res) => {
    res.status(200).json({
      data: { status: 'ok', timestamp: new Date().toISOString() },
      requestId: res.getHeader('x-request-id'),
    });
  });

  app.get('/test', (_req, res) => res.json({ ok: true }));

  console.log('[app] mounting auth routes');
  app.use('/auth', authRoutes);
  app.use('/pages', pageRoutes);
  app.use('/tokens', tokenRoutes);
  app.use('/assets', assetRoutes);
  app.use('/marketplace', marketplaceRoutes);
  app.use('/projects', projectRoutes);
  console.log('[app] auth routes mounted');

  app.use(errorHandler);

  return app;
}