import { Router, Request, Response, NextFunction } from 'express';
import { cvController } from './cv.controller';
import { validate } from '@/middleware/validate';
import { env } from '@/config/env';
import { AppError } from '@/middleware/errorHandler';
import {
  cvDetectionEventSchema,
  cvHeartbeatSchema,
  queryCvEventsSchema,
} from './cv.schema';

const router = Router();

// Middleware to authenticate edge device via CV_API_KEY
const authenticateCvDevice = (req: Request, _res: Response, next: NextFunction) => {
  const apiKey = req.headers['x-api-key'] || req.headers['authorization']?.replace('Bearer ', '');
  if (!apiKey || apiKey !== env.CV_API_KEY) {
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
  validate(queryCvEventsSchema),
  cvController.getEventsByTrip.bind(cvController),
);

export const cvRoutes = router;
