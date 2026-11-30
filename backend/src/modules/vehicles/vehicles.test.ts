import request from 'supertest';
import { app } from '@/app';

describe('Vehicles Module Integration Tests', () => {
  it('should return 401 on unauthenticated access to /api/v1/vehicles', async () => {
    const response = await request(app).get('/api/v1/vehicles');
    expect(response.status).toBe(401);
  });
});
