import { redis } from '@/config/redis';

interface MemoryEntry {
  value: string;
  expiresAt: number;
}

const memoryStore = new Map<string, MemoryEntry>();

const pruneExpired = (): void => {
  const now = Date.now();
  for (const [key, entry] of memoryStore.entries()) {
    if (entry.expiresAt <= now) {
      memoryStore.delete(key);
    }
  }
};

const setWithTtl = async (key: string, value: string, ttlSeconds: number): Promise<void> => {
  const safeTtl = Math.max(1, Math.floor(ttlSeconds));
  if (redis) {
    await redis.set(key, value, 'EX', safeTtl);
    return;
  }
  pruneExpired();
  memoryStore.set(key, { value, expiresAt: Date.now() + safeTtl * 1000 });
};

const getVal = async (key: string): Promise<string | null> => {
  if (redis) {
    return await redis.get(key);
  }
  const entry = memoryStore.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    memoryStore.delete(key);
    return null;
  }
  return entry.value;
};

const delKey = async (key: string): Promise<void> => {
  if (redis) {
    await redis.del(key);
    return;
  }
  memoryStore.delete(key);
};

const REFRESH_PREFIX = 'auth:refresh:';
const REVOKED_ACCESS_PREFIX = 'auth:revoked:';

/**
 * Persist an active refresh token JTI for rotation & revocation checks.
 */
export const storeRefreshToken = async (
  jti: string,
  userId: string,
  ttlSeconds = 7 * 24 * 60 * 60,
): Promise<void> => {
  await setWithTtl(`${REFRESH_PREFIX}${jti}`, userId, ttlSeconds);
};

export const isRefreshTokenActive = async (jti: string): Promise<boolean> => {
  const val = await getVal(`${REFRESH_PREFIX}${jti}`);
  return val !== null;
};

export const revokeRefreshToken = async (jti: string): Promise<void> => {
  await delKey(`${REFRESH_PREFIX}${jti}`);
};

export const revokeAccessToken = async (jti: string, ttlSeconds = 15 * 60): Promise<void> => {
  await setWithTtl(`${REVOKED_ACCESS_PREFIX}${jti}`, '1', ttlSeconds);
};

export const isAccessTokenRevoked = async (jti: string): Promise<boolean> => {
  const val = await getVal(`${REVOKED_ACCESS_PREFIX}${jti}`);
  return val !== null;
};

export const clearInMemoryTokenStore = (): void => {
  memoryStore.clear();
};
