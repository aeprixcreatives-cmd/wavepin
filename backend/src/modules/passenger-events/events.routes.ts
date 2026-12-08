import { Router } from 'express';
import { passengerEventsController } from './events.controller';
import { authenticate } from '@/middleware/auth';
import { authorize } from '@/middleware/rbac';
import { validate } from '@/middleware/validate';
import { Role } from '@/types/enums';
import {
  manualCountEventSchema,
  farePaymentEventSchema,
  getTripEventsSchema,
  getTripSummarySchema,
} from './events.schema';

const router = Router();

router.use(authenticate);

router.post(
  '/board',
  authorize(Role.ADMIN, Role.OPERATOR, Role.DRIVER, Role.CONDUCTOR),
  validate(manualCountEventSchema),
  passengerEventsController.recordManualBoarding.bind(passengerEventsController),
);

router.post(
  '/alight',
  authorize(Role.ADMIN, Role.OPERATOR, Role.DRIVER, Role.CONDUCTOR),
  validate(manualCountEventSchema),
  passengerEventsController.recordManualAlighting.bind(passengerEventsController),
);

router.post(
  '/fare',
  authorize(Role.ADMIN, Role.OPERATOR, Role.DRIVER, Role.CONDUCTOR),
  validate(farePaymentEventSchema),
  passengerEventsController.recordFarePayment.bind(passengerEventsController),
);

router.get(
  '/trip/:tripId',
  validate(getTripEventsSchema),
  passengerEventsController.getTripEvents.bind(passengerEventsController),
);

router.get(
  '/trip/:tripId/summary',
  validate(getTripSummarySchema),
  passengerEventsController.getTripSummary.bind(passengerEventsController),
);

export const passengerEventRoutes = router;
