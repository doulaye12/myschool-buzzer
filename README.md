# MySchool Buzzer

Monorepo **Node.js + React** pour la refonte de la plateforme buzzer MySchool.

## Structure

```
myschool_buzzer/
├── apps/
│   ├── web/                 # React + Vite (Host, Play, Projection — phase 2+)
│   └── server/              # API Fastify + WebSocket (phase 2+)
├── packages/
│   ├── shared/              # Types TypeScript + schémas Zod
│   └── game-engine/         # Moteur de jeu pur (phase 1 ✅)
├── docker-compose.yml       # PostgreSQL + Redis
└── pnpm-workspace.yaml
```

## Prérequis

- Node.js **20+**
- [pnpm](https://pnpm.io) **9+**
- Docker (optionnel, pour Postgres / Redis)

## Installation

```bash
pnpm install
```

## Commandes

| Commande | Description |
|----------|-------------|
| `pnpm test` | Tests du moteur de jeu (`@myschool/game-engine`) |
| `pnpm build` | Compile tous les packages |
| `pnpm dev:server` | API de démo sur http://localhost:3000 |
| `pnpm dev:web` | Interface squelette sur http://localhost:5173 |
| `pnpm dev` | Lance web + server en parallèle |

## Phase 1 ✅

- Moteur autoritaire : arbitrage buzz, modes de jeu, réouverture après mauvaise réponse
- Tests Vitest dans `packages/game-engine`

## Phase 2 ✅

- **REST** : `POST /sessions`, `GET /sessions/:code`, `POST /sessions/:code/join`
- **WebSocket** (Socket.io) : `session.snapshot`, `buzz.press`, contrôles animateur
- **Stockage** : mémoire (défaut), Redis optionnel (`REDIS_URL`), PostgreSQL optionnel (`DATABASE_URL`)
- **UI** : pages Host, Play, Projection (`#/host`, `#/play`, `#/projection`)

### Parcours de test

1. `pnpm dev` (web + server)
2. Ouvrir http://localhost:5173 → **Animateur** → Créer une partie → noter le code
3. Autre onglet → **Candidat** → code + pseudo → BUZZ
4. Animateur → « Ouvrir les buzzers » puis valider bonne / mauvaise réponse
5. Lien **Projection** affiché côté animateur

## Infrastructure locale

```bash
docker compose up -d
cp .env.example .env
```

Variables : voir `.env.example`.

## Ancien projet

Le code historique reste dans `../MySchool_Online_Buzzer` (Supabase + WebRTC). Ce dépôt est la refonte propre.
