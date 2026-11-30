import { Router } from 'express';
import { usersController } from './users.controller';
import { authenticate } from '@/middleware/auth';
import { authorize } from '@/middleware/rbac';
import { validate } from '@/middleware/validate';
import { Role } from '@/types/enums';
import {
  createUserSchema,
  updateUserSchema,
  getUserByIdSchema,
  queryUsersSchema,
} from './users.schema';

const router = Router();

router.use(authenticate);

router.get(
  '/',
  authorize(Role.ADMIN, Role.OPERATOR),
  validate(queryUsersSchema),
  usersController.listUsers.bind(usersController),
);

router.get(
  '/:id',
  authorize(Role.ADMIN, Role.OPERATOR),
  validate(getUserByIdSchema),
  usersController.getUserById.bind(usersController),
);

router.post(
  '/',
  authorize(Role.ADMIN),
  validate(createUserSchema),
  usersController.createUser.bind(usersController),
);

router.put(
  '/:id',
  authorize(Role.ADMIN),
  validate(updateUserSchema),
  usersController.updateUser.bind(usersController),
);

router.delete(
  '/:id',
  authorize(Role.ADMIN),
  validate(getUserByIdSchema),
  usersController.deleteUser.bind(usersController),
);

export const userRoutes = router;
