import request from 'supertest';
import { app } from '@/app';
import { prisma } from '@/config/database';
import { env } from '@/config/env';
import { EventDirection, EventSource, TripStatus } from '@/types/enums';
import { cvService } from './cv.service';
import { reconciliationQueue } from '@/jobs/reconciliation.job';

describe('CV Module Integration Tests', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should reject detection calls without valid x-api-key', async () => {
    const response = await request(app).post('/api/v1/cv/detect').send({});
    expect(response.status).toBe(401);
  });

  it('should accept x-device-key, auto-resolve active tripId, normalize eventType=BOARD, and deduplicate trackId', async () => {
    jest.spyOn(reconciliationQueue, 'add').mockResolvedValue(undefined as never);
    jest.spyOn(prisma.trip, 'findFirst').mockResolvedValue({
      id: '11111111-1111-4111-8111-111111111111',
      vehicleId: 'veh-001',
      status: TripStatus.IN_PROGRESS,
      initialPassengerCount: 5,
    } as never);

    const createSpy = jest.spyOn(prisma.passengerEvent, 'create').mockResolvedValue({
      id: 'evt-cv-1',
      tripId: '11111111-1111-4111-8111-111111111111',
      source: EventSource.COMPUTER_VISION,
      direction: EventDirection.BOARDING,
      count: 1,
      confidence: 0.92,
      timestamp: new Date('2026-12-09T00:00:00.000Z'),
    } as never);

    jest.spyOn(prisma.passengerEvent, 'findMany').mockResolvedValue([
      { direction: EventDirection.BOARDING, count: 1 },
    ] as never);

    const payload = {
      vehicleId: 'veh-001',
      deviceId: 'cv-edge-001',
      eventType: 'BOARD',
      trackId: 9001,
      confidence: 0.92,
      timestamp: '2026-12-09T00:00:00.000Z',
    };

    const firstRes = await request(app)
      .post('/api/v1/cv/detect')
      .set('x-device-key', env.CV_API_KEY)
      .send(payload);

    expect(firstRes.status).toBe(201);
    expect(createSpy).toHaveBeenCalledTimes(1);

    const retryRes = await request(app)
      .post('/api/v1/cv/detect')
      .set('x-device-key', env.CV_API_KEY)
      .send(payload);

    expect(retryRes.status).toBe(201);
    expect(createSpy).toHaveBeenCalledTimes(1);
  });

  it('should accept edge heartbeat with currentFps and cache device health telemetry', async () => {
    const res = await request(app)
      .post('/api/v1/cv/heartbeat')
      .set('x-device-key', env.CV_API_KEY)
      .send({
        deviceId: 'cv-edge-001',
        vehicleId: 'veh-001',
        currentFps: 28.4,
        status: 'running',
      });

    expect(res.status).toBe(200);
    expect(res.body.data.deviceStatus).toBe('ONLINE');
    expect(res.body.data.fps).toBe(28.4);

    const cached = cvService.getDeviceHealth('veh-001');
    expect(cached.status).toBe('ONLINE');
  });
});
