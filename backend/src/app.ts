import express, { Application, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from '@/config/env';
import { logger } from '@/utils/logger';
import { errorHandler, AppError } from '@/middleware/errorHandler';
import { apiRateLimiter } from '@/middleware/rateLimiter';

// Import module routes
import { authRoutes } from '@/modules/auth/auth.routes';
import { userRoutes } from '@/modules/users/users.routes';
import { vehicleRoutes } from '@/modules/vehicles/vehicles.routes';
import { routeRoutes } from '@/modules/routes/routes.routes';
import { tripRoutes } from '@/modules/trips/trips.routes';
import { passengerEventRoutes } from '@/modules/passenger-events/events.routes';
import { cvRoutes } from '@/modules/cv/cv.routes';
import { gpsRoutes } from '@/modules/gps/gps.routes';
import { analyticsRoutes } from '@/modules/analytics/analytics.routes';
import { discrepancyRoutes } from '@/modules/discrepancies/discrepancies.routes';

export const app: Application = express();

// Security Middlewares
app.use(helmet());
app.use(
  cors({
    origin: env.CORS_ORIGIN.split(',').map((origin) => origin.trim()),
    credentials: true,
  }),
);

// Logging Middleware
const morganStream = {
  write: (message: string) => logger.http(message.trim()),
};
app.use(
  morgan(
    ':remote-addr - :remote-user [:date[clf]] ":method :url HTTP/:http-version" :status :res[content-length] ":referrer" ":user-agent"',
    { stream: morganStream },
  ),
);

// Parsing Middlewares
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Global Rate Limiting (skip high-frequency telemetry paths like GPS & CV)
app.use(env.API_PREFIX, (req: Request, res: Response, next: NextFunction) => {
  if (req.path === '/gps/update' || req.path.startsWith('/cv/')) {
    return next();
  }
  return apiRateLimiter(req, res, next);
});

// Health Check
app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'pasahero-backend',
  });
});

app.get(`${env.API_PREFIX}/health`, (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'pasahero-backend',
    version: '1.0.0',
  });
});

// Mount Module Routes
app.use(`${env.API_PREFIX}/auth`, authRoutes);
app.use(`${env.API_PREFIX}/users`, userRoutes);
app.use(`${env.API_PREFIX}/vehicles`, vehicleRoutes);
app.use(`${env.API_PREFIX}/routes`, routeRoutes);
app.use(`${env.API_PREFIX}/trips`, tripRoutes);
app.use(`${env.API_PREFIX}/events`, passengerEventRoutes);
app.use(`${env.API_PREFIX}/cv`, cvRoutes);
app.use(`${env.API_PREFIX}/gps`, gpsRoutes);
app.use(`${env.API_PREFIX}/analytics`, analyticsRoutes);
app.use(`${env.API_PREFIX}/discrepancies`, discrepancyRoutes);

// 404 Route Catch-all
app.all('*', (req: Request, _res: Response, next: NextFunction) => {
  next(new AppError(404, `Cannot find route: ${req.method} ${req.originalUrl}`));
});

// Global Error Handler Middleware
app.use(errorHandler);
