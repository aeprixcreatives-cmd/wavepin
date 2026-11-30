import Bull, { Job } from 'bull';
import { redisConfig } from '@/config/redis';
import { logger } from '@/utils/logger';
import { prisma } from '@/config/database';

export interface CleanupSnapshotsJobData {
  retentionDays?: number;
}

export const cleanupSnapshotsQueue = new Bull<CleanupSnapshotsJobData>('cleanup-old-snapshots', {
  redis: redisConfig,
});

cleanupSnapshotsQueue.process(async (job: Job<CleanupSnapshotsJobData>) => {
  const retentionDays = job.data.retentionDays || 30;
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - retentionDays);

  logger.info(`🧹 Starting cleanup for CV snapshots older than ${retentionDays} days (before ${cutoffDate.toISOString()})`);

  try {
    // Locate events with snapshots older than cutoff date
    const oldEvents = await prisma.passengerEvent.findMany({
      where: {
        snapshotUrl: { not: null },
        timestamp: { lt: cutoffDate },
      },
      select: { id: true, snapshotUrl: true },
    });

    logger.info(`Found ${oldEvents.length} snapshot records eligible for cleanup`);

    // In a production setup, delete files from S3/MinIO/local disk here
    // TODO: Connect storage provider to un-link snapshot files

    // Nullify snapshot URLs to reclaim DB storage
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
});
