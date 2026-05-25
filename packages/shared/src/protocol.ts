import type { GameMode, GameSessionState } from './types.js';

export interface SessionSnapshot {
  roomCode: string;
  state: GameSessionState;
}

export interface CreateSessionBody {
  mode?: GameMode;
  title?: string;
}

export interface CreateSessionResponse {
  sessionId: string;
  roomCode: string;
  hostToken: string;
  snapshot: SessionSnapshot;
}

export interface JoinSessionBody {
  displayName: string;
  teamId?: string;
}

export interface JoinSessionResponse {
  sessionId: string;
  roomCode: string;
  participantId: string;
  participantToken: string;
  snapshot: SessionSnapshot;
}

export interface SocketAuthPayload {
  sessionId: string;
  token: string;
  role: 'host' | 'player' | 'display';
}

/** Client → serveur (Socket.io) */
export type ClientSocketEvent =
  | { type: 'round.start' }
  | { type: 'round.lock' }
  | { type: 'round.next' }
  | { type: 'answer.validate'; correct: boolean }
  | { type: 'buzz.press' }
  | { type: 'session.finish' };

/** Serveur → client (Socket.io) */
export type ServerSocketEvent =
  | { type: 'session.snapshot'; payload: SessionSnapshot }
  | { type: 'error'; message: string }
  | {
      type: 'buzz.result';
      accepted: boolean;
      rejectReason: string | null;
    };
