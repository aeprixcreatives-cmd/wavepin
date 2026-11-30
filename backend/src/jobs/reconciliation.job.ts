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
    // 1. Fetch trip events (exclude fare-payment rows from manual boarding tally)
    const events = await prisma.passengerEvent.findMany({
      where: { tripId },
      orderBy: { timestamp: 'asc' },
    });

    const manualEvents = events.filter((e) => e.source === 'MANUAL' && e.fareAmount === null);
    const cvEvents = events.filter((e) => e.source === 'COMPUTER_VISION');

    // Skip discrepancy flagging until CV module has emitted at least one event for this trip
    if (cvEvents.length === 0) {
      logger.debug(`ℹ️ Skipping discrepancy check for trip ${tripId} (manual-only mode, no CV events yet)`);
      return { success: true, skipped: true };
    }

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

    // 3. Upsert OPEN discrepancy alert if mismatch exceeds threshold
    if (result.discrepancyDetected) {
      const manualCount = result.manualBoarding + result.manualAlighting;
      const cvCount = result.cvBoarding + result.cvAlighting;

      const existingOpenAlert = await prisma.discrepancyAlert.findFirst({
        where: { tripId, status: 'OPEN' },
        orderBy: { createdAt: 'desc' },
      });

      const alert = existingOpenAlert
        ? await prisma.discrepancyAlert.update({
            where: { id: existingOpenAlert.id },
            data: {
              manualCount,
              cvCount,
              diffCount: result.totalDiff,
              severity: result.severity,
              notes: result.reason,
              timestamp: new Date(),
            },
          })
        : await prisma.discrepancyAlert.create({
            data: {
              tripId,
              vehicleId,
              manualCount,
              cvCount,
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
        `⚠️ Discrepancy Alert ${existingOpenAlert ? 'updated' : 'created'} for trip ${tripId}: Manual=${manualCount}, CV=${cvCount}`,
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
