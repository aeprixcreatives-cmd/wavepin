import { prisma } from '@/config/database';
import { AppError } from '@/middleware/errorHandler';
import { getSocketServer } from '@/socket';
import { reconciliationQueue } from '@/jobs/reconciliation.job';
import { parsePaginationParams, formatPaginatedResponse } from '@/utils/pagination';
import { ManualCountEventInput, FarePaymentEventInput } from './events.schema';
import { EventSource, EventDirection, TripStatus } from '@/types/enums';

export class PassengerEventsService {
  async recordManualCount(input: ManualCountEventInput, conductorId?: string) {
    const isBoarding = input.direction === EventDirection.BOARDING;
    const delta = isBoarding ? input.count : -input.count;

    const { event, vehicleId, currentOccupancy } = await prisma.$transaction(async (tx) => {
      const trip = await tx.trip.findUnique({
        where: { id: input.tripId },
      });

      if (!trip) {
        throw new AppError(404, 'Trip not found');
      }

      if (trip.status !== TripStatus.IN_PROGRESS) {
        throw new AppError(400, `Cannot record event for trip with status '${trip.status}'`);
      }

      const createdEvent = await tx.passengerEvent.create({
        data: {
          tripId: input.tripId,
          source: EventSource.MANUAL,
          direction: input.direction,
          count: input.count,
          latitude: input.latitude || null,
          longitude: input.longitude || null,
          conductorId: conductorId || null,
        },
      });

      const nextBoarded = trip.totalBoarded + (isBoarding ? input.count : 0);
      const nextAlighted = trip.totalAlighted + (!isBoarding ? input.count : 0);
      const occupancy = Math.max(0, nextBoarded - nextAlighted);
      const maxOccupancy = Math.max(trip.maxOccupancy, occupancy);

      await tx.trip.update({
        where: { id: input.tripId },
        data: {
          totalBoarded: isBoarding ? { increment: input.count } : undefined,
          totalAlighted: !isBoarding ? { increment: input.count } : undefined,
          maxOccupancy,
        },
      });

      return {
        event: createdEvent,
        vehicleId: trip.vehicleId,
        currentOccupancy: occupancy,
      };
    });

    // Emit real-time passenger:update via Socket.IO
    const io = getSocketServer();
    if (io) {
      io.to(`trip:${input.tripId}`).emit('passenger:update', {
        tripId: input.tripId,
        vehicleId,
        currentCount: currentOccupancy,
        delta,
        direction: input.direction,
        source: EventSource.MANUAL,
        timestamp: event.timestamp.toISOString(),
      });
    }

    // Trigger deduplicated reconciliation job in Bull queue
    await reconciliationQueue.add(
      {
        tripId: input.tripId,
        vehicleId,
        triggeredAt: new Date().toISOString(),
      },
      {
        jobId: `reconcile-${input.tripId}`,
        delay: 3000,
        removeOnComplete: true,
        removeOnFail: 50,
      },
    );

    return event;
  }

  async recordFarePayment(input: FarePaymentEventInput, conductorId?: string) {
    const { event, vehicleId } = await prisma.$transaction(async (tx) => {
      const trip = await tx.trip.findUnique({
        where: { id: input.tripId },
      });

      if (!trip) {
        throw new AppError(404, 'Trip not found');
      }

      if (trip.status !== TripStatus.IN_PROGRESS) {
        throw new AppError(400, `Cannot record fare for trip with status '${trip.status}'`);
      }

      const createdEvent = await tx.passengerEvent.create({
        data: {
          tripId: input.tripId,
          source: EventSource.MANUAL,
          direction: EventDirection.BOARDING,
          count: input.passengerCount,
          fareType: input.fareType,
          fareAmount: input.fareAmount,
          latitude: input.latitude || null,
          longitude: input.longitude || null,
          conductorId: conductorId || null,
        },
      });

      await tx.trip.update({
        where: { id: input.tripId },
        data: {
          revenueEstimated: { increment: input.fareAmount },
        },
      });

      return { event: createdEvent, vehicleId: trip.vehicleId };
    });

    // Emit fare:collected socket event
    const io = getSocketServer();
    if (io) {
      io.to(`trip:${input.tripId}`).emit('fare:collected', {
        tripId: input.tripId,
        vehicleId,
        fareType: input.fareType,
        amount: input.fareAmount,
        count: input.passengerCount,
        timestamp: event.timestamp.toISOString(),
      });
    }

    return event;
  }

  async getTripEvents(tripId: string, query: any) {
    const { page, limit, skip } = parsePaginationParams(query);

    const where: any = { tripId };
    if (query.source) where.source = query.source;
    if (query.direction) where.direction = query.direction;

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

  async getTripSummary(tripId: string) {
    const trip = await prisma.trip.findUnique({
      where: { id: tripId },
      include: {
        vehicle: true,
        route: true,
      },
    });

    if (!trip) {
      throw new AppError(404, 'Trip not found');
    }

    const events = await prisma.passengerEvent.findMany({
      where: { tripId },
    });

    const manualBoarded = events
      .filter(
        (e) =>
          e.source === EventSource.MANUAL &&
          e.direction === EventDirection.BOARDING &&
          e.fareAmount === null,
      )
      .reduce((sum, e) => sum + e.count, 0);

    const manualAlighted = events
      .filter((e) => e.source === EventSource.MANUAL && e.direction === EventDirection.ALIGHTING)
      .reduce((sum, e) => sum + e.count, 0);

    const cvBoarded = events
      .filter((e) => e.source === EventSource.COMPUTER_VISION && e.direction === EventDirection.BOARDING)
      .reduce((sum, e) => sum + e.count, 0);

    const cvAlighted = events
      .filter((e) => e.source === EventSource.COMPUTER_VISION && e.direction === EventDirection.ALIGHTING)
      .reduce((sum, e) => sum + e.count, 0);

    const currentOccupancy = Math.max(
      0,
      trip.initialPassengerCount + manualBoarded - manualAlighted,
    );
    const capacity = trip.vehicle.capacity || 0;

    return {
      tripId,
      status: trip.status,
      currentOccupancy,
      maxOccupancy: trip.maxOccupancy,
      vehicleCapacity: capacity,
      occupancyRate: capacity > 0 ? (currentOccupancy / capacity) * 100 : 0,
      counts: {
        manual: { boarded: manualBoarded, alighted: manualAlighted },
        cv: { boarded: cvBoarded, alighted: cvAlighted },
      },
      revenueEstimated: trip.revenueEstimated,
    };
  }
}

export const passengerEventsService = new PassengerEventsService();
