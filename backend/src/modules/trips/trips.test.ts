import request from 'supertest';
import { app } from '@/app';

describe('Trips Module Integration Tests', () => {
  it('should require authentication for /api/v1/trips/active', async () => {
    const response = await request(app).get('/api/v1/trips/active');
    expect(response.status).toBe(401);
  });
});
