import type { GameRules, ParticipantState, TeamState } from './types.js';

export type GameEngineEvent =
  | { type: 'SESSION_START' }
  | { type: 'ROUND_START'; now: number }
  | {
      type: 'BUZZ_PRESS';
      participantId: string;
      attemptId: string;
      serverReceivedAt: number;
    }
  | { type: 'HOST_VALIDATE_ANSWER'; correct: boolean; now: number }
  | { type: 'ROUND_LOCK' }
  | { type: 'ROUND_NEXT'; now: number }
  | { type: 'SESSION_FINISH' }
  | {
      type: 'SETUP_PARTICIPANTS';
      teams: TeamState[];
      participants: ParticipantState[];
    }
  | { type: 'PARTICIPANT_JOIN'; participant: ParticipantState };

export interface CreateSessionInput {
  sessionId: string;
  rules: GameRules;
}
