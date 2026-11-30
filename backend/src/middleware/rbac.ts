import { Request, Response, NextFunction } from 'express';
import { Role } from '@/types/enums';
import { AppError } from './errorHandler';

/**
 * Role-Based Access Control (RBAC) middleware factory.
 * Restricts access to specified user roles.
 */
export const authorize = (...allowedRoles: Role[]) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new AppError(401, 'Unauthenticated user'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          403,
          `Forbidden: Role '${req.user.role}' is not authorized to perform this action`,
        ),
      );
    }

    next();
  };
};
