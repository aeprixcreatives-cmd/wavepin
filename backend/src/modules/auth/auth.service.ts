import bcrypt from 'bcryptjs';
import { prisma } from '@/config/database';
import { AppError } from '@/middleware/errorHandler';
import { generateAccessToken, generateRefreshToken, verifyAccessToken, verifyRefreshToken } from '@/utils/jwt';
import {
  storeRefreshToken,
  isRefreshTokenActive,
  revokeRefreshToken,
  revokeAccessToken,
} from '@/utils/tokenStore';
import { AuthUser } from '@/types/express';
import { RegisterInput, LoginInput } from './auth.schema';
import { Role } from '@/types/enums';

const REFRESH_TTL_SECONDS = 7 * 24 * 60 * 60;

export class AuthService {
  private async issueTokenPair(user: {
    id: string;
    email: string;
    role: Role;
    firstName: string;
    lastName: string;
  }) {
    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    const decodedRefresh = verifyRefreshToken(refreshToken);
    if (decodedRefresh.jti) {
      const ttl = decodedRefresh.exp
        ? Math.max(60, decodedRefresh.exp - Math.floor(Date.now() / 1000))
        : REFRESH_TTL_SECONDS;
      await storeRefreshToken(decodedRefresh.jti, user.id, ttl);
    }

    return { accessToken, refreshToken };
  }

  async register(input: RegisterInput) {
    const existingUser = await prisma.user.findUnique({
      where: { email: input.email },
    });

    if (existingUser) {
      throw new AppError(409, 'A user with this email already exists');
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(input.password, salt);

    const user = await prisma.user.create({
      data: {
        email: input.email,
        password: hashedPassword,
        firstName: input.firstName,
        lastName: input.lastName,
        phone: input.phone,
        role: input.role as Role,
      },
    });

    const { accessToken, refreshToken } = await this.issueTokenPair({
      id: user.id,
      email: user.email,
      role: user.role as Role,
      firstName: user.firstName,
      lastName: user.lastName,
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
      },
      accessToken,
      refreshToken,
    };
  }

  async login(input: LoginInput) {
    const user = await prisma.user.findUnique({
      where: { email: input.email },
    });

    if (!user || !user.isActive) {
      throw new AppError(401, 'Invalid email or password');
    }

    const isMatch = await bcrypt.compare(input.password, user.password);
    if (!isMatch) {
      throw new AppError(401, 'Invalid email or password');
    }

    const { accessToken, refreshToken } = await this.issueTokenPair({
      id: user.id,
      email: user.email,
      role: user.role as Role,
      firstName: user.firstName,
      lastName: user.lastName,
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
      },
      accessToken,
      refreshToken,
    };
  }

  async refresh(refreshToken: string) {
    let decoded: AuthUser;
    try {
      decoded = verifyRefreshToken(refreshToken);
    } catch {
      throw new AppError(401, 'Invalid or expired refresh token');
    }

    if (!decoded.jti || !(await isRefreshTokenActive(decoded.jti))) {
      throw new AppError(401, 'Refresh token has been revoked or already used');
    }

    // Rotate: revoke old refresh token before issuing new pair
    await revokeRefreshToken(decoded.jti);

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
    });

    if (!user || !user.isActive) {
      throw new AppError(401, 'User no longer exists or is inactive');
    }

    return await this.issueTokenPair({
      id: user.id,
      email: user.email,
      role: user.role as Role,
      firstName: user.firstName,
      lastName: user.lastName,
    });
  }

  async logout(user?: AuthUser, refreshToken?: string): Promise<void> {
    if (user?.jti) {
      const ttl = user.exp ? Math.max(1, user.exp - Math.floor(Date.now() / 1000)) : 15 * 60;
      await revokeAccessToken(user.jti, ttl);
    }

    if (refreshToken) {
      try {
        const decoded = verifyRefreshToken(refreshToken);
        if (decoded.jti) {
          await revokeRefreshToken(decoded.jti);
        }
      } catch {
        // Ignore invalid refresh token during logout
      }
    }
  }

  async getMe(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new AppError(404, 'User not found');
    }

    return user;
  }
}

export const authService = new AuthService();

// Re-export verifyAccessToken only for type safety if needed externally
export { verifyAccessToken };
