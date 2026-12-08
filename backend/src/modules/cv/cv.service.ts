import { prisma } from '@/config/database';
import { AppError } from '@/middleware/errorHandler';
import { getSocketServer } from '@/socket';
import { reconciliationQueue } from '@/jobs/reconciliation.job';
import { parsePaginationParams, formatPaginatedResponse } from '@/utils/pagination';
import { CvDetectionEventInput, CvHeartbeatInput } from './cv.schema';
import { EventSource, EventDirection, TripStatus } from '@/types/enums';
import { logger } from '@/utils/logger';

export interface DeviceHealthRecord {
  deviceId: string;
  vehicleId: string;
  fps: number;
  model: string;
  status: 'ONLINE' | 'DEGRADED' | 'OFFLINE';
  lastSeenAt: string;
}

const MAX_TRACK_CACHE_SIZE = 5000;
const TRACK_DEDUP_TTL_MS = 10 * 60 * 1000;

export class CvService {
  private seenTracks = new Map<string, { event: unknown; recordedAt: number }>();
  private deviceHeartbeats = new Map<string, DeviceHealthRecord>();

  private pruneTrackCache(now: number): void {
    for (const [key, entry] of this.seenTracks.entries()) {
      if (now - entry.recordedAt > TRACK_DEDUP_TTL_MS || this.seenTracks.size > MAX_TRACK_CACHE_SIZE) {
        this.seenTracks.delete(key);
      } else if (this.seenTracks.size <= MAX_TRACK_CACHE_SIZE) {
        break;
      }
    }
  }

  async processDetectionEvent(input: CvDetectionEventInput) {
    const trip = input.tripId
      ? await prisma.trip.findUnique({ where: { id: input.tripId } })
      : await prisma.trip.findFirst({
          where: { vehicleId: input.vehicleId, status: TripStatus.IN_PROGRESS },
          orderBy: { startTime: 'desc' },
        });

    if (!trip) {
      throw new AppError(
        404,
        input.tripId ? 'Associated trip not found' : `No active IN_PROGRESS trip found for vehicle '${input.vehicleId}'`,
      );
    }

    if (trip.vehicleId !== input.vehicleId) {
      throw new AppError(400, 'Vehicle ID does not match the associated trip');
    }

    if (trip.status !== TripStatus.IN_PROGRESS) {
      throw new AppError(400, `Cannot record CV detection for trip with status '${trip.status}'`);
    }

    const now = Date.now();
    const trackKey = input.trackId ? `${trip.id}:${input.trackId}:${input.direction}` : null;
    if (trackKey) {
      const existing = this.seenTracks.get(trackKey);
      if (existing && now - existing.recordedAt <= TRACK_DEDUP_TTL_MS) {
        logger.debug(`Deduplicated CV event for ${trackKey}`);
        return existing.event;
      }
    }

    const event = await prisma.passengerEvent.create({
      data: {
        tripId: trip.id,
        source: EventSource.COMPUTER_VISION,
        direction: input.direction,
        count: input.count,
        confidence: input.confidence,
        snapshotUrl: input.snapshotUrl ?? null,
        latitude: input.latitude ?? null,
        longitude: input.longitude ?? null,
        timestamp: input.timestamp ? new Date(input.timestamp) : new Date(),
      },
    });

    if (trackKey) {
      this.seenTracks.set(trackKey, { event, recordedAt: now });
      this.pruneTrackCache(now);
    }

    // Compute actual CV occupancy across CV events for this trip
    const cvEvents = await prisma.passengerEvent.findMany({
      where: { tripId: trip.id, source: EventSource.COMPUTER_VISION },
      select: { direction: true, count: true },
    });
    const cvBoarded = cvEvents
      .filter((e) => e.direction === EventDirection.BOARDING)
      .reduce((sum, e) => sum + e.count, 0);
    const cvAlighted = cvEvents
      .filter((e) => e.direction === EventDirection.ALIGHTING)
      .reduce((sum, e) => sum + e.count, 0);
    const cvOccupancy = Math.max(0, trip.initialPassengerCount + cvBoarded - cvAlighted);

    const io = getSocketServer();
    if (io) {
      const delta = input.direction === EventDirection.BOARDING ? input.count : -input.count;
      io.to(`trip:${trip.id}`).to(`vehicle:${input.vehicleId}`).emit('passenger:update', {
        tripId: trip.id,
        vehicleId: input.vehicleId,
        currentCount: cvOccupancy,
        delta,
        direction: input.direction,
        source: EventSource.COMPUTER_VISION,
        timestamp: event.timestamp.toISOString(),
      });
    }

    await reconciliationQueue.add(
      {
        tripId: trip.id,
        vehicleId: input.vehicleId,
        triggeredAt: new Date().toISOString(),
      },
      {
        jobId: `reconcile-${trip.id}`,
        delay: 2000,
        removeOnComplete: true,
        removeOnFail: 50,
      },
    );

    return event;
  }

  async handleHeartbeat(input: CvHeartbeatInput) {
    const timestamp = new Date().toISOString();
    const record: DeviceHealthRecord = {
      deviceId: input.deviceId,
      vehicleId: input.vehicleId,
      fps: input.fps,
      model: input.model,
      status: input.status,
      lastSeenAt: timestamp,
    };
    this.deviceHeartbeats.set(input.vehicleId, record);

    const io = getSocketServer();
    if (io) {
      io.to(`vehicle:${input.vehicleId}`).emit('cv:heartbeat', record);
    }

    logger.debug(`CV Edge Device Heartbeat: ${input.deviceId} on Vehicle ${input.vehicleId} (FPS: ${input.fps})`);
    return {
      status: 'acknowledged',
      deviceId: input.deviceId,
      vehicleId: input.vehicleId,
      deviceStatus: input.status,
      fps: input.fps,
      timestamp,
    };
  }

  getDeviceHealth(vehicleId: string): DeviceHealthRecord | { vehicleId: string; status: 'OFFLINE'; lastSeenAt: null } {
    const cached = this.deviceHeartbeats.get(vehicleId);
    if (!cached) {
      return { vehicleId, status: 'OFFLINE', lastSeenAt: null };
    }
    const ageMs = Date.now() - Date.parse(cached.lastSeenAt);
    if (ageMs > 60_000 && cached.status !== 'OFFLINE') {
      return { ...cached, status: 'OFFLINE' };
    }
    return cached;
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
