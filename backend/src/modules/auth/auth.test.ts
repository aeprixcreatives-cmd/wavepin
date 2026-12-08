import request from 'supertest';
import { app } from '@/app';
import { prisma } from '@/config/database';
import { generateAccessToken } from '@/utils/jwt';
import { Role } from '@/types/enums';
import { clearInMemoryTokenStore } from '@/utils/tokenStore';

describe('Auth & RBAC Security Tests', () => {
  beforeEach(() => {
    clearInMemoryTokenStore();
  });

  describe('POST /api/v1/auth/register', () => {
    it('should reject unauthenticated requests with 401 (no public registration)', async () => {
      const response = await request(app)
        .post('/api/v1/auth/register')
        .send({
          email: 'attacker@example.com',
          password: 'Password123!',
          firstName: 'Test',
          lastName: 'User',
          role: 'OPERATOR',
        });

      expect(response.status).toBe(401);
      expect(response.body.status).toBe('error');
    });

    it('should reject non-ADMIN authenticated users with 403', async () => {
      jest.spyOn(prisma.user, 'findUnique').mockResolvedValue({
        id: 'op-1',
        isActive: true,
        role: Role.OPERATOR,
      } as any);

      const opToken = generateAccessToken({
        id: 'op-1',
        email: 'operator@pasahero.ph',
        role: Role.OPERATOR,
      });

      const response = await request(app)
        .post('/api/v1/auth/register')
        .set('Authorization', `Bearer ${opToken}`)
        .send({
          email: 'new@pasahero.ph',
          password: 'Password123!',
          firstName: 'New',
          lastName: 'User',
        });

      expect(response.status).toBe(403);
      expect(response.body.status).toBe('error');
    });

    it('should validate request body and reject invalid data when called by active ADMIN', async () => {
      jest.spyOn(prisma.user, 'findUnique').mockResolvedValue({
        id: 'admin-1',
        isActive: true,
        role: Role.ADMIN,
      } as any);

      const adminToken = generateAccessToken({
        id: 'admin-1',
        email: 'admin@pasahero.ph',
        role: Role.ADMIN,
      });

      const response = await request(app)
        .post('/api/v1/auth/register')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          email: 'invalid-email',
          password: 'short',
        });

      expect(response.status).toBe(400);
      expect(response.body.status).toBe('error');
    });
  });

  describe('POST /api/v1/auth/login', () => {
    it('should return 400 when missing email or password', async () => {
      const response = await request(app)
        .post('/api/v1/auth/login')
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.status).toBe('error');
    });
  });

  describe('GET /api/v1/auth/me & POST /api/v1/auth/logout', () => {
    it('should return 401 when authorization header is missing', async () => {
      const response = await request(app).get('/api/v1/auth/me');

      expect(response.status).toBe(401);
      expect(response.body.status).toBe('error');
    });

    it('should reject deactivated users even with a valid JWT', async () => {
      jest.spyOn(prisma.user, 'findUnique').mockResolvedValue({
        id: 'drv-1',
        isActive: false,
        role: Role.DRIVER,
      } as any);

      const token = generateAccessToken({
        id: 'drv-1',
        email: 'driver@pasahero.ph',
        role: Role.DRIVER,
      });

      const response = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(401);
    });

    it('should revoke access token on logout and reject subsequent requests', async () => {
      jest.spyOn(prisma.user, 'findUnique').mockResolvedValue({
        id: 'drv-1',
        isActive: true,
        role: Role.DRIVER,
        email: 'driver@pasahero.ph',
        firstName: 'Roberto',
        lastName: 'Reyes',
        phone: null,
        createdAt: new Date(),
      } as any);

      const token = generateAccessToken({
        id: 'drv-1',
        email: 'driver@pasahero.ph',
        role: Role.DRIVER,
      });

      const logoutRes = await request(app)
        .post('/api/v1/auth/logout')
        .set('Authorization', `Bearer ${token}`)
        .send({});

      expect(logoutRes.status).toBe(200);

      const meAfterLogout = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${token}`);

      expect(meAfterLogout.status).toBe(401);
    });
  });
});
