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

export const redis = new Redis(redisConfig);

redis.on('connect', () => {
  logger.info(`🔴 Redis connected to ${env.REDIS_HOST}:${env.REDIS_PORT}`);
});

redis.on('error', (err) => {
  logger.error('❌ Redis connection error:', err);
});

export const createRedisClient = (): Redis => {
  return new Redis(redisConfig);
};
