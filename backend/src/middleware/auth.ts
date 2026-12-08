import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '@/utils/jwt';
import { isAccessTokenRevoked } from '@/utils/tokenStore';
import { prisma } from '@/config/database';
import { Role } from '@/types/enums';
import { AppError } from './errorHandler';
import { logger } from '@/utils/logger';

export const authenticate = async (
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError(401, 'Authentication token missing or invalid');
    }

    const token = authHeader.split(' ')[1];
    const userPayload = verifyAccessToken(token);

    if (userPayload.jti && (await isAccessTokenRevoked(userPayload.jti))) {
      throw new AppError(401, 'Token has been revoked, please sign in again');
    }

    // Verify user remains active and fetch authoritative role
    const dbUser = await prisma.user.findUnique({
      where: { id: userPayload.id },
      select: { isActive: true, role: true },
    });

    if (!dbUser || !dbUser.isActive) {
      throw new AppError(401, 'Account is deactivated or no longer exists');
    }

    req.user = {
      ...userPayload,
      role: dbUser.role as Role,
    };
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
