import { applyEngineEvent, createSession } from '@myschool/game-engine';
import type {
  CreateSessionResponse,
  GameEngineEvent,
  GameMode,
  JoinSessionResponse,
  ParticipantState,
  SessionSnapshot,
} from '@myschool/shared';
import { DEFAULT_TEAMS, defaultRules } from '@myschool/shared';
import { generateRoomCode } from './room-code.js';
import type { SessionRecord } from './session-types.js';
import type { SessionStore } from './session-store.js';
import { persistSession } from './db.js';

function token(): string {
  return crypto.randomUUID();
}

function snapshot(record: SessionRecord): SessionSnapshot {
  return { roomCode: record.roomCode, state: record.state };
}

export class SessionService {
  constructor(private store: SessionStore) {}

  private async save(record: SessionRecord): Promise<SessionRecord> {
    record.updatedAt = Date.now();
    await this.store.set(record);
    void persistSession({
      sessionId: record.sessionId,
      roomCode: record.roomCode,
      status: record.state.status,
      rules: record.state.rules,
      state: record.state,
    });
    return record;
  }

  private async apply(
    record: SessionRecord,
    event: GameEngineEvent,
  ): Promise<SessionRecord> {
    record.state = applyEngineEvent(record.state, event);
    return this.save(record);
  }

  async createSession(mode: GameMode = 'speed_buzz'): Promise<CreateSessionResponse> {
    const sessionId = crypto.randomUUID();
    let roomCode = generateRoomCode();
    while (await this.store.getByRoomCode(roomCode)) {
      roomCode = generateRoomCode();
    }

    let state = createSession({ sessionId, rules: defaultRules(mode) });
    state = applyEngineEvent(state, {
      type: 'SETUP_PARTICIPANTS',
      teams: DEFAULT_TEAMS,
      participants: [],
    });

    const record: SessionRecord = {
      sessionId,
      roomCode,
      hostToken: token(),
      participantTokens: {},
      state,
      updatedAt: Date.now(),
    };

    await this.save(record);

    return {
      sessionId,
      roomCode,
      hostToken: record.hostToken,
      snapshot: snapshot(record),
    };
  }

  async getSession(sessionId: string): Promise<SessionRecord | null> {
    return this.store.get(sessionId);
  }

  async getByRoomCode(roomCode: string): Promise<SessionRecord | null> {
    return this.store.getByRoomCode(roomCode);
  }

  async joinSession(
    roomCode: string,
    displayName: string,
    teamId?: string,
  ): Promise<JoinSessionResponse | null> {
    const record = await this.store.getByRoomCode(roomCode);
    if (!record || record.state.status === 'finished') {
      return null;
    }

    const participantId = crypto.randomUUID();
    const participantToken = token();
    const resolvedTeam =
      teamId && record.state.teams[teamId] ? teamId : Object.keys(record.state.teams)[0] ?? null;

    const participant: ParticipantState = {
      id: participantId,
      displayName: displayName.trim(),
      teamId: resolvedTeam,
      role: 'player',
      buzzerState: 'idle',
      penalizedUntil: null,
    };

    record.participantTokens[participantId] = participantToken;
    await this.apply(record, { type: 'PARTICIPANT_JOIN', participant });

    const updated = (await this.store.get(record.sessionId))!;

    return {
      sessionId: updated.sessionId,
      roomCode: updated.roomCode,
      participantId,
      participantToken,
      snapshot: snapshot(updated),
    };
  }

  verifyToken(
    record: SessionRecord,
    role: 'host' | 'player' | 'display',
    tokenValue: string,
    participantId?: string,
  ): boolean {
    if (role === 'host') return record.hostToken === tokenValue;
    if (role === 'display') return record.hostToken === tokenValue;
    if (role === 'player' && participantId) {
      return record.participantTokens[participantId] === tokenValue;
    }
    return false;
  }

  async dispatchHost(
    sessionId: string,
    event: GameEngineEvent,
  ): Promise<SessionRecord | null> {
    const record = await this.store.get(sessionId);
    if (!record) return null;
    return this.apply(record, event);
  }

  async buzz(sessionId: string, participantId: string): Promise<{
    record: SessionRecord;
    accepted: boolean;
    rejectReason: string | null;
  } | null> {
    const record = await this.store.get(sessionId);
    if (!record) return null;

    const before = record.state.currentRound?.buzzAttempts.length ?? 0;
    const updated = await this.apply(record, {
      type: 'BUZZ_PRESS',
      participantId,
      attemptId: crypto.randomUUID(),
      serverReceivedAt: Date.now(),
    });

    const last = updated.state.currentRound?.buzzAttempts.at(-1);
    const accepted = (updated.state.currentRound?.buzzAttempts.length ?? 0) > before && last?.status === 'accepted';

    return {
      record: updated,
      accepted,
      rejectReason: last?.rejectReason ?? null,
    };
  }

  snapshot(record: SessionRecord): SessionSnapshot {
    return snapshot(record);
  }
}
