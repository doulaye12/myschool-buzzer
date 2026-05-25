import type { CreateSessionResponse, JoinSessionResponse } from '@myschool/shared';
import type { GameMode } from '@myschool/shared';
import { API_BASE } from '../config';

async function parseJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error ?? res.statusText);
  }
  return res.json() as Promise<T>;
}

export async function createSession(mode: GameMode = 'speed_buzz'): Promise<CreateSessionResponse> {
  const res = await fetch(`${API_BASE}/sessions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode }),
  });
  return parseJson(res);
}

export async function joinSession(
  roomCode: string,
  displayName: string,
  teamId?: string,
): Promise<JoinSessionResponse> {
  const res = await fetch(`${API_BASE}/sessions/${roomCode.toUpperCase()}/join`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ displayName, teamId }),
  });
  return parseJson(res);
}

export async function fetchSession(roomCode: string) {
  const res = await fetch(`${API_BASE}/sessions/${roomCode.toUpperCase()}`);
  return parseJson<{ snapshot: { roomCode: string; state: import('@myschool/shared').GameSessionState } }>(res);
}
