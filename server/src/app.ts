import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env';
import { openApiSpec } from './config/swagger';
import apiRoutes from './routes';
import { errorHandler } from './middleware/error.middleware';
import { UPLOADS_DIR } from './middleware/upload.middleware';
import { AppError } from './utils/appError';

export function createApp() {
  const app = express();

  const allowedOrigins = Array.from(
    new Set([env.CLIENT_URL, 'http://localhost:5173', 'http://127.0.0.1:5173'])
  );

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: false,
    })
  );
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new AppError(403, 'CORS_ERROR', 'Origin not allowed by CORS'));
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  // Serve interactive Swagger/OpenAPI docs
  app.get('/api/docs.json', (_req, res) => {
    res.json(openApiSpec);
  });
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));

  // Serve uploaded task attachments
  app.use('/api/uploads', express.static(UPLOADS_DIR));

  app.use('/api', apiRoutes);

  app.use((_req, _res, next) => {
    next(new AppError(404, 'ROUTE_NOT_FOUND', 'The requested API endpoint does not exist'));
  });

  app.use(errorHandler);

  return app;
}
