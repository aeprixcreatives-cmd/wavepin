import { Router } from 'express';
import { gpsController } from './gps.controller';
import { authenticate } from '@/middleware/auth';
import { authorize } from '@/middleware/rbac';
import { validate } from '@/middleware/validate';
import { Role } from '@/types/enums';
import {
  updateLocationSchema,
  getGpsHistorySchema,
  getLatestGpsSchema,
} from './gps.schema';

const router = Router();

router.use(authenticate);

router.post(
  '/update',
  authorize(Role.ADMIN, Role.OPERATOR, Role.DRIVER, Role.CONDUCTOR),
  validate(updateLocationSchema),
  gpsController.updateLocation.bind(gpsController),
);

router.get(
  '/history/:vehicleId',
  authorize(Role.ADMIN, Role.OPERATOR),
  validate(getGpsHistorySchema),
  gpsController.getHistory.bind(gpsController),
);

router.get(
  '/latest/:vehicleId',
  authorize(Role.ADMIN, Role.OPERATOR),
  validate(getLatestGpsSchema),
  gpsController.getLatestLocation.bind(gpsController),
);

export const gpsRoutes = router;
