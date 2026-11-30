import request from 'supertest';
import { app } from '@/app';

describe('Passenger Events Module Integration Tests', () => {
  it('should reject unauthenticated calls to /api/v1/events/board', async () => {
    const response = await request(app).post('/api/v1/events/board').send({});
    expect(response.status).toBe(401);
  });
});
