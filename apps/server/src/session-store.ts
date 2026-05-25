import type { SessionRecord } from './session-types.js';

export interface SessionStore {
  get(sessionId: string): Promise<SessionRecord | null>;
  getByRoomCode(roomCode: string): Promise<SessionRecord | null>;
  set(record: SessionRecord): Promise<void>;
  delete(sessionId: string): Promise<void>;
}

export class MemorySessionStore implements SessionStore {
  private byId = new Map<string, SessionRecord>();
  private byCode = new Map<string, string>();

  async get(sessionId: string): Promise<SessionRecord | null> {
    return this.byId.get(sessionId) ?? null;
  }

  async getByRoomCode(roomCode: string): Promise<SessionRecord | null> {
    const id = this.byCode.get(roomCode.toUpperCase());
    return id ? this.get(id) : null;
  }

  async set(record: SessionRecord): Promise<void> {
    this.byId.set(record.sessionId, record);
    this.byCode.set(record.roomCode.toUpperCase(), record.sessionId);
  }

  async delete(sessionId: string): Promise<void> {
    const record = this.byId.get(sessionId);
    if (record) {
      this.byCode.delete(record.roomCode.toUpperCase());
    }
    this.byId.delete(sessionId);
  }
}
