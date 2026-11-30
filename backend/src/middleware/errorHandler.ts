import { Request, Response, NextFunction } from 'express';
import { logger } from '@/utils/logger';

export class AppError extends Error {
  public statusCode: number;
  public isOperational: boolean;
  public details?: any;

  constructor(statusCode: number, message: string, details?: any, isOperational = true) {
    super(message);
    Object.setPrototypeOf(this, new.target.prototype);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    this.details = details;
    Error.captureStackTrace(this, this.constructor);
  }
}

export const errorHandler = (
  err: Error | AppError,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      status: 'error',
      statusCode: err.statusCode,
      message: err.message,
      ...(err.details && { details: err.details }),
    });
    return;
  }

  // Handle unexpected internal server errors
  logger.error('💥 Unhandled Exception:', err);

  const isProduction = process.env.NODE_ENV === 'production';
  res.status(500).json({
    status: 'error',
    statusCode: 500,
    message: isProduction ? 'Internal server error' : err.message,
    ...(!isProduction && { stack: err.stack }),
  });
};
