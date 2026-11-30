import request from 'supertest';
import { app } from '@/app';

describe('Analytics Module Integration Tests', () => {
  it('should deny unauthenticated requests to /api/v1/analytics/revenue', async () => {
    const response = await request(app).get('/api/v1/analytics/revenue');
    expect(response.status).toBe(401);
  });
});
