import request from 'supertest';
import { app } from '@/app';

describe('CV Module Integration Tests', () => {
  it('should reject detection calls without valid x-api-key', async () => {
    const response = await request(app).post('/api/v1/cv/detect').send({});
    expect(response.status).toBe(401);
  });
});
