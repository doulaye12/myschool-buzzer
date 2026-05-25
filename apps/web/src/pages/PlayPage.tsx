import { useEffect, useState } from 'react';
import type { SessionSnapshot, TeamState } from '@myschool/shared';
import { fetchSession, joinSession } from '../api/client';
import { useGameSocket } from '../hooks/useGameSocket';

export function PlayPage() {
  const [roomCode, setRoomCode] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [teamId, setTeamId] = useState('');
  const [joinData, setJoinData] = useState<{
    sessionId: string;
    participantId: string;
    participantToken: string;
  } | null>(null);
  const [initialSnapshot, setInitialSnapshot] = useState<SessionSnapshot | null>(null);
  const [previewTeams, setPreviewTeams] = useState<TeamState[]>([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (roomCode.length !== 6) {
      setPreviewTeams([]);
      return;
    }
    fetchSession(roomCode)
      .then((r) => setPreviewTeams(Object.values(r.snapshot.state.teams)))
      .catch(() => setPreviewTeams([]));
  }, [roomCode]);

  const auth = joinData
    ? {
        sessionId: joinData.sessionId,
        token: joinData.participantToken,
        role: 'player' as const,
        participantId: joinData.participantId,
      }
    : null;

  const { snapshot, connected, error, lastBuzz, emit } = useGameSocket(
    auth,
    initialSnapshot ?? undefined,
  );

  const me = joinData ? snapshot?.state.participants[joinData.participantId] : null;
  const roundOpen = snapshot?.state.currentRound?.phase === 'open';
  const canBuzz = me?.buzzerState === 'eligible' && roundOpen;

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErr(null);
    try {
      const res = await joinSession(roomCode, displayName, teamId || undefined);
      setJoinData({
        sessionId: res.sessionId,
        participantId: res.participantId,
        participantToken: res.participantToken,
      });
      setInitialSnapshot(res.snapshot);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Erreur');
    } finally {
      setLoading(false);
    }
  }

  if (!joinData) {
    return (
      <main className="page">
        <a className="back" href="#/">
          ← Accueil
        </a>
        <h1>Rejoindre la partie</h1>
        <form className="form" onSubmit={handleJoin}>
          <label>
            Code salle
            <input
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              maxLength={6}
              required
            />
          </label>
          <label>
            Pseudo
            <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} required />
          </label>
          {previewTeams.length > 0 && (
            <label>
              Équipe
              <select value={teamId} onChange={(e) => setTeamId(e.target.value)}>
                <option value="">— Par défaut —</option>
                {previewTeams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          {err && <p className="error">{err}</p>}
          <button type="submit" className="btn primary" disabled={loading}>
            {loading ? 'Connexion…' : 'Entrer'}
          </button>
        </form>
      </main>
    );
  }

  return (
    <main className="page play">
      <p className={`pill ${connected ? 'ok' : ''}`}>{connected ? 'Connecté' : 'Déconnecté'}</p>
      <h1>{me?.displayName ?? displayName}</h1>
      <p className="muted">État : {me?.buzzerState ?? '—'}</p>
      {(error || err) && <p className="error">{error ?? err}</p>}
      {lastBuzz && !lastBuzz.accepted && (
        <p className="error">Buzz refusé : {lastBuzz.rejectReason ?? 'inconnu'}</p>
      )}

      <button
        type="button"
        className={`buzz-btn ${canBuzz ? 'ready' : 'disabled'}`}
        disabled={!canBuzz}
        onClick={() => emit({ type: 'buzz.press' })}
      >
        BUZZ
      </button>

      <p className="muted small">
        Manche : {snapshot?.state.currentRound?.phase ?? 'en attente'}
      </p>
    </main>
  );
}
