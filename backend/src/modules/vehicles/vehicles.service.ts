import { prisma } from '@/config/database';
import { AppError } from '@/middleware/errorHandler';
import { parsePaginationParams, formatPaginatedResponse } from '@/utils/pagination';
import { gpsService } from '@/modules/gps/gps.service';
import { AuthUser } from '@/types/express';
import {
  CreateVehicleInput,
  UpdateVehicleInput,
  UpdateVehicleLocationInput,
  QueryVehiclesInput,
} from './vehicles.schema';
import { Role, VehicleType } from '@/types/enums';

export class VehiclesService {
  private async validateAssignedDriver(driverId?: string | null): Promise<void> {
    if (!driverId) return;
    const driver = await prisma.user.findUnique({
      where: { id: driverId },
      select: { id: true, role: true, isActive: true },
    });
    if (!driver || !driver.isActive) {
      throw new AppError(404, 'Assigned driver not found or inactive');
    }
    if (driver.role !== Role.DRIVER) {
      throw new AppError(400, 'Assigned user must have DRIVER role');
    }
  }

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

    await this.validateAssignedDriver(input.assignedDriverId);

    const vehicle = await prisma.vehicle.create({
      data: {
        plateNumber: input.plateNumber,
        model: input.model,
        capacity: input.capacity,
        type: input.type as VehicleType,
        assignedDriverId: input.assignedDriverId ?? null,
      },
    });

    return vehicle;
  }

  async updateVehicle(id: string, input: UpdateVehicleInput) {
    await this.getVehicleById(id);

    if (input.plateNumber !== undefined) {
      const duplicate = await prisma.vehicle.findFirst({
        where: { plateNumber: input.plateNumber, id: { not: id } },
        select: { id: true },
      });
      if (duplicate) {
        throw new AppError(409, 'Plate number already registered to another vehicle');
      }
    }

    if (input.assignedDriverId !== undefined) {
      await this.validateAssignedDriver(input.assignedDriverId);
    }

    const updated = await prisma.vehicle.update({
      where: { id },
      data: {
        ...(input.plateNumber !== undefined && { plateNumber: input.plateNumber }),
        ...(input.model !== undefined && { model: input.model }),
        ...(input.capacity !== undefined && { capacity: input.capacity }),
        ...(input.type !== undefined && { type: input.type as VehicleType }),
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

  async updateLocation(id: string, input: UpdateVehicleLocationInput, actor?: AuthUser) {
    await gpsService.recordLocation(
      {
        vehicleId: id,
        tripId: input.tripId,
        latitude: input.latitude,
        longitude: input.longitude,
        speed: input.speed,
        heading: input.heading,
      },
      actor,
    );

    return await this.getVehicleById(id);
  }
}

export const vehiclesService = new VehiclesService();
