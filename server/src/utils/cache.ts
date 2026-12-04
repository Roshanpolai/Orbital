import { redis } from '../config/redis';

const DEFAULT_TTL_SECONDS = 60;

function isRedisReady(): boolean {
  return redis.status === 'ready';
}

export async function getCachedJson<T>(key: string): Promise<T | null> {
  if (!isRedisReady()) return null;
  try {
    const raw = await redis.get(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch (err) {
    console.warn('Redis get error:', err instanceof Error ? err.message : err);
    return null;
  }
}

export async function setCachedJson(
  key: string,
  value: unknown,
  projectId?: string,
  ttlSeconds = DEFAULT_TTL_SECONDS
): Promise<void> {
  if (!isRedisReady()) return;
  try {
    await redis.setex(key, ttlSeconds, JSON.stringify(value));
    if (projectId) {
      const indexKey = `cache_keys:project:${projectId}`;
      await redis.sadd(indexKey, key);
      await redis.expire(indexKey, ttlSeconds + 30);
    }
  } catch (err) {
    console.warn('Redis set error:', err instanceof Error ? err.message : err);
  }
}

export async function invalidateProjectCache(projectId: string): Promise<void> {
  if (!isRedisReady()) return;
  try {
    const indexKey = `cache_keys:project:${projectId}`;
    const keys = await redis.smembers(indexKey);
    const allKeysToDelete = [...keys, `analytics:project:${projectId}`, indexKey];
    if (allKeysToDelete.length > 0) {
      await redis.del(...allKeysToDelete);
    }
  } catch (err) {
    console.warn('Redis invalidation error:', err instanceof Error ? err.message : err);
  }
}
