import type { FastifyInstance } from 'fastify';
import type { GameMode } from '@myschool/shared';
import type { SessionService } from '../session-service.js';

export async function sessionRoutes(app: FastifyInstance, service: SessionService) {
  app.post<{ Body: { mode?: GameMode } }>('/sessions', async (req, reply) => {
    const mode = req.body?.mode ?? 'speed_buzz';
    const result = await service.createSession(mode);
    return reply.code(201).send(result);
  });

  app.get<{ Params: { code: string } }>('/sessions/:code', async (req, reply) => {
    const record = await service.getByRoomCode(req.params.code);
    if (!record) {
      return reply.code(404).send({ error: 'Salle introuvable' });
    }
    return {
      sessionId: record.sessionId,
      roomCode: record.roomCode,
      status: record.state.status,
      snapshot: service.snapshot(record),
    };
  });

  app.post<{
    Params: { code: string };
    Body: { displayName: string; teamId?: string };
  }>('/sessions/:code/join', async (req, reply) => {
    const displayName = req.body?.displayName?.trim();
    if (!displayName) {
      return reply.code(400).send({ error: 'displayName requis' });
    }

    const result = await service.joinSession(
      req.params.code,
      displayName,
      req.body?.teamId,
    );

    if (!result) {
      return reply.code(404).send({ error: 'Salle introuvable ou partie terminée' });
    }

    return reply.code(201).send(result);
  });
}
