export type GameMode =
  | 'speed_buzz'
  | 'reopen_after_wrong'
  | 'one_buzz_per_team'
  | 'captain_only'
  | 'risk_buzz'
  | 'steal';

export type SessionStatus = 'draft' | 'lobby' | 'running' | 'paused' | 'finished';

export type RoundPhase = 'idle' | 'open' | 'buzzed' | 'answering' | 'scored' | 'closed';

export type BuzzerState = 'idle' | 'eligible' | 'buzzed' | 'locked' | 'penalized';

export type BuzzAttemptStatus = 'accepted' | 'rejected' | 'void';

export type BuzzRejectReason =
  | 'round_not_open'
  | 'locked'
  | 'penalty'
  | 'team_already_buzzed'
  | 'not_captain'
  | 'not_eligible';

export type ScoreReason =
  | 'correct'
  | 'wrong'
  | 'bonus'
  | 'penalty'
  | 'manual'
  | 'steal';

export interface GameRules {
  mode: GameMode;
  buzzWindowSeconds: number;
  allowRebuzzAfterWrong: boolean;
  wrongAnswerPenaltySeconds: number;
  maxBuzzesPerTeamPerRound: number;
  negativePointsOnWrong: boolean;
  pointsCorrect: number;
  pointsWrong: number;
  stealPointsOnCorrect: boolean;
}

export interface TeamState {
  id: string;
  name: string;
  color: string;
  score: number;
}

export interface ParticipantState {
  id: string;
  displayName: string;
  teamId: string | null;
  role: 'player' | 'captain';
  buzzerState: BuzzerState;
  penalizedUntil: number | null;
}

export interface BuzzAttempt {
  id: string;
  participantId: string;
  teamId: string | null;
  serverReceivedAt: number;
  rank: number | null;
  status: BuzzAttemptStatus;
  rejectReason: BuzzRejectReason | null;
}

export interface RoundState {
  id: string;
  index: number;
  phase: RoundPhase;
  buzzAttempts: BuzzAttempt[];
  winnerParticipantId: string | null;
  openedAt: number | null;
  buzzDeadlineAt: number | null;
}

export interface ScoreLedgerEntry {
  id: string;
  roundId: string | null;
  targetType: 'team' | 'participant';
  targetId: string;
  delta: number;
  reason: ScoreReason;
  createdAt: number;
}

export interface GameSessionState {
  sessionId: string;
  status: SessionStatus;
  rules: GameRules;
  teams: Record<string, TeamState>;
  participants: Record<string, ParticipantState>;
  currentRound: RoundState | null;
  scoreLedger: ScoreLedgerEntry[];
  roundsCompleted: number;
}
