import { Router } from 'express';
import { authController } from './auth.controller';
import { validate } from '@/middleware/validate';
import { authenticate } from '@/middleware/auth';
import { authRateLimiter } from '@/middleware/rateLimiter';
import { registerSchema, loginSchema, refreshTokenSchema } from './auth.schema';

const router = Router();

router.post(
  '/register',
  authRateLimiter,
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
  authController.logout.bind(authController),
);

router.get(
  '/me',
  authenticate,
  authController.me.bind(authController),
);

export const authRoutes = router;
