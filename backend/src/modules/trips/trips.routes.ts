import { Router } from 'express';
import { tripsController } from './trips.controller';
import { authenticate } from '@/middleware/auth';
import { authorize } from '@/middleware/rbac';
import { validate } from '@/middleware/validate';
import { Role } from '@/types/enums';
import {
  startTripSchema,
  endTripSchema,
  getTripByIdSchema,
  queryTripsSchema,
} from './trips.schema';

const router = Router();

router.use(authenticate);

router.post(
  '/start',
  authorize(Role.ADMIN, Role.OPERATOR, Role.DRIVER, Role.CONDUCTOR),
  validate(startTripSchema),
  tripsController.startTrip.bind(tripsController),
);

router.post(
  '/:id/end',
  authorize(Role.ADMIN, Role.OPERATOR, Role.DRIVER, Role.CONDUCTOR),
  validate(endTripSchema),
  tripsController.endTrip.bind(tripsController),
);

router.get(
  '/active',
  tripsController.getActiveTrips.bind(tripsController),
);

router.get(
  '/history',
  validate(queryTripsSchema),
  tripsController.listTripHistory.bind(tripsController),
);

router.get(
  '/:id',
  validate(getTripByIdSchema),
  tripsController.getTripById.bind(tripsController),
);

export const tripRoutes = router;
