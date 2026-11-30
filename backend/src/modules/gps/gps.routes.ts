import { Router } from 'express';
import { gpsController } from './gps.controller';
import { authenticate } from '@/middleware/auth';
import { validate } from '@/middleware/validate';
import {
  updateLocationSchema,
  getGpsHistorySchema,
  getLatestGpsSchema,
} from './gps.schema';

const router = Router();

router.use(authenticate);

router.post(
  '/update',
  validate(updateLocationSchema),
  gpsController.updateLocation.bind(gpsController),
);

router.get(
  '/history/:vehicleId',
  validate(getGpsHistorySchema),
  gpsController.getHistory.bind(gpsController),
);

router.get(
  '/latest/:vehicleId',
  validate(getLatestGpsSchema),
  gpsController.getLatestLocation.bind(gpsController),
);

export const gpsRoutes = router;
