import Fastify from 'fastify';
import cors from '@fastify/cors';
import { Server } from 'socket.io';
import { config } from './config.js';
import { createSessionStore } from './create-store.js';
import { closeDatabase, initDatabase } from './db.js';
import { sessionRoutes } from './routes/sessions.js';
import { SessionService } from './session-service.js';
import { registerSocketHandlers } from './socket.js';

const app = Fastify({ logger: true });

await app.register(cors, {
  origin: config.corsOrigin,
  methods: ['GET', 'POST', 'OPTIONS'],
});

const dbEnabled = await initDatabase();
if (dbEnabled) {
  app.log.info('PostgreSQL connecté');
} else {
  app.log.warn('DATABASE_URL absent — persistance SQL désactivée');
}

const store = await createSessionStore();
const sessionService = new SessionService(store);

await sessionRoutes(app, sessionService);

app.get('/health', async () => ({
  ok: true,
  phase: 2,
  postgres: dbEnabled,
  redis: Boolean(config.redisUrl),
}));

const io = new Server(app.server, {
  cors: {
    origin: config.corsOrigin,
    methods: ['GET', 'POST'],
  },
});

registerSocketHandlers(io, sessionService);

const shutdown = async () => {
  await app.close();
  await closeDatabase();
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

try {
  await app.listen({ port: config.port, host: config.host });
  app.log.info(`API http://localhost:${config.port} | WebSocket actif`);
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
