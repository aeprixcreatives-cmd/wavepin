import { Router } from 'express';
import { routesController } from './routes.controller';
import { authenticate } from '@/middleware/auth';
import { authorize } from '@/middleware/rbac';
import { validate } from '@/middleware/validate';
import { Role } from '@/types/enums';
import {
  createRouteSchema,
  updateRouteSchema,
  getRouteByIdSchema,
  queryRoutesSchema,
} from './routes.schema';

const router = Router();

router.use(authenticate);

router.get(
  '/',
  validate(queryRoutesSchema),
  routesController.listRoutes.bind(routesController),
);

router.get(
  '/:id',
  validate(getRouteByIdSchema),
  routesController.getRouteById.bind(routesController),
);

router.post(
  '/',
  authorize(Role.ADMIN, Role.OPERATOR),
  validate(createRouteSchema),
  routesController.createRoute.bind(routesController),
);

router.put(
  '/:id',
  authorize(Role.ADMIN, Role.OPERATOR),
  validate(updateRouteSchema),
  routesController.updateRoute.bind(routesController),
);

router.delete(
  '/:id',
  authorize(Role.ADMIN),
  validate(getRouteByIdSchema),
  routesController.deleteRoute.bind(routesController),
);

export const routeRoutes = router;
