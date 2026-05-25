import type { TeamState } from './types.js';

export const DEFAULT_TEAMS: TeamState[] = [
  { id: 'team-1', name: 'Équipe 1', color: '#3b82f6', score: 0 },
  { id: 'team-2', name: 'Équipe 2', color: '#ef4444', score: 0 },
];

/** Caractères sans ambiguïté (pas 0/O, 1/I, etc.) */
export const ROOM_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
