import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { env } from './config/environment.ts';
import { errorHandler } from './middleware/errorHandler.ts';
import { apiRateLimiter } from './middleware/rateLimiter.ts';
import { apiRouter, healthHandler } from './routes/index.ts';

export function createApp(): Express {
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false, // Controlled separately so Vite/YouTube IFrame Player embeds work cleanly
      crossOriginEmbedderPolicy: false,
    })
  );

  app.use(
    cors((req, callback) => {
      const origin = req.header('origin');
      if (!origin || !env.isProduction || env.corsAllowlist.includes(origin)) {
        callback(null, {
          origin: true,
          credentials: true,
          methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
          allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
        });
        return;
      }

      // Allow same-host requests on Cloud Run dynamic hostnames even when CORS_ORIGIN is not explicitly configured
      const requestHost = (req.header('x-forwarded-host') || req.header('host') || '').split(',')[0].trim();
      let isSameHost = false;
      try {
        isSameHost = Boolean(requestHost && new URL(origin).host === requestHost);
      } catch {
        isSameHost = false;
      }

      if (isSameHost) {
        callback(null, {
          origin: true,
          credentials: true,
          methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
          allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
        });
        return;
      }

      callback(new Error(`Origin ${origin} not allowed by CORS`));
    })
  );

  app.use(cookieParser());
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  app.get('/health', healthHandler);
  app.get('/healthz', healthHandler);
  app.use('/api', apiRateLimiter, apiRouter);
  app.use(errorHandler);

  return app;
}
