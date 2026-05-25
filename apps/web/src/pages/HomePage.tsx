export function HomePage() {
  return (
    <main className="page">
      <h1>MySchool Buzzer</h1>
      <p className="muted">Phase 2 — temps réel via WebSocket</p>
      <nav className="nav-cards">
        <a className="card" href="#/host">
          <strong>Animateur</strong>
          <span>Créer une partie et piloter le jeu</span>
        </a>
        <a className="card" href="#/play">
          <strong>Candidat</strong>
          <span>Rejoindre une salle et buzzer</span>
        </a>
        <a className="card" href="#/projection">
          <strong>Projection</strong>
          <span>Affichage grand écran (lien depuis l&apos;animateur)</span>
        </a>
      </nav>
    </main>
  );
}
