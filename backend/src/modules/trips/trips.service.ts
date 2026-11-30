import { prisma } from '@/config/database';
import { AppError } from '@/middleware/errorHandler';
import { parsePaginationParams, formatPaginatedResponse } from '@/utils/pagination';
import { getSocketServer } from '@/socket';
import { tripSummaryQueue } from '@/jobs/tripSummary.job';
import { StartTripInput, QueryTripsInput } from './trips.schema';
import { TripStatus } from '@/types/enums';

export class TripsService {
  async startTrip(input: StartTripInput) {
    const [vehicle, route, driver, activeTrip] = await Promise.all([
      prisma.vehicle.findUnique({ where: { id: input.vehicleId } }),
      prisma.route.findUnique({ where: { id: input.routeId } }),
      prisma.user.findUnique({ where: { id: input.driverId } }),
      prisma.trip.findFirst({
        where: {
          vehicleId: input.vehicleId,
          status: TripStatus.IN_PROGRESS,
        },
      }),
    ]);

    if (!vehicle) throw new AppError(404, 'Vehicle not found');
    if (!route) throw new AppError(404, 'Route not found');
    if (!driver) throw new AppError(404, 'Driver not found');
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
    const endTime = new Date();
    const { count } = await prisma.trip.updateMany({
      where: { id, status: TripStatus.IN_PROGRESS },
      data: {
        status: TripStatus.COMPLETED,
        endTime,
      },
    });

    if (count === 0) {
      const existing = await prisma.trip.findUnique({ where: { id } });
      if (!existing) {
        throw new AppError(404, 'Trip not found');
      }
      throw new AppError(400, `Cannot end trip with status '${existing.status}'`);
    }

    const updatedTrip = await prisma.trip.findUniqueOrThrow({
      where: { id },
      include: {
        vehicle: true,
        route: true,
      },
    });

    // Enqueue end-of-trip aggregation background job
    await tripSummaryQueue.add({ tripId: id }, { jobId: `summary-${id}`, removeOnComplete: true });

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
