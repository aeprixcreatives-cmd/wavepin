import { prisma } from '@/config/database';
import { AppError } from '@/middleware/errorHandler';
import { getSocketServer } from '@/socket';
import { reconciliationQueue } from '@/jobs/reconciliation.job';
import { parsePaginationParams, formatPaginatedResponse } from '@/utils/pagination';
import { ManualCountEventInput, FarePaymentEventInput } from './events.schema';
import { EventSource, EventDirection } from '@/types/enums';

export class PassengerEventsService {
  async recordManualCount(input: ManualCountEventInput, conductorId?: string) {
    const trip = await prisma.trip.findUnique({
      where: { id: input.tripId },
    });

    if (!trip) {
      throw new AppError(404, 'Trip not found');
    }

    // 1. Create passenger event record
    const event = await prisma.passengerEvent.create({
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

    // 2. Update trip counters
    const isBoarding = input.direction === EventDirection.BOARDING;
    const delta = isBoarding ? input.count : -input.count;

    const currentOccupancy = Math.max(
      0,
      trip.totalBoarded - trip.totalAlighted + delta,
    );
    const maxOccupancy = Math.max(trip.maxOccupancy, currentOccupancy);

    await prisma.trip.update({
      where: { id: input.tripId },
      data: {
        totalBoarded: isBoarding ? { increment: input.count } : undefined,
        totalAlighted: !isBoarding ? { increment: input.count } : undefined,
        maxOccupancy,
      },
    });

    // 3. Emit real-time passenger:update via Socket.IO
    const io = getSocketServer();
    if (io) {
      io.to(`trip:${input.tripId}`).emit('passenger:update', {
        tripId: input.tripId,
        vehicleId: trip.vehicleId,
        currentCount: currentOccupancy,
        delta,
        direction: input.direction,
        source: EventSource.MANUAL,
        timestamp: event.timestamp.toISOString(),
      });
    }

    // 4. Trigger reconciliation job in Bull queue
    await reconciliationQueue.add(
      {
        tripId: input.tripId,
        vehicleId: trip.vehicleId,
        triggeredAt: new Date().toISOString(),
      },
      { delay: 3000 }, // Brief debounce delay to bundle simultaneous entries
    );

    return event;
  }

  async recordFarePayment(input: FarePaymentEventInput, conductorId?: string) {
    const trip = await prisma.trip.findUnique({
      where: { id: input.tripId },
    });

    if (!trip) {
      throw new AppError(404, 'Trip not found');
    }

    const event = await prisma.passengerEvent.create({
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

    // Increment estimated trip revenue
    await prisma.trip.update({
      where: { id: input.tripId },
      data: {
        revenueEstimated: { increment: input.fareAmount },
      },
    });

    // Emit fare:collected socket event
    const io = getSocketServer();
    if (io) {
      io.to(`trip:${input.tripId}`).emit('fare:collected', {
        tripId: input.tripId,
        vehicleId: trip.vehicleId,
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

    const currentOccupancy = Math.max(0, manualBoarded - manualAlighted);

    return {
      tripId,
      status: trip.status,
      currentOccupancy,
      maxOccupancy: trip.maxOccupancy,
      vehicleCapacity: trip.vehicle.capacity,
      occupancyRate: (currentOccupancy / trip.vehicle.capacity) * 100,
      counts: {
        manual: { boarded: manualBoarded, alighted: manualAlighted },
        cv: { boarded: cvBoarded, alighted: cvAlighted },
      },
      revenueEstimated: trip.revenueEstimated,
    };
  }
}

export const passengerEventsService = new PassengerEventsService();
