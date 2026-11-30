import Bull, { Job } from 'bull';
import { redisConfig } from '@/config/redis';
import { logger } from '@/utils/logger';
import { prisma } from '@/config/database';
import { reconcilePassengerCounts } from '@/utils/reconciliation';
import { getSocketServer } from '@/socket';

export interface ReconciliationJobData {
  tripId: string;
  vehicleId: string;
  triggeredAt: string;
}

export const reconciliationQueue = new Bull<ReconciliationJobData>('passenger-reconciliation', {
  redis: redisConfig,
});

reconciliationQueue.process(async (job: Job<ReconciliationJobData>) => {
  const { tripId, vehicleId } = job.data;
  logger.info(`🔄 Running reconciliation job for Trip: ${tripId}, Vehicle: ${vehicleId}`);

  try {
    // 1. Fetch trip events (manual and CV)
    const events = await prisma.passengerEvent.findMany({
      where: { tripId },
      orderBy: { timestamp: 'asc' },
    });

    const manualEvents = events.filter((e) => e.source === 'MANUAL');
    const cvEvents = events.filter((e) => e.source === 'COMPUTER_VISION');

    // 2. Perform reconciliation comparison
    const result = reconcilePassengerCounts(
      manualEvents.map((e) => ({
        timestamp: e.timestamp,
        count: e.count,
        direction: e.direction,
      })),
      cvEvents.map((e) => ({
        timestamp: e.timestamp,
        count: e.count,
        direction: e.direction,
      })),
    );

    // 3. Create discrepancy alert if mismatch exceeds threshold
    if (result.discrepancyDetected) {
      const alert = await prisma.discrepancyAlert.create({
        data: {
          tripId,
          vehicleId,
          manualCount: result.manualBoarding + result.manualAlighting,
          cvCount: result.cvBoarding + result.cvAlighting,
          diffCount: result.totalDiff,
          severity: result.severity,
          status: 'OPEN',
          notes: result.reason,
        },
      });

      // 4. Emit real-time WebSocket alert
      const io = getSocketServer();
      if (io) {
        io.to(`trip:${tripId}`).to('monitoring:alerts').emit('discrepancy:alert', {
          alertId: alert.id,
          tripId,
          vehicleId,
          severity: alert.severity,
          manualCount: alert.manualCount,
          cvCount: alert.cvCount,
          diffCount: alert.diffCount,
          timestamp: alert.createdAt.toISOString(),
        });
      }

      logger.warn(
        `⚠️ Discrepancy Alert created for trip ${tripId}: Manual=${result.manualBoarding + result.manualAlighting}, CV=${result.cvBoarding + result.cvAlighting}`,
      );
    } else {
      logger.info(`✅ Passenger counts reconciled successfully for trip ${tripId}`);
    }

    return { success: true, result };
  } catch (error) {
    logger.error(`❌ Reconciliation job failed for trip ${tripId}:`, error);
    throw error;
  }
});

reconciliationQueue.on('failed', (job, err) => {
  logger.error(`Reconciliation Job ${job.id} failed:`, err);
});
