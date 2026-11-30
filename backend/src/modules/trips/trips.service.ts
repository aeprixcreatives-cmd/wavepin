import { prisma } from '@/config/database';
import { AppError } from '@/middleware/errorHandler';
import { parsePaginationParams, formatPaginatedResponse } from '@/utils/pagination';
import { getSocketServer } from '@/socket';
import { tripSummaryQueue } from '@/jobs/tripSummary.job';
import { StartTripInput, QueryTripsInput } from './trips.schema';
import { TripStatus } from '@/types/enums';

export class TripsService {
  async startTrip(input: StartTripInput) {
    // Check if vehicle currently has an active trip
    const activeTrip = await prisma.trip.findFirst({
      where: {
        vehicleId: input.vehicleId,
        status: TripStatus.IN_PROGRESS,
      },
    });

    if (activeTrip) {
      throw new AppError(400, 'This vehicle already has an active trip in progress');
    }

    const trip = await prisma.trip.create({
      data: {
        vehicleId: input.vehicleId,
        routeId: input.routeId,
        driverId: input.driverId,
        conductorId: input.conductorId || null,
        status: TripStatus.IN_PROGRESS,
        startTime: new Date(),
        initialPassengerCount: input.initialPassengerCount,
        totalBoarded: input.initialPassengerCount,
        maxOccupancy: input.initialPassengerCount,
      },
      include: {
        vehicle: true,
        route: true,
        driver: {
          select: { id: true, firstName: true, lastName: true },
        },
        conductor: {
          select: { id: true, firstName: true, lastName: true },
        },
      },
    });

    // Broadcast trip:started via WebSocket
    const io = getSocketServer();
    if (io) {
      io.emit('trip:started', {
        tripId: trip.id,
        vehicleId: trip.vehicleId,
        routeId: trip.routeId,
        driverId: trip.driverId,
        conductorId: trip.conductorId,
        startTime: trip.startTime!.toISOString(),
      });
    }

    return trip;
  }

  async endTrip(id: string) {
    const trip = await prisma.trip.findUnique({
      where: { id },
    });

    if (!trip) {
      throw new AppError(404, 'Trip not found');
    }

    if (trip.status !== TripStatus.IN_PROGRESS) {
      throw new AppError(400, `Cannot end trip with status '${trip.status}'`);
    }

    const updatedTrip = await prisma.trip.update({
      where: { id },
      data: {
        status: TripStatus.COMPLETED,
        endTime: new Date(),
      },
      include: {
        vehicle: true,
        route: true,
      },
    });

    // Enqueue end-of-trip aggregation background job
    await tripSummaryQueue.add({ tripId: id });

    return updatedTrip;
  }

  async getTripById(id: string) {
    const trip = await prisma.trip.findUnique({
      where: { id },
      include: {
        vehicle: true,
        route: true,
        driver: { select: { id: true, firstName: true, lastName: true } },
        conductor: { select: { id: true, firstName: true, lastName: true } },
        discrepancyAlerts: { orderBy: { createdAt: 'desc' } },
        _count: {
          select: {
            passengerEvents: true,
            gpsLogs: true,
            discrepancyAlerts: true,
          },
        },
      },
    });

    if (!trip) {
      throw new AppError(404, 'Trip not found');
    }

    return trip;
  }

  async getActiveTrips() {
    const activeTrips = await prisma.trip.findMany({
      where: { status: TripStatus.IN_PROGRESS },
      include: {
        vehicle: {
          select: {
            id: true,
            plateNumber: true,
            model: true,
            capacity: true,
            currentLat: true,
            currentLng: true,
            lastLocationUpdate: true,
          },
        },
        route: { select: { id: true, code: true, name: true } },
        driver: { select: { id: true, firstName: true, lastName: true } },
      },
      orderBy: { startTime: 'desc' },
    });

    return activeTrips;
  }

  async listTripHistory(query: QueryTripsInput) {
    const { page, limit, skip } = parsePaginationParams(query);

    const where: any = {};
    if (query.status) where.status = query.status;
    if (query.vehicleId) where.vehicleId = query.vehicleId;
    if (query.driverId) where.driverId = query.driverId;
    if (query.routeId) where.routeId = query.routeId;

    if (query.startDate || query.endDate) {
      where.createdAt = {};
      if (query.startDate) where.createdAt.gte = new Date(query.startDate);
      if (query.endDate) where.createdAt.lte = new Date(query.endDate);
    }

    const [total, trips] = await Promise.all([
      prisma.trip.count({ where }),
      prisma.trip.findMany({
        where,
        skip,
        take: limit,
        include: {
          vehicle: { select: { id: true, plateNumber: true, model: true } },
          route: { select: { id: true, code: true, name: true } },
          driver: { select: { id: true, firstName: true, lastName: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return formatPaginatedResponse(trips, total, page, limit);
  }
}

export const tripsService = new TripsService();
