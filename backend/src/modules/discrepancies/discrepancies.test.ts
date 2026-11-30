import request from 'supertest';
import { app } from '@/app';

describe('Discrepancies Module Integration Tests', () => {
  it('should require authentication for /api/v1/discrepancies', async () => {
    const response = await request(app).get('/api/v1/discrepancies');
    expect(response.status).toBe(401);
  });
});
