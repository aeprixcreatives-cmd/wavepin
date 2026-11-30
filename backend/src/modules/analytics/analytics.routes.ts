import { Router } from 'express';
import { analyticsController } from './analytics.controller';
import { authenticate } from '@/middleware/auth';
import { authorize } from '@/middleware/rbac';
import { validate } from '@/middleware/validate';
import { Role } from '@/types/enums';
import { analyticsQuerySchema, vehicleAnalyticsSchema } from './analytics.schema';

const router = Router();

router.use(authenticate);
router.use(authorize(Role.ADMIN, Role.OPERATOR));

router.get(
  '/revenue',
  validate(analyticsQuerySchema),
  analyticsController.getRevenue.bind(analyticsController),
);

router.get(
  '/ridership',
  validate(analyticsQuerySchema),
  analyticsController.getRidership.bind(analyticsController),
);

router.get(
  '/discrepancies',
  validate(analyticsQuerySchema),
  analyticsController.getDiscrepancies.bind(analyticsController),
);

router.get(
  '/vehicle/:vehicleId',
  validate(vehicleAnalyticsSchema),
  analyticsController.getPerVehicle.bind(analyticsController),
);

export const analyticsRoutes = router;
