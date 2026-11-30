import Bull, { Job } from 'bull';
import { redisConfig } from '@/config/redis';
import { logger } from '@/utils/logger';
import { prisma } from '@/config/database';
import { getSocketServer } from '@/socket';

export interface TripSummaryJobData {
  tripId: string;
}

export const tripSummaryQueue = new Bull<TripSummaryJobData>('trip-summary-aggregation', {
  redis: redisConfig,
});

tripSummaryQueue.process(async (job: Job<TripSummaryJobData>) => {
  const { tripId } = job.data;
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

    // Tally manual boarded (excluding fare-payment rows) and alighted passengers, plus initial count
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

    // Sum fare collection revenue
    const totalRevenue = trip.passengerEvents
      .filter((e) => e.fareAmount !== null)
      .reduce((sum, e) => sum + Number(e.fareAmount || 0), 0);

    // Update trip record
    const updatedTrip = await prisma.trip.update({
      where: { id: tripId },
      data: {
        totalBoarded,
        totalAlighted,
        revenueEstimated: totalRevenue,
      },
    });

    // Notify listeners via WebSocket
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
      io.emit('trip:ended', payload);
    }

    logger.info(`🎉 Trip ${tripId} summary complete: Boarded=${totalBoarded}, Revenue=PHP ${totalRevenue}`);
    return { tripId, totalBoarded, totalAlighted, totalRevenue };
  } catch (error) {
    logger.error(`❌ Failed to compute trip summary for ${tripId}:`, error);
    throw error;
  }
});

tripSummaryQueue.on('failed', (job, err) => {
  logger.error(`TripSummary Job ${job.id} failed:`, err);
});
