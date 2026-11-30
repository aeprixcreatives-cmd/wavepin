import { prisma } from '@/config/database';
import { AppError } from '@/middleware/errorHandler';
import { getSocketServer } from '@/socket';
import { reconciliationQueue } from '@/jobs/reconciliation.job';
import { parsePaginationParams, formatPaginatedResponse } from '@/utils/pagination';
import { CvDetectionEventInput, CvHeartbeatInput } from './cv.schema';
import { EventSource, EventDirection, TripStatus } from '@/types/enums';
import { logger } from '@/utils/logger';

export class CvService {
  async processDetectionEvent(input: CvDetectionEventInput) {
    const trip = await prisma.trip.findUnique({
      where: { id: input.tripId },
    });

    if (!trip) {
      throw new AppError(404, 'Associated trip not found');
    }

    if (trip.vehicleId !== input.vehicleId) {
      throw new AppError(400, 'Vehicle ID does not match the associated trip');
    }

    if (trip.status !== TripStatus.IN_PROGRESS) {
      throw new AppError(400, `Cannot record CV detection for trip with status '${trip.status}'`);
    }

    // 1. Create Computer Vision passenger event
    const event = await prisma.passengerEvent.create({
      data: {
        tripId: input.tripId,
        source: EventSource.COMPUTER_VISION,
        direction: input.direction,
        count: input.count,
        confidence: input.confidence,
        snapshotUrl: input.snapshotUrl || null,
        latitude: input.latitude || null,
        longitude: input.longitude || null,
        timestamp: input.timestamp ? new Date(input.timestamp) : new Date(),
      },
    });

    // 2. Broadcast passenger:update via WebSocket
    const io = getSocketServer();
    if (io) {
      const delta = input.direction === EventDirection.BOARDING ? input.count : -input.count;
      io.to(`trip:${input.tripId}`).emit('passenger:update', {
        tripId: input.tripId,
        vehicleId: input.vehicleId,
        currentCount: Math.max(0, trip.totalBoarded - trip.totalAlighted),
        delta,
        direction: input.direction,
        source: EventSource.COMPUTER_VISION,
        timestamp: event.timestamp.toISOString(),
      });
    }

    // 3. Dispatch async dual-validation reconciliation Bull job (deduplicated per trip)
    await reconciliationQueue.add(
      {
        tripId: input.tripId,
        vehicleId: input.vehicleId,
        triggeredAt: new Date().toISOString(),
      },
      {
        jobId: `reconcile-${input.tripId}`,
        delay: 2000,
        removeOnComplete: true,
        removeOnFail: 50,
      },
    );

    return event;
  }

  async handleHeartbeat(input: CvHeartbeatInput) {
    logger.debug(`💓 CV Edge Device Heartbeat: ${input.deviceId} on Vehicle ${input.vehicleId} (FPS: ${input.fps})`);
    return {
      status: 'acknowledged',
      deviceId: input.deviceId,
      timestamp: new Date().toISOString(),
    };
  }

  async getEventsByTrip(tripId: string, query: any) {
    const { page, limit, skip } = parsePaginationParams(query);

    const where = {
      tripId,
      source: EventSource.COMPUTER_VISION,
    };

    const [total, events] = await Promise.all([
      prisma.passengerEvent.count({ where }),
      prisma.passengerEvent.findMany({
        where,
        skip,
        take: limit,
        orderBy: { timestamp: 'desc' },
      }),
    ]);

    return formatPaginatedResponse(events, total, page, limit);
  }
}

export const cvService = new CvService();
