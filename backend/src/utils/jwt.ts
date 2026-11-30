import jwt from 'jsonwebtoken';
import { AuthUser } from '@/types/express';
import { Role } from '@/types/enums';

const ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'default_pasahero_access_secret';
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'default_pasahero_refresh_secret';
const ACCESS_EXPIRES = process.env.JWT_ACCESS_EXPIRES_IN || '15m';
const REFRESH_EXPIRES = process.env.JWT_REFRESH_EXPIRES_IN || '7d';

export interface TokenPayload {
  id: string;
  email: string;
  role: Role;
  firstName?: string;
  lastName?: string;
}

export const generateAccessToken = (user: TokenPayload): string => {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
      firstName: user.firstName,
      lastName: user.lastName,
    },
    ACCESS_SECRET,
    { expiresIn: ACCESS_EXPIRES as any },
  );
};

export const generateRefreshToken = (user: TokenPayload): string => {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
    },
    REFRESH_SECRET,
    { expiresIn: REFRESH_EXPIRES as any },
  );
};

export const verifyAccessToken = (token: string): AuthUser => {
  return jwt.verify(token, ACCESS_SECRET) as AuthUser;
};

export const verifyRefreshToken = (token: string): AuthUser => {
  return jwt.verify(token, REFRESH_SECRET) as AuthUser;
};

export const verifyToken = (token: string, secret: string): any => {
  return jwt.verify(token, secret);
};
