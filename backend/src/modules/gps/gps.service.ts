import { prisma } from '@/config/database';
import { AppError } from '@/middleware/errorHandler';
import { getSocketServer } from '@/socket';
import { parsePaginationParams, formatPaginatedResponse } from '@/utils/pagination';
import { UpdateLocationInput, GetGpsHistoryQuery } from './gps.schema';

export class GpsService {
  async recordLocation(input: UpdateLocationInput) {
    const vehicle = await prisma.vehicle.findUnique({
      where: { id: input.vehicleId },
    });

    if (!vehicle) {
      throw new AppError(404, 'Vehicle not found');
    }

    const recordedTime = input.timestamp ? new Date(input.timestamp) : new Date();

    if (input.tripId) {
      const trip = await prisma.trip.findUnique({
        where: { id: input.tripId },
        select: { id: true, vehicleId: true },
      });
      if (!trip) {
        throw new AppError(404, 'Trip not found');
      }
      if (trip.vehicleId !== input.vehicleId) {
        throw new AppError(400, 'Trip does not belong to this vehicle');
      }
    }

    const shouldUpdateVehiclePos =
      !vehicle.lastLocationUpdate || recordedTime >= vehicle.lastLocationUpdate;

    const log = await prisma.$transaction(async (tx) => {
      // 1. Save GPS log
      const createdLog = await tx.gpsLog.create({
        data: {
          vehicleId: input.vehicleId,
          tripId: input.tripId || null,
          latitude: input.latitude,
          longitude: input.longitude,
          speed: input.speed || null,
          heading: input.heading || null,
          timestamp: recordedTime,
        },
      });

      // 2. Only update vehicle current position if timestamp is newer than last known
      if (shouldUpdateVehiclePos) {
        await tx.vehicle.update({
          where: { id: input.vehicleId },
          data: {
            currentLat: input.latitude,
            currentLng: input.longitude,
            lastLocationUpdate: recordedTime,
          },
        });
      }

      return createdLog;
    });

    // 3. Emit real-time vehicle:location event only for latest position
    const io = getSocketServer();
    if (io && shouldUpdateVehiclePos) {
      io.to(`vehicle:${input.vehicleId}`).emit('vehicle:location', {
        vehicleId: input.vehicleId,
        tripId: input.tripId || undefined,
        latitude: input.latitude,
        longitude: input.longitude,
        speed: input.speed || null,
        heading: input.heading || null,
        timestamp: recordedTime.toISOString(),
      });
    }

    return log;
  }

  async getHistory(vehicleId: string, query: GetGpsHistoryQuery) {
    const { page, limit, skip } = parsePaginationParams(query);

    const where: any = { vehicleId };
    if (query.tripId) where.tripId = query.tripId;
    if (query.startDate || query.endDate) {
      where.timestamp = {};
      if (query.startDate) where.timestamp.gte = new Date(query.startDate);
      if (query.endDate) where.timestamp.lte = new Date(query.endDate);
    }

    const [total, logs] = await Promise.all([
      prisma.gpsLog.count({ where }),
      prisma.gpsLog.findMany({
        where,
        skip,
        take: limit,
        orderBy: { timestamp: 'desc' },
      }),
    ]);

    return formatPaginatedResponse(logs, total, page, limit);
  }

  async getLatestLocation(vehicleId: string) {
    const vehicle = await prisma.vehicle.findUnique({
      where: { id: vehicleId },
      select: {
        id: true,
        plateNumber: true,
        currentLat: true,
        currentLng: true,
        lastLocationUpdate: true,
      },
    });

    if (!vehicle) {
      throw new AppError(404, 'Vehicle not found');
    }

    return vehicle;
  }
}

export const gpsService = new GpsService();
