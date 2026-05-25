import type { GameSessionState } from '@myschool/shared';

export interface SessionRecord {
  sessionId: string;
  roomCode: string;
  hostToken: string;
  /** participantId → token de connexion WS */
  participantTokens: Record<string, string>;
  state: GameSessionState;
  updatedAt: number;
}
