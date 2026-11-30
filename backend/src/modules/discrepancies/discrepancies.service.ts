import { prisma } from '@/config/database';
import { AppError } from '@/middleware/errorHandler';
import { parsePaginationParams, formatPaginatedResponse } from '@/utils/pagination';
import {
  QueryDiscrepanciesInput,
  UpdateDiscrepancyStatusInput,
} from './discrepancies.schema';
import { AlertStatus, AlertSeverity } from '@/types/enums';

export class DiscrepanciesService {
  async listDiscrepancies(query: QueryDiscrepanciesInput) {
    const { page, limit, skip } = parsePaginationParams(query);

    const where: any = {};
    if (query.tripId) where.tripId = query.tripId;
    if (query.vehicleId) where.vehicleId = query.vehicleId;
    if (query.severity) where.severity = query.severity as AlertSeverity;
    if (query.status) where.status = query.status as AlertStatus;

    const [total, alerts] = await Promise.all([
      prisma.discrepancyAlert.count({ where }),
      prisma.discrepancyAlert.findMany({
        where,
        skip,
        take: limit,
        include: {
          vehicle: { select: { plateNumber: true, model: true } },
          trip: {
            select: {
              id: true,
              startTime: true,
              route: { select: { code: true, name: true } },
            },
          },
          resolvedBy: { select: { id: true, firstName: true, lastName: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return formatPaginatedResponse(alerts, total, page, limit);
  }

  async getDiscrepancyById(id: string) {
    const alert = await prisma.discrepancyAlert.findUnique({
      where: { id },
      include: {
        vehicle: true,
        trip: {
          include: {
            driver: { select: { id: true, firstName: true, lastName: true } },
            conductor: { select: { id: true, firstName: true, lastName: true } },
            route: true,
          },
        },
        resolvedBy: { select: { id: true, firstName: true, lastName: true } },
      },
    });

    if (!alert) {
      throw new AppError(404, 'Discrepancy alert not found');
    }

    return alert;
  }

  async updateStatus(id: string, input: UpdateDiscrepancyStatusInput, resolvedById?: string) {
    await this.getDiscrepancyById(id);

    const updated = await prisma.discrepancyAlert.update({
      where: { id },
      data: {
        status: input.status,
        ...(input.notes && { notes: input.notes }),
        ...(input.status === AlertStatus.RESOLVED && resolvedById && { resolvedById }),
      },
      include: {
        resolvedBy: { select: { id: true, firstName: true, lastName: true } },
      },
    });

    return updated;
  }
}

export const discrepanciesService = new DiscrepanciesService();
