import type { Server, Socket } from 'socket.io';
import type { ClientSocketEvent } from '@myschool/shared';
import type { SessionService } from './session-service.js';

function sessionRoom(sessionId: string) {
  return `session:${sessionId}`;
}

export function registerSocketHandlers(io: Server, service: SessionService) {
  io.on('connection', async (socket: Socket) => {
    const auth = socket.handshake.auth as {
      sessionId?: string;
      token?: string;
      role?: 'host' | 'player' | 'display';
      participantId?: string;
    };

    const { sessionId, token, role, participantId } = auth;

    if (!sessionId || !token || !role) {
      socket.emit('error', { message: 'Authentification requise' });
      socket.disconnect();
      return;
    }

    const session = await service.getSession(sessionId);

    if (!session || !service.verifyToken(session, role, token, participantId)) {
      socket.emit('error', { message: 'Token invalide' });
      socket.disconnect();
      return;
    }

    socket.data.sessionId = sessionId;
    socket.data.role = role;
    socket.data.participantId = participantId;
    await socket.join(sessionRoom(sessionId));

    socket.emit('session.snapshot', service.snapshot(session));

    socket.on('client.event', async (raw: ClientSocketEvent) => {
      try {
        const sid = socket.data.sessionId as string;

        if (raw.type === 'buzz.press') {
          if (socket.data.role !== 'player' || !socket.data.participantId) {
            socket.emit('error', { message: 'Réservé aux joueurs' });
            return;
          }
          const result = await service.buzz(sid, socket.data.participantId as string);
          if (!result) return;
          io.to(sessionRoom(sid)).emit('session.snapshot', service.snapshot(result.record));
          socket.emit('buzz.result', {
            accepted: result.accepted,
            rejectReason: result.rejectReason,
          });
          return;
        }

        if (socket.data.role !== 'host') {
          socket.emit('error', { message: "Réservé à l'animateur" });
          return;
        }

        const now = Date.now();
        let updated = null;

        switch (raw.type) {
          case 'round.start':
            updated = await service.dispatchHost(sid, { type: 'ROUND_START', now });
            break;
          case 'round.lock':
            updated = await service.dispatchHost(sid, { type: 'ROUND_LOCK' });
            break;
          case 'round.next':
            updated = await service.dispatchHost(sid, { type: 'ROUND_NEXT', now });
            break;
          case 'answer.validate':
            updated = await service.dispatchHost(sid, {
              type: 'HOST_VALIDATE_ANSWER',
              correct: raw.correct,
              now,
            });
            break;
          case 'session.finish':
            updated = await service.dispatchHost(sid, { type: 'SESSION_FINISH' });
            break;
        }

        if (updated) {
          io.to(sessionRoom(sid)).emit('session.snapshot', service.snapshot(updated));
        }
      } catch (err) {
        socket.emit('error', {
          message: err instanceof Error ? err.message : 'Erreur serveur',
        });
      }
    });
  });
}
