import { useCallback, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import type { ClientSocketEvent, SessionSnapshot } from '@myschool/shared';
import { socketUrl } from '../config';

export interface SocketAuth {
  sessionId: string;
  token: string;
  role: 'host' | 'player' | 'display';
  participantId?: string;
}

export function useGameSocket(auth: SocketAuth | null, initialSnapshot?: SessionSnapshot) {
  const [snapshot, setSnapshot] = useState<SessionSnapshot | null>(initialSnapshot ?? null);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastBuzz, setLastBuzz] = useState<{ accepted: boolean; rejectReason: string | null } | null>(
    null,
  );
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!auth) return;

    const socket = io(socketUrl(), {
      auth: {
        sessionId: auth.sessionId,
        token: auth.token,
        role: auth.role,
        participantId: auth.participantId,
      },
      transports: ['websocket', 'polling'],
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      setError(null);
    });

    socket.on('disconnect', () => setConnected(false));

    socket.on('session.snapshot', (payload: SessionSnapshot) => {
      setSnapshot(payload);
    });

    socket.on('buzz.result', (payload: { accepted: boolean; rejectReason: string | null }) => {
      setLastBuzz(payload);
    });

    socket.on('error', (payload: { message?: string }) => {
      setError(payload.message ?? 'Erreur socket');
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [auth?.sessionId, auth?.token, auth?.role, auth?.participantId]);

  const emit = useCallback((event: ClientSocketEvent) => {
    socketRef.current?.emit('client.event', event);
  }, []);

  return { snapshot, connected, error, lastBuzz, emit };
}
