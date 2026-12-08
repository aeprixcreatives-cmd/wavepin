import { logger } from '@/utils/logger';
import { prisma } from '@/config/database';
import { createManagedQueue } from '@/utils/queueAdapter';

export interface CleanupSnapshotsJobData {
  retentionDays?: number;
}

export const runCleanupSnapshots = async (data: CleanupSnapshotsJobData) => {
  const retentionDays = data.retentionDays || 30;
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - retentionDays);

  logger.info(`🧹 Starting cleanup for CV snapshots older than ${retentionDays} days (before ${cutoffDate.toISOString()})`);

  try {
    const oldEvents = await prisma.passengerEvent.findMany({
      where: {
        snapshotUrl: { not: null },
        timestamp: { lt: cutoffDate },
      },
      select: { id: true, snapshotUrl: true },
    });

    logger.info(`Found ${oldEvents.length} snapshot records eligible for cleanup`);

    const updated = await prisma.passengerEvent.updateMany({
      where: {
        id: { in: oldEvents.map((e) => e.id) },
      },
      data: {
        snapshotUrl: null,
      },
    });

    logger.info(`✅ Cleared ${updated.count} snapshot URLs from database`);
    return { cleanedCount: updated.count };
  } catch (error) {
    logger.error('❌ Failed snapshot cleanup job:', error);
    throw error;
  }
};

export const cleanupSnapshotsQueue = createManagedQueue<CleanupSnapshotsJobData>(
  'cleanup-old-snapshots',
  runCleanupSnapshots,
);
