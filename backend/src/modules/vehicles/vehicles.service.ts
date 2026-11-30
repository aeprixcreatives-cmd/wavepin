import { prisma } from '@/config/database';
import { AppError } from '@/middleware/errorHandler';
import { parsePaginationParams, formatPaginatedResponse } from '@/utils/pagination';
import { getSocketServer } from '@/socket';
import {
  CreateVehicleInput,
  UpdateVehicleInput,
  UpdateVehicleLocationInput,
  QueryVehiclesInput,
} from './vehicles.schema';
import { VehicleType } from '@/types/enums';

export class VehiclesService {
  async listVehicles(query: QueryVehiclesInput) {
    const { page, limit, skip } = parsePaginationParams(query);

    const where: any = {};
    if (query.type) {
      where.type = query.type as VehicleType;
    }
    if (query.isActive !== undefined) {
      where.isActive = query.isActive === 'true';
    }
    if (query.search) {
      where.OR = [
        { plateNumber: { contains: query.search, mode: 'insensitive' } },
        { model: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [total, vehicles] = await Promise.all([
      prisma.vehicle.count({ where }),
      prisma.vehicle.findMany({
        where,
        skip,
        take: limit,
        include: {
          assignedDriver: {
            select: { id: true, firstName: true, lastName: true, phone: true },
          },
        },
        orderBy: { updatedAt: 'desc' },
      }),
    ]);

    return formatPaginatedResponse(vehicles, total, page, limit);
  }

  async getVehicleById(id: string) {
    const vehicle = await prisma.vehicle.findUnique({
      where: { id },
      include: {
        assignedDriver: {
          select: { id: true, firstName: true, lastName: true, phone: true },
        },
        trips: {
          take: 5,
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!vehicle) {
      throw new AppError(404, 'Vehicle not found');
    }

    return vehicle;
  }

  async createVehicle(input: CreateVehicleInput) {
    const existing = await prisma.vehicle.findUnique({
      where: { plateNumber: input.plateNumber },
    });

    if (existing) {
      throw new AppError(409, 'Plate number already registered');
    }

    const vehicle = await prisma.vehicle.create({
      data: {
        plateNumber: input.plateNumber,
        model: input.model,
        capacity: input.capacity,
        type: input.type as VehicleType,
        assignedDriverId: input.assignedDriverId || null,
      },
    });

    return vehicle;
  }

  async updateVehicle(id: string, input: UpdateVehicleInput) {
    await this.getVehicleById(id);

    const updated = await prisma.vehicle.update({
      where: { id },
      data: {
        ...(input.plateNumber && { plateNumber: input.plateNumber }),
        ...(input.model && { model: input.model }),
        ...(input.capacity && { capacity: input.capacity }),
        ...(input.type && { type: input.type as VehicleType }),
        ...(input.assignedDriverId !== undefined && { assignedDriverId: input.assignedDriverId }),
        ...(input.isActive !== undefined && { isActive: input.isActive }),
      },
    });

    return updated;
  }

  async deleteVehicle(id: string) {
    await this.getVehicleById(id);

    await prisma.vehicle.update({
      where: { id },
      data: { isActive: false },
    });

    return { message: 'Vehicle deactivated successfully' };
  }

  async updateLocation(id: string, input: UpdateVehicleLocationInput) {
    const vehicle = await prisma.vehicle.update({
      where: { id },
      data: {
        currentLat: input.latitude,
        currentLng: input.longitude,
        lastLocationUpdate: new Date(),
      },
    });

    // Record GPS log entry
    await prisma.gpsLog.create({
      data: {
        vehicleId: id,
        tripId: input.tripId || null,
        latitude: input.latitude,
        longitude: input.longitude,
        speed: input.speed || null,
        heading: input.heading || null,
        timestamp: new Date(),
      },
    });

    // Broadcast WebSocket location event
    const io = getSocketServer();
    if (io) {
      io.to(`vehicle:${id}`).emit('vehicle:location', {
        vehicleId: id,
        tripId: input.tripId || undefined,
        latitude: input.latitude,
        longitude: input.longitude,
        speed: input.speed || null,
        heading: input.heading || null,
        timestamp: new Date().toISOString(),
      });
    }

    return vehicle;
  }
}

export const vehiclesService = new VehiclesService();
