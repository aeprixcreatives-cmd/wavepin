import Redis, { RedisOptions } from 'ioredis';
import { env } from './env';
import { logger } from '@/utils/logger';

export const redisConfig: RedisOptions = {
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
  password: env.REDIS_PASSWORD || undefined,
  db: env.REDIS_DB,
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
  retryStrategy(times) {
    const delay = Math.min(times * 100, 3000);
    return delay;
  },
};

export const isRedisEnabled = (): boolean => env.REDIS_ENABLED;

let redisInstance: Redis | null = null;

if (env.REDIS_ENABLED) {
  redisInstance = new Redis(redisConfig);

  redisInstance.on('connect', () => {
    logger.info(`🔴 Redis connected to ${env.REDIS_HOST}:${env.REDIS_PORT}`);
  });

  redisInstance.on('error', (err) => {
    logger.error('❌ Redis connection error:', err);
  });
} else {
  logger.info('ℹ️ Redis disabled (REDIS_ENABLED=false) — using zero-Redis in-process fallback');
}

export const redis: Redis | null = redisInstance;

export const createRedisClient = (): Redis | null => {
  if (!env.REDIS_ENABLED) return null;
  return new Redis(redisConfig);
};

export const closeRedis = async (): Promise<void> => {
  if (redisInstance) {
    await redisInstance.quit();
    redisInstance = null;
    logger.info('🔌 Redis connection closed');
  }
};
