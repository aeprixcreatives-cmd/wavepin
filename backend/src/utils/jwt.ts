import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { env } from '@/config/env';
import { AuthUser } from '@/types/express';
import { Role } from '@/types/enums';

export interface TokenPayload {
  id: string;
  email: string;
  role: Role;
  firstName?: string;
  lastName?: string;
}

interface VerifiedClaims extends AuthUser {
  tokenType?: 'access' | 'refresh';
  jti?: string;
  exp?: number;
}

export const generateAccessToken = (user: TokenPayload): string => {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
      firstName: user.firstName,
      lastName: user.lastName,
      tokenType: 'access',
      jti: crypto.randomUUID(),
    },
    env.JWT_ACCESS_SECRET,
    { expiresIn: env.JWT_ACCESS_EXPIRES_IN as any, algorithm: 'HS256' },
  );
};

export const generateRefreshToken = (user: TokenPayload): string => {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
      tokenType: 'refresh',
      jti: crypto.randomUUID(),
    },
    env.JWT_REFRESH_SECRET,
    { expiresIn: env.JWT_REFRESH_EXPIRES_IN as any, algorithm: 'HS256' },
  );
};

export const verifyAccessToken = (token: string): AuthUser => {
  const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET, {
    algorithms: ['HS256'],
  }) as VerifiedClaims;
  if (decoded.tokenType && decoded.tokenType !== 'access') {
    throw new Error('Invalid token type');
  }
  return decoded;
};

export const verifyRefreshToken = (token: string): AuthUser => {
  const decoded = jwt.verify(token, env.JWT_REFRESH_SECRET, {
    algorithms: ['HS256'],
  }) as VerifiedClaims;
  if (decoded.tokenType && decoded.tokenType !== 'refresh') {
    throw new Error('Invalid token type');
  }
  return decoded;
};

export const verifyToken = (token: string, secret: string): any => {
  return jwt.verify(token, secret, { algorithms: ['HS256'] });
};
