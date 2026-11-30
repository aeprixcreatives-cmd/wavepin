import { Router } from 'express';
import { discrepanciesController } from './discrepancies.controller';
import { authenticate } from '@/middleware/auth';
import { authorize } from '@/middleware/rbac';
import { validate } from '@/middleware/validate';
import { Role } from '@/types/enums';
import {
  queryDiscrepanciesSchema,
  getDiscrepancyByIdSchema,
  updateDiscrepancyStatusSchema,
} from './discrepancies.schema';

const router = Router();

router.use(authenticate);
router.use(authorize(Role.ADMIN, Role.OPERATOR));

router.get(
  '/',
  validate(queryDiscrepanciesSchema),
  discrepanciesController.listDiscrepancies.bind(discrepanciesController),
);

router.get(
  '/:id',
  validate(getDiscrepancyByIdSchema),
  discrepanciesController.getDiscrepancyById.bind(discrepanciesController),
);

router.patch(
  '/:id/status',
  validate(updateDiscrepancyStatusSchema),
  discrepanciesController.updateStatus.bind(discrepanciesController),
);

export const discrepancyRoutes = router;
