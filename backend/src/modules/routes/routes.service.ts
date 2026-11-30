import { prisma } from '@/config/database';
import { AppError } from '@/middleware/errorHandler';
import { parsePaginationParams, formatPaginatedResponse } from '@/utils/pagination';
import { CreateRouteInput, UpdateRouteInput, QueryRoutesInput } from './routes.schema';

export class RoutesService {
  async listRoutes(query: QueryRoutesInput) {
    const { page, limit, skip } = parsePaginationParams(query);

    const where: any = {};
    if (query.isActive !== undefined) {
      where.isActive = query.isActive === 'true';
    }
    if (query.search) {
      where.OR = [
        { code: { contains: query.search, mode: 'insensitive' } },
        { name: { contains: query.search, mode: 'insensitive' } },
        { origin: { contains: query.search, mode: 'insensitive' } },
        { destination: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [total, routes] = await Promise.all([
      prisma.route.count({ where }),
      prisma.route.findMany({
        where,
        skip,
        take: limit,
        include: {
          fareConfigs: true,
        },
        orderBy: { code: 'asc' },
      }),
    ]);

    return formatPaginatedResponse(routes, total, page, limit);
  }

  async getRouteById(id: string) {
    const route = await prisma.route.findUnique({
      where: { id },
      include: {
        fareConfigs: true,
        trips: {
          take: 5,
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!route) {
      throw new AppError(404, 'Route not found');
    }

    return route;
  }

  async createRoute(input: CreateRouteInput) {
    const existing = await prisma.route.findUnique({
      where: { code: input.code },
    });

    if (existing) {
      throw new AppError(409, 'Route with this code already exists');
    }

    const route = await prisma.route.create({
      data: {
        code: input.code,
        name: input.name,
        origin: input.origin,
        destination: input.destination,
        distanceKm: input.distanceKm,
        stops: input.stops || [],
      },
    });

    return route;
  }

  async updateRoute(id: string, input: UpdateRouteInput) {
    await this.getRouteById(id);

    const updated = await prisma.route.update({
      where: { id },
      data: input,
    });

    return updated;
  }

  async deleteRoute(id: string) {
    await this.getRouteById(id);

    await prisma.route.update({
      where: { id },
      data: { isActive: false },
    });

    return { message: 'Route deactivated successfully' };
  }
}

export const routesService = new RoutesService();
