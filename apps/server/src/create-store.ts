import Redis from 'ioredis';
import { config } from './config.js';
import { MemorySessionStore } from './session-store.js';
import { RedisSessionStore } from './redis-store.js';
import type { SessionStore } from './session-store.js';

export async function createSessionStore(): Promise<SessionStore> {
  if (!config.redisUrl) {
    return new MemorySessionStore();
  }

  try {
    const redis = new Redis(config.redisUrl);
    await redis.ping();
    return new RedisSessionStore(redis, config.sessionTtlSeconds);
  } catch {
    console.warn('[server] Redis indisponible — stockage en mémoire');
    return new MemorySessionStore();
  }
}
