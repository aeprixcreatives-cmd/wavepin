import { prisma } from '@/config/database';
import { parseOptionalDate } from '@/utils/ownership';
import { AnalyticsQueryInput, VehicleAnalyticsQueryInput } from './analytics.schema';

export class AnalyticsService {
  async getRevenueAnalytics(query: AnalyticsQueryInput) {
    const where: any = {};
    if (query.vehicleId) where.vehicleId = query.vehicleId;
    if (query.routeId) where.routeId = query.routeId;

    const startDate = parseOptionalDate(query.startDate, 'startDate');
    const endDate = parseOptionalDate(query.endDate, 'endDate');
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = startDate;
      if (endDate) where.createdAt.lte = endDate;
    }

    const trips = await prisma.trip.findMany({
      where,
      select: {
        id: true,
        revenueEstimated: true,
        startTime: true,
        vehicle: { select: { plateNumber: true, type: true } },
        route: { select: { code: true, name: true } },
      },
    });

    const totalRevenue = trips.reduce(
      (sum, trip) => sum + Number(trip.revenueEstimated || 0),
      0,
    );

    const revenueByRoute: Record<string, number> = {};
    for (const trip of trips) {
      const routeName = trip.route.name;
      revenueByRoute[routeName] = (revenueByRoute[routeName] || 0) + Number(trip.revenueEstimated || 0);
    }

    return {
      totalRevenue,
      tripCount: trips.length,
      averageRevenuePerTrip: trips.length > 0 ? totalRevenue / trips.length : 0,
      revenueByRoute,
    };
  }

  async getRidershipAnalytics(query: AnalyticsQueryInput) {
    const where: any = {};
    if (query.vehicleId) where.vehicleId = query.vehicleId;
    if (query.routeId) where.routeId = query.routeId;

    const startDate = parseOptionalDate(query.startDate, 'startDate');
    const endDate = parseOptionalDate(query.endDate, 'endDate');
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = startDate;
      if (endDate) where.createdAt.lte = endDate;
    }

    const trips = await prisma.trip.findMany({
      where,
      select: {
        totalBoarded: true,
        totalAlighted: true,
        maxOccupancy: true,
        vehicle: { select: { capacity: true } },
      },
    });

    const totalPassengers = trips.reduce((sum, t) => sum + t.totalBoarded, 0);
    const totalPeakOccupancy = trips.reduce((sum, t) => sum + t.maxOccupancy, 0);
    const totalCapacity = trips.reduce((sum, t) => sum + t.vehicle.capacity, 0);

    return {
      totalPassengers,
      totalTrips: trips.length,
      averageOccupancyRate: totalCapacity > 0 ? (totalPeakOccupancy / totalCapacity) * 100 : 0,
    };
  }

  async getDiscrepancyAnalytics(query: AnalyticsQueryInput) {
    const where: any = {};
    if (query.vehicleId) where.vehicleId = query.vehicleId;
    if (query.routeId) where.trip = { routeId: query.routeId };

    const startDate = parseOptionalDate(query.startDate, 'startDate');
    const endDate = parseOptionalDate(query.endDate, 'endDate');
    if (startDate || endDate) {
      where.timestamp = {};
      if (startDate) where.timestamp.gte = startDate;
      if (endDate) where.timestamp.lte = endDate;
    }

    const alerts = await prisma.discrepancyAlert.findMany({
      where,
      select: {
        severity: true,
        status: true,
        diffCount: true,
      },
    });

    const severityCounts = {
      LOW: alerts.filter((a) => a.severity === 'LOW').length,
      MEDIUM: alerts.filter((a) => a.severity === 'MEDIUM').length,
      HIGH: alerts.filter((a) => a.severity === 'HIGH').length,
      CRITICAL: alerts.filter((a) => a.severity === 'CRITICAL').length,
    };

    const totalDiffPassengers = alerts.reduce((sum, a) => sum + a.diffCount, 0);

    return {
      totalAlerts: alerts.length,
      totalDiffPassengers,
      severityCounts,
      openAlerts: alerts.filter((a) => a.status === 'OPEN').length,
      resolvedAlerts: alerts.filter((a) => a.status === 'RESOLVED').length,
    };
  }

  async getVehicleAnalytics(vehicleId: string, query: VehicleAnalyticsQueryInput) {
    const tripWhere: any = {};
    const startDate = parseOptionalDate(query.startDate, 'startDate');
    const endDate = parseOptionalDate(query.endDate, 'endDate');
    if (startDate || endDate) {
      tripWhere.createdAt = {};
      if (startDate) tripWhere.createdAt.gte = startDate;
      if (endDate) tripWhere.createdAt.lte = endDate;
    }

    const vehicle = await prisma.vehicle.findUnique({
      where: { id: vehicleId },
      include: {
        trips: {
          where: tripWhere,
          orderBy: { createdAt: 'desc' },
        },
        discrepancyAlerts: {
          where: { status: 'OPEN' },
        },
      },
    });

    if (!vehicle) {
      return null;
    }

    const totalRevenue = vehicle.trips.reduce(
      (sum, trip) => sum + Number(trip.revenueEstimated || 0),
      0,
    );
    const totalPassengers = vehicle.trips.reduce(
      (sum, trip) => sum + trip.totalBoarded,
      0,
    );

    return {
      vehicleId: vehicle.id,
      plateNumber: vehicle.plateNumber,
      model: vehicle.model,
      capacity: vehicle.capacity,
      type: vehicle.type,
      totalTrips: vehicle.trips.length,
      totalRevenue,
      totalPassengers,
      openDiscrepancies: vehicle.discrepancyAlerts.length,
    };
  }
}

export const analyticsService = new AnalyticsService();
