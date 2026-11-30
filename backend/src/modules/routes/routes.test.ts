import request from 'supertest';
import { app } from '@/app';

describe('Routes Module Integration Tests', () => {
  it('should return 401 on unauthenticated access to /api/v1/routes', async () => {
    const response = await request(app).get('/api/v1/routes');
    expect(response.status).toBe(401);
  });
});
