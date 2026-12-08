import { prisma } from '@/config/database';
import { AppError } from '@/middleware/errorHandler';
import { parsePaginationParams, formatPaginatedResponse } from '@/utils/pagination';
import { getSocketServer } from '@/socket';
import { tripSummaryQueue } from '@/jobs/tripSummary.job';
import { assertTripAccess, isAdminOrOperator, parseOptionalDate } from '@/utils/ownership';
import { AuthUser } from '@/types/express';
import { StartTripInput, EndTripInput, QueryTripsInput } from './trips.schema';
import { Role, TripStatus } from '@/types/enums';

export class TripsService {
  async startTrip(input: StartTripInput, actor?: AuthUser) {
    if (actor) {
      if (actor.role === Role.DRIVER && input.driverId !== actor.id) {
        throw new AppError(403, 'Forbidden: Drivers can only start trips assigned to themselves');
      }
      if (actor.role === Role.CONDUCTOR && input.conductorId && input.conductorId !== actor.id) {
        throw new AppError(403, 'Forbidden: Conductors cannot start trips on behalf of another conductor');
      }
    }

    const conductorId =
      input.conductorId ?? (actor?.role === Role.CONDUCTOR ? actor.id : null);

    const trip = await prisma.$transaction(async (tx) => {
      // Lock vehicle row to prevent concurrent active trips on the same vehicle
      await tx.$queryRaw`SELECT id FROM vehicles WHERE id = ${input.vehicleId} FOR UPDATE`;

      const [vehicle, route, driver, conductor, activeTrip] = await Promise.all([
        tx.vehicle.findUnique({ where: { id: input.vehicleId } }),
        tx.route.findUnique({ where: { id: input.routeId } }),
        tx.user.findUnique({ where: { id: input.driverId } }),
        conductorId ? tx.user.findUnique({ where: { id: conductorId } }) : Promise.resolve(null),
        tx.trip.findFirst({
          where: {
            vehicleId: input.vehicleId,
            status: TripStatus.IN_PROGRESS,
          },
        }),
      ]);

      if (!vehicle) throw new AppError(404, 'Vehicle not found');
      if (!vehicle.isActive) throw new AppError(400, 'Vehicle is inactive and cannot start a trip');
      if (!route) throw new AppError(404, 'Route not found');
      if (!route.isActive) throw new AppError(400, 'Route is inactive');
      if (!driver || !driver.isActive) throw new AppError(404, 'Driver not found or inactive');
      if (driver.role !== Role.DRIVER) {
        throw new AppError(400, 'Assigned driverId must belong to a user with DRIVER role');
      }
      if (conductorId) {
        if (!conductor || !conductor.isActive) {
          throw new AppError(404, 'Conductor not found or inactive');
        }
        if (conductor.role !== Role.CONDUCTOR && conductor.role !== Role.DRIVER) {
          throw new AppError(400, 'Assigned conductorId must have CONDUCTOR or DRIVER role');
        }
      }
      if (activeTrip) {
        throw new AppError(400, 'This vehicle already has an active trip in progress');
      }

      return await tx.trip.create({
        data: {
          vehicleId: input.vehicleId,
          routeId: input.routeId,
          driverId: input.driverId,
          conductorId,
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
    });

    const io = getSocketServer();
    if (io) {
      io.to(`vehicle:${trip.vehicleId}`)
        .to(`trip:${trip.id}`)
        .to('monitoring:alerts')
        .emit('trip:started', {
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

  async endTrip(id: string, input?: EndTripInput, actor?: AuthUser) {
    const existingTrip = await prisma.trip.findUnique({ where: { id } });
    if (!existingTrip) {
      throw new AppError(404, 'Trip not found');
    }

    await assertTripAccess(existingTrip, actor);

    if (existingTrip.status !== TripStatus.IN_PROGRESS) {
      throw new AppError(400, `Cannot end trip with status '${existingTrip.status}'`);
    }

    const endTime = new Date();
    const { count } = await prisma.trip.updateMany({
      where: { id, status: TripStatus.IN_PROGRESS },
      data: {
        status: TripStatus.COMPLETED,
        endTime,
        ...(input?.finalPassengerCount !== undefined && {
          maxOccupancy: Math.max(existingTrip.maxOccupancy, input.finalPassengerCount),
        }),
      },
    });

    if (count === 0) {
      throw new AppError(400, 'Trip has already been ended');
    }

    const updatedTrip = await prisma.trip.findUniqueOrThrow({
      where: { id },
      include: {
        vehicle: true,
        route: true,
      },
    });

    await tripSummaryQueue.add({ tripId: id }, { jobId: `summary-${id}`, removeOnComplete: true });

    return updatedTrip;
  }

  async getTripById(id: string, actor?: AuthUser) {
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

    await assertTripAccess(trip, actor);

    return trip;
  }

  async getActiveTrips(actor?: AuthUser) {
    const where: any = { status: TripStatus.IN_PROGRESS };

    if (actor && !isAdminOrOperator(actor.role)) {
      where.OR = [
        { driverId: actor.id },
        { conductorId: actor.id },
        { vehicle: { assignedDriverId: actor.id } },
      ];
    }

    const activeTrips = await prisma.trip.findMany({
      where,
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

  async listTripHistory(query: QueryTripsInput, actor?: AuthUser) {
    const { page, limit, skip } = parsePaginationParams(query);

    const where: any = {};
    if (query.status) where.status = query.status;
    if (query.vehicleId) where.vehicleId = query.vehicleId;
    if (query.driverId) where.driverId = query.driverId;
    if (query.routeId) where.routeId = query.routeId;

    if (actor && !isAdminOrOperator(actor.role)) {
      where.OR = [
        { driverId: actor.id },
        { conductorId: actor.id },
        { vehicle: { assignedDriverId: actor.id } },
      ];
    }

    const startDate = parseOptionalDate(query.startDate, 'startDate');
    const endDate = parseOptionalDate(query.endDate, 'endDate');
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = startDate;
      if (endDate) where.createdAt.lte = endDate;
    }

    const [total, trips] = await Promise.all([
      prisma.trip.count({ where }),
      prisma.trip.findMany({
        where,
        skip,
        take: limit,
        include: {
          vehicle: { select: { id: true, plateNumber: true, model: true, capacity: true } },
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
