import request from 'supertest';
import { app } from '@/app';

describe('Users Module Integration Tests', () => {
  it('should reject unauthenticated request to /api/v1/users', async () => {
    const response = await request(app).get('/api/v1/users');
    expect(response.status).toBe(401);
  });
});
