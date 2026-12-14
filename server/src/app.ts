import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import type { AppConfig } from './config.js';
import type { DB } from './db/connection.js';
import { openApiSpec } from './docs/openapi.js';
import type { Logger } from './logger.js';
import { createAuthenticate } from './middleware/auth.js';
import { createErrorHandler } from './middleware/errorHandler.js';
import { createRequestLogger } from './middleware/requestLogger.js';
import { EventBus } from './realtime/eventBus.js';
import { createAdminRouter } from './routes/adminRoutes.js';
import { createAuthRouter } from './routes/authRoutes.js';
import { createCategoryRouter } from './routes/categoryRoutes.js';
import { createEventsRouter } from './routes/eventsRoutes.js';
import { createRequestRouter } from './routes/requestRoutes.js';
import { AuditService } from './services/auditService.js';
import { AuthService } from './services/authService.js';
import { CategoryService } from './services/categoryService.js';
import { RequestService } from './services/requestService.js';
import { UserService } from './services/userService.js';

export interface AppDependencies {
  db: DB;
  config: AppConfig;
  logger: Logger;
  eventBus?: EventBus;
}

export function createApp({ db, config, logger, eventBus = new EventBus() }: AppDependencies): {
  app: Express;
  eventBus: EventBus;
} {
  const app = express();

  app.use(
    helmet({
      // Allow Swagger UI inline scripts on /api/docs
      contentSecurityPolicy: false,
    }),
  );
  app.use(
    cors({
      origin: config.corsOrigins,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '64kb' }));
  app.use(cookieParser());
  app.use(createRequestLogger(logger));

  const authenticate = createAuthenticate(db, config);
  const auditService = new AuditService(db);
  const authService = new AuthService(db, config, auditService);
  const categoryService = new CategoryService(db);
  const requestService = new RequestService(db, auditService, eventBus);
  const userService = new UserService(db, auditService);

  app.get('/api/health', (_req, res) => {
    const row = db.prepare('SELECT 1 AS ok').get() as { ok: number };
    res.json({
      status: row.ok === 1 ? 'ok' : 'degraded',
      service: 'student-services-portal-api',
      sseSubscribers: eventBus.getSubscriberCount(),
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/openapi.json', (_req, res) => {
    res.json(openApiSpec);
  });
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));

  app.use('/api/auth', createAuthRouter(authService, authenticate, config));
  app.use('/api/categories', createCategoryRouter(categoryService));
  app.use('/api/requests', createRequestRouter(requestService, authenticate));
  app.use('/api/admin', createAdminRouter(userService, auditService, authenticate));
  app.use('/api/events', createEventsRouter(eventBus, authenticate));

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'API endpoint not found' } });
  });

  app.use(createErrorHandler(logger));

  return { app, eventBus };
}
