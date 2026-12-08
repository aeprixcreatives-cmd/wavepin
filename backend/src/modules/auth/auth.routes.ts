import { Router } from 'express';
import { authController } from './auth.controller';
import { validate } from '@/middleware/validate';
import { authenticate } from '@/middleware/auth';
import { authorize } from '@/middleware/rbac';
import { authRateLimiter } from '@/middleware/rateLimiter';
import { Role } from '@/types/enums';
import {
  registerSchema,
  loginSchema,
  refreshTokenSchema,
  logoutSchema,
} from './auth.schema';

const router = Router();

// Admin-only user registration (prevents unauthenticated self-registration as OPERATOR/ADMIN)
router.post(
  '/register',
  authenticate,
  authorize(Role.ADMIN),
  validate(registerSchema),
  authController.register.bind(authController),
);

router.post(
  '/login',
  authRateLimiter,
  validate(loginSchema),
  authController.login.bind(authController),
);

router.post(
  '/refresh',
  authRateLimiter,
  validate(refreshTokenSchema),
  authController.refresh.bind(authController),
);

router.post(
  '/logout',
  authenticate,
  validate(logoutSchema),
  authController.logout.bind(authController),
);

router.get(
  '/me',
  authenticate,
  authController.me.bind(authController),
);

export const authRoutes = router;
