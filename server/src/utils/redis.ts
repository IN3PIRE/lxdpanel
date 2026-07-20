import { Redis } from 'ioredis';
import { config } from '../config.js';
import logger from './logger.js';

let client: Redis | null = null;

export function getRedisClient(): Redis {
  if (!client) {
    client = new Redis(config.redisUrl, {
      maxRetriesPerRequest: 3,
      retryStrategy(times) {
        if (times > 3) {
          logger.error('Redis connection failed after 3 retries');
          return null;
        }
        return Math.min(times * 200, 2000);
      },
      lazyConnect: true,
    });

    client.on('error', (err) => {
      logger.error('Redis error', err);
    });

    client.on('connect', () => {
      logger.info('Redis connected');
    });
  }
  return client;
}

export async function connectRedis(): Promise<void> {
  try {
    await getRedisClient().connect();
  } catch (err) {
    logger.warn('Redis connection failed, continuing without cache', err);
  }
}

export async function disconnectRedis(): Promise<void> {
  if (client) {
    await client.quit();
    client = null;
    logger.info('Redis disconnected');
  }
}

export async function redisGet(key: string): Promise<string | null> {
  try {
    return await getRedisClient().get(key);
  } catch {
    return null;
  }
}

export async function redisSet(key: string, value: string, ttl?: number): Promise<void> {
  try {
    if (ttl) {
      await getRedisClient().setex(key, ttl, value);
    } else {
      await getRedisClient().set(key, value);
    }
  } catch {
    // Silently fail — cache is non-critical
  }
}

export async function redisDel(key: string): Promise<void> {
  try {
    await getRedisClient().del(key);
  } catch {
    // Silently fail
  }
}

export async function redisExpire(key: string, ttl: number): Promise<void> {
  try {
    await getRedisClient().expire(key, ttl);
  } catch {
    // Silently fail
  }
}
