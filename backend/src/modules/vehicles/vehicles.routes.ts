import { Router } from 'express';
import { vehiclesController } from './vehicles.controller';
import { authenticate } from '@/middleware/auth';
import { authorize } from '@/middleware/rbac';
import { validate } from '@/middleware/validate';
import { Role } from '@/types/enums';
import {
  createVehicleSchema,
  updateVehicleSchema,
  getVehicleByIdSchema,
  queryVehiclesSchema,
  updateVehicleLocationSchema,
} from './vehicles.schema';

const router = Router();

router.use(authenticate);

router.get(
  '/',
  validate(queryVehiclesSchema),
  vehiclesController.listVehicles.bind(vehiclesController),
);

router.get(
  '/:id',
  validate(getVehicleByIdSchema),
  vehiclesController.getVehicleById.bind(vehiclesController),
);

router.post(
  '/',
  authorize(Role.ADMIN, Role.OPERATOR),
  validate(createVehicleSchema),
  vehiclesController.createVehicle.bind(vehiclesController),
);

router.put(
  '/:id',
  authorize(Role.ADMIN, Role.OPERATOR),
  validate(updateVehicleSchema),
  vehiclesController.updateVehicle.bind(vehiclesController),
);

router.delete(
  '/:id',
  authorize(Role.ADMIN),
  validate(getVehicleByIdSchema),
  vehiclesController.deleteVehicle.bind(vehiclesController),
);

router.post(
  '/:id/location',
  authorize(Role.ADMIN, Role.OPERATOR, Role.DRIVER),
  validate(updateVehicleLocationSchema),
  vehiclesController.updateLocation.bind(vehiclesController),
);

export const vehicleRoutes = router;
