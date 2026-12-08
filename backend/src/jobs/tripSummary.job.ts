import { logger } from '@/utils/logger';
import { prisma } from '@/config/database';
import { getSocketServer } from '@/socket';
import { createManagedQueue } from '@/utils/queueAdapter';

export interface TripSummaryJobData {
  tripId: string;
}

export const runTripSummary = async (data: TripSummaryJobData) => {
  const { tripId } = data;
  logger.info(`📊 Computing trip summary metrics for Trip: ${tripId}`);

  try {
    const trip = await prisma.trip.findUnique({
      where: { id: tripId },
      include: {
        passengerEvents: true,
      },
    });

    if (!trip) {
      logger.warn(`Trip ${tripId} not found for summary computation`);
      return;
    }

    const manualBoarded = trip.passengerEvents
      .filter(
        (e) =>
          e.source === 'MANUAL' &&
          e.direction === 'BOARDING' &&
          e.fareAmount === null,
      )
      .reduce((sum, e) => sum + e.count, 0);

    const totalBoarded = trip.initialPassengerCount + manualBoarded;

    const totalAlighted = trip.passengerEvents
      .filter((e) => e.source === 'MANUAL' && e.direction === 'ALIGHTING')
      .reduce((sum, e) => sum + e.count, 0);

    const totalRevenue = trip.passengerEvents
      .filter((e) => e.fareAmount !== null)
      .reduce((sum, e) => sum + Number(e.fareAmount || 0), 0);

    const updatedTrip = await prisma.trip.update({
      where: { id: tripId },
      data: {
        totalBoarded,
        totalAlighted,
        revenueEstimated: totalRevenue,
      },
    });

    const io = getSocketServer();
    if (io) {
      const payload = {
        tripId: updatedTrip.id,
        vehicleId: updatedTrip.vehicleId,
        endTime: updatedTrip.endTime || new Date(),
        totalBoarded,
        totalAlighted,
        revenue: totalRevenue,
      };
      io.to(`vehicle:${updatedTrip.vehicleId}`)
        .to(`trip:${updatedTrip.id}`)
        .to('monitoring:alerts')
        .emit('trip:ended', payload);
    }

    logger.info(`🎉 Trip ${tripId} summary complete: Boarded=${totalBoarded}, Revenue=PHP ${totalRevenue}`);
    return { tripId, totalBoarded, totalAlighted, totalRevenue };
  } catch (error) {
    logger.error(`❌ Failed to compute trip summary for ${tripId}:`, error);
    throw error;
  }
};

export const tripSummaryQueue = createManagedQueue<TripSummaryJobData>(
  'trip-summary-aggregation',
  runTripSummary,
);
