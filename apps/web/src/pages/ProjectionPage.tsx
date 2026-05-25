import { useMemo } from 'react';
import { useGameSocket } from '../hooks/useGameSocket';

function parseQuery(): { sessionId: string; token: string } | null {
  const q = new URLSearchParams(window.location.hash.split('?')[1] ?? '');
  const sessionId = q.get('sessionId');
  const token = q.get('token');
  return sessionId && token ? { sessionId, token } : null;
}

export function ProjectionPage() {
  const query = useMemo(parseQuery, []);
  const auth = query
    ? { sessionId: query.sessionId, token: query.token, role: 'display' as const }
    : null;

  const { snapshot, connected, error } = useGameSocket(auth);

  const teams = snapshot ? Object.values(snapshot.state.teams) : [];

  if (!query) {
    return (
      <main className="page projection">
        <h1>Projection</h1>
        <p className="muted">
          Ouvrez cette page depuis le lien fourni par l&apos;animateur (bouton projection).
        </p>
        <a className="back" href="#/">
          ← Accueil
        </a>
      </main>
    );
  }

  return (
    <main className="page projection">
      <header className="proj-header">
        <span className="room-code">{snapshot?.roomCode ?? '…'}</span>
        <span className={`pill ${connected ? 'ok' : ''}`}>{connected ? 'Live' : '…'}</span>
      </header>
      {error && <p className="error">{error}</p>}
      <div className="proj-scores">
        {teams.map((t) => (
          <div key={t.id} className="proj-team" style={{ borderColor: t.color }}>
            <span>{t.name}</span>
            <strong>{t.score}</strong>
          </div>
        ))}
      </div>
      <p className="muted">
        Manche {snapshot?.state.currentRound?.index ?? '—'} — {snapshot?.state.currentRound?.phase ?? 'lobby'}
      </p>
    </main>
  );
}
