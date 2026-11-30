import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '@/utils/jwt';
import { AppError } from './errorHandler';
import { logger } from '@/utils/logger';

export const authenticate = (req: Request, _res: Response, next: NextFunction): void => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError(401, 'Authentication token missing or invalid');
    }

    const token = authHeader.split(' ')[1];
    const userPayload = verifyAccessToken(token);

    req.user = userPayload;
    next();
  } catch (error: any) {
    if (error.name === 'TokenExpiredError') {
      next(new AppError(401, 'Token expired, please refresh'));
    } else if (error instanceof AppError) {
      next(error);
    } else {
      logger.warn(`Authentication failed: ${error.message}`);
      next(new AppError(401, 'Invalid authentication token'));
    }
  }
};

export const optionalAuth = (req: Request, _res: Response, next: NextFunction): void => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const userPayload = verifyAccessToken(token);
      req.user = userPayload;
    }
  } catch (_ignored) {
    // Optional auth silently continues
  }
  next();
};
