import type { Redis } from 'ioredis';
import type { SessionRecord } from './session-types.js';
import type { SessionStore } from './session-store.js';

const SESSION_PREFIX = 'session:';
const ROOM_PREFIX = 'room:';

export class RedisSessionStore implements SessionStore {
  constructor(
    private redis: Redis,
    private ttlSeconds: number,
  ) {}

  private sessionKey(id: string) {
    return `${SESSION_PREFIX}${id}`;
  }

  private roomKey(code: string) {
    return `${ROOM_PREFIX}${code.toUpperCase()}`;
  }

  async get(sessionId: string): Promise<SessionRecord | null> {
    const raw = await this.redis.get(this.sessionKey(sessionId));
    return raw ? (JSON.parse(raw) as SessionRecord) : null;
  }

  async getByRoomCode(roomCode: string): Promise<SessionRecord | null> {
    const id = await this.redis.get(this.roomKey(roomCode));
    return id ? this.get(id) : null;
  }

  async set(record: SessionRecord): Promise<void> {
    const payload = JSON.stringify(record);
    await this.redis.setex(this.sessionKey(record.sessionId), this.ttlSeconds, payload);
    await this.redis.setex(this.roomKey(record.roomCode), this.ttlSeconds, record.sessionId);
  }

  async delete(sessionId: string): Promise<void> {
    const record = await this.get(sessionId);
    if (record) {
      await this.redis.del(this.sessionKey(sessionId), this.roomKey(record.roomCode));
    }
  }
}
