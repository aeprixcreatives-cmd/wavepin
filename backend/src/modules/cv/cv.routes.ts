import crypto from 'crypto';
import { Router, Request, Response, NextFunction } from 'express';
import { cvController } from './cv.controller';
import { authenticate } from '@/middleware/auth';
import { authorize } from '@/middleware/rbac';
import { validate } from '@/middleware/validate';
import { env } from '@/config/env';
import { AppError } from '@/middleware/errorHandler';
import { Role } from '@/types/enums';
import {
  cvDetectionEventSchema,
  cvHeartbeatSchema,
  queryCvEventsSchema,
} from './cv.schema';

const router = Router();

const timingSafeMatch = (provided: string, expected: string): boolean => {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
};

// Middleware to authenticate edge device via CV_API_KEY
const authenticateCvDevice = (req: Request, _res: Response, next: NextFunction) => {
  const xApiKeyHeader = req.headers['x-api-key'] ?? req.headers['x-device-key'];
  const authHeader = req.headers['authorization'];

  let apiKey: string | undefined;
  if (typeof xApiKeyHeader === 'string' && xApiKeyHeader.length > 0) {
    apiKey = xApiKeyHeader.trim();
  } else if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    apiKey = authHeader.slice(7).trim();
  }

  if (!apiKey || !timingSafeMatch(apiKey, env.CV_API_KEY)) {
    return next(new AppError(401, 'Invalid or missing CV Edge Device API Key'));
  }
  next();
};

router.post(
  '/detect',
  authenticateCvDevice,
  validate(cvDetectionEventSchema),
  cvController.receiveDetection.bind(cvController),
);

router.post(
  '/heartbeat',
  authenticateCvDevice,
  validate(cvHeartbeatSchema),
  cvController.heartbeat.bind(cvController),
);

router.get(
  '/trip/:tripId',
  authenticate,
  authorize(Role.ADMIN, Role.OPERATOR),
  validate(queryCvEventsSchema),
  cvController.getEventsByTrip.bind(cvController),
);

export const cvRoutes = router;
