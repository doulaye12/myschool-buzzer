import { useMemo, useState } from 'react';
import type { SessionSnapshot } from '@myschool/shared';
import { createSession } from '../api/client';
import { useGameSocket } from '../hooks/useGameSocket';

const HOST_STORAGE_KEY = 'myschool_host_session';

interface HostCredentials {
  sessionId: string;
  roomCode: string;
  hostToken: string;
}

function loadHost(): HostCredentials | null {
  try {
    const raw = sessionStorage.getItem(HOST_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as HostCredentials) : null;
  } catch {
    return null;
  }
}

function saveHost(creds: HostCredentials) {
  sessionStorage.setItem(HOST_STORAGE_KEY, JSON.stringify(creds));
}

export function HostPage() {
  const [creds, setCreds] = useState<HostCredentials | null>(loadHost);
  const [initialSnapshot, setInitialSnapshot] = useState<SessionSnapshot | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const auth = creds
    ? { sessionId: creds.sessionId, token: creds.hostToken, role: 'host' as const }
    : null;

  const { snapshot, connected, error, emit } = useGameSocket(auth, initialSnapshot ?? undefined);

  const players = useMemo(
    () => (snapshot ? Object.values(snapshot.state.participants) : []),
    [snapshot],
  );

  const teams = useMemo(
    () => (snapshot ? Object.values(snapshot.state.teams) : []),
    [snapshot],
  );

  const round = snapshot?.state.currentRound;

  async function handleCreate() {
    setLoading(true);
    setErr(null);
    try {
      const res = await createSession('reopen_after_wrong');
      const next = {
        sessionId: res.sessionId,
        roomCode: res.roomCode,
        hostToken: res.hostToken,
      };
      saveHost(next);
      setCreds(next);
      setInitialSnapshot(res.snapshot);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Erreur');
    } finally {
      setLoading(false);
    }
  }

  const projectionLink =
    creds &&
    `${window.location.origin}${window.location.pathname}#/projection?sessionId=${creds.sessionId}&token=${creds.hostToken}`;

  if (!creds) {
    return (
      <main className="page">
        <a className="back" href="#/">
          ← Accueil
        </a>
        <h1>Espace animateur</h1>
        <p className="muted">Créez une nouvelle salle de jeu.</p>
        {err && <p className="error">{err}</p>}
        <button type="button" className="btn primary" disabled={loading} onClick={handleCreate}>
          {loading ? 'Création…' : 'Créer une partie'}
        </button>
      </main>
    );
  }

  return (
    <main className="page wide">
      <a className="back" href="#/">
        ← Accueil
      </a>
      <header className="host-header">
        <div>
          <p className="muted">Code salle</p>
          <p className="room-code">{creds.roomCode}</p>
        </div>
        <span className={`pill ${connected ? 'ok' : ''}`}>{connected ? 'En ligne' : 'Hors ligne'}</span>
      </header>

      {(error || err) && <p className="error">{error ?? err}</p>}

      {projectionLink && (
        <p className="muted small">
          Projection :{' '}
          <a href={projectionLink.replace(window.location.origin, '')}>{projectionLink}</a>
        </p>
      )}

      <section className="panel">
        <h2>Manche</h2>
        <p>
          Phase : <strong>{round?.phase ?? '—'}</strong>
          {round ? ` (n°${round.index})` : ''}
        </p>
        <div className="btn-row">
          <button type="button" className="btn" onClick={() => emit({ type: 'round.start' })}>
            Ouvrir les buzzers
          </button>
          <button
            type="button"
            className="btn success"
            onClick={() => emit({ type: 'answer.validate', correct: true })}
          >
            Bonne réponse
          </button>
          <button
            type="button"
            className="btn danger"
            onClick={() => emit({ type: 'answer.validate', correct: false })}
          >
            Mauvaise réponse
          </button>
          <button type="button" className="btn" onClick={() => emit({ type: 'round.next' })}>
            Manche suivante
          </button>
          <button type="button" className="btn ghost" onClick={() => emit({ type: 'round.lock' })}>
            Verrouiller
          </button>
        </div>
      </section>

      <section className="panel">
        <h2>Joueurs connectés ({players.length})</h2>
        {players.length === 0 ? (
          <p className="muted">En attente de candidats…</p>
        ) : (
          <ul className="list">
            {players.map((p) => (
              <li key={p.id}>
                <span>{p.displayName}</span>
                <span className="muted">
                  {p.teamId ? teams.find((t) => t.id === p.teamId)?.name : 'Sans équipe'} — {p.buzzerState}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="panel">
        <h2>Scores</h2>
        <ul className="score-list">
          {teams.map((t) => (
            <li key={t.id} style={{ borderColor: t.color }}>
              <span>{t.name}</span>
              <strong>{t.score}</strong>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
