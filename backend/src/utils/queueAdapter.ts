import Bull, { Job, Queue } from 'bull';
import { isRedisEnabled, redisConfig } from '@/config/redis';
import { logger } from '@/utils/logger';

export interface QueueAddOptions {
  jobId?: string;
  delay?: number;
  removeOnComplete?: boolean | number;
  removeOnFail?: boolean | number;
}

export interface ManagedQueue<T> {
  add: (data: T, opts?: QueueAddOptions) => Promise<void>;
  close: () => Promise<void>;
}

const activeQueues: Array<ManagedQueue<any>> = [];

/**
 * Creates a Bull queue when REDIS_ENABLED=true, or a debounced in-process
 * async queue fallback when Redis is disabled (zero-Redis demo mode).
 */
export function createManagedQueue<T>(
  name: string,
  handler: (data: T) => Promise<any>,
): ManagedQueue<T> {
  if (isRedisEnabled()) {
    const bullQueue: Queue<T> = new Bull<T>(name, { redis: redisConfig });

    bullQueue.process(async (job: Job<T>) => {
      return await handler(job.data);
    });

    bullQueue.on('failed', (job, err) => {
      logger.error(`Queue [${name}] Job ${job.id} failed:`, err);
    });

    const managed: ManagedQueue<T> = {
      async add(data: T, opts?: QueueAddOptions) {
        if (opts?.jobId) {
          // Clear completed/failed/delayed duplicate jobs so a new reconciliation is never blocked
          const existing = await bullQueue.getJob(opts.jobId);
          if (existing) {
            const state = await existing.getState();
            if (state === 'completed' || state === 'failed' || state === 'delayed' || state === 'waiting') {
              await existing.remove().catch(() => undefined);
            }
          }
        }
        await bullQueue.add(data, opts);
      },
      async close() {
        await bullQueue.close();
      },
    };

    activeQueues.push(managed);
    return managed;
  }

  // In-process fallback queue (zero Redis required)
  const timers = new Map<string, NodeJS.Timeout>();
  let seq = 0;

  const managed: ManagedQueue<T> = {
    async add(data: T, opts?: QueueAddOptions) {
      const key = opts?.jobId || `job-${++seq}`;
      const existing = timers.get(key);
      if (existing) {
        clearTimeout(existing);
        timers.delete(key);
      }

      const delayMs = opts?.delay ?? 0;
      const timer = setTimeout(() => {
        timers.delete(key);
        handler(data).catch((err) => {
          logger.error(`In-process queue [${name}] job ${key} failed:`, err);
        });
      }, delayMs);
      timer.unref?.();
      timers.set(key, timer);
    },
    async close() {
      for (const timer of timers.values()) {
        clearTimeout(timer);
      }
      timers.clear();
    },
  };

  activeQueues.push(managed);
  return managed;
}

export const closeAllQueues = async (): Promise<void> => {
  await Promise.all(activeQueues.map((q) => q.close().catch(() => undefined)));
};
