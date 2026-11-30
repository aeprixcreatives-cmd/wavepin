import request from 'supertest';
import { app } from '@/app';

describe('GPS Module Integration Tests', () => {
  it('should return 401 when updating GPS without token', async () => {
    const response = await request(app).post('/api/v1/gps/update').send({});
    expect(response.status).toBe(401);
  });
});
