import { prisma } from '@/config/database';
import { AnalyticsQueryInput, VehicleAnalyticsQueryInput } from './analytics.schema';

export class AnalyticsService {
  async getRevenueAnalytics(query: AnalyticsQueryInput) {
    const where: any = {};
    if (query.vehicleId) where.vehicleId = query.vehicleId;
    if (query.routeId) where.routeId = query.routeId;

    if (query.startDate || query.endDate) {
      where.createdAt = {};
      if (query.startDate) where.createdAt.gte = new Date(query.startDate);
      if (query.endDate) where.createdAt.lte = new Date(query.endDate);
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

    // Grouping summary by route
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

    if (query.startDate || query.endDate) {
      where.createdAt = {};
      if (query.startDate) where.createdAt.gte = new Date(query.startDate);
      if (query.endDate) where.createdAt.lte = new Date(query.endDate);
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
    const totalCapacity = trips.reduce((sum, t) => sum + t.vehicle.capacity, 0);

    return {
      totalPassengers,
      totalTrips: trips.length,
      averageOccupancyRate: totalCapacity > 0 ? (totalPassengers / totalCapacity) * 100 : 0,
    };
  }

  async getDiscrepancyAnalytics(query: AnalyticsQueryInput) {
    const where: any = {};
    if (query.vehicleId) where.vehicleId = query.vehicleId;

    if (query.startDate || query.endDate) {
      where.timestamp = {};
      if (query.startDate) where.timestamp.gte = new Date(query.startDate);
      if (query.endDate) where.timestamp.lte = new Date(query.endDate);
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

  async getVehicleAnalytics(vehicleId: string, _query: VehicleAnalyticsQueryInput) {
    const vehicle = await prisma.vehicle.findUnique({
      where: { id: vehicleId },
      include: {
        trips: {
          orderBy: { createdAt: 'desc' },
          take: 20,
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
