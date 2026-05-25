import { defaultRules, type GameSessionState, type ParticipantState, type TeamState } from '@myschool/shared';
import { createSession } from '../engine.js';

export const teamA: TeamState = { id: 'team-a', name: 'Équipe A', color: '#3b82f6', score: 0 };
export const teamB: TeamState = { id: 'team-b', name: 'Équipe B', color: '#ef4444', score: 0 };

export function player(
  id: string,
  teamId: string,
  overrides: Partial<ParticipantState> = {},
): ParticipantState {
  return {
    id,
    displayName: id,
    teamId,
    role: 'player',
    buzzerState: 'idle',
    penalizedUntil: null,
    ...overrides,
  };
}

export function lobbySession(sessionId = 'sess-1'): GameSessionState {
  return createSession({
    sessionId,
    rules: defaultRules('speed_buzz'),
  });
}
