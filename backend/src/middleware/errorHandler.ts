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

  // Handle malformed JSON body
  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({
      status: 'error',
      statusCode: 400,
      message: 'Invalid JSON request payload',
    });
    return;
  }

  // Handle Prisma known request/validation errors cleanly
  const prismaErr = err as any;
  if (prismaErr?.code === 'P2002') {
    res.status(409).json({
      status: 'error',
      statusCode: 409,
      message: 'A record with this unique value already exists',
    });
    return;
  }
  if (prismaErr?.code === 'P2003') {
    res.status(400).json({
      status: 'error',
      statusCode: 400,
      message: 'Referenced record does not exist',
    });
    return;
  }
  if (prismaErr?.code === 'P2025') {
    res.status(404).json({
      status: 'error',
      statusCode: 404,
      message: 'Requested record was not found',
    });
    return;
  }
  if (prismaErr?.name === 'PrismaClientValidationError') {
    res.status(400).json({
      status: 'error',
      statusCode: 400,
      message: 'Invalid query or input parameters',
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
