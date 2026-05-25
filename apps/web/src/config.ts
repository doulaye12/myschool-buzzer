/** En dev, Vite proxy redirige /api vers le serveur (port 3000). */
export const API_BASE = import.meta.env.VITE_API_URL ?? '/api';

/**
 * Socket.io en dev : connexion directe au serveur (évite le proxy WS de Vite,
 * source fréquente de `write ECONNABORTED` au reload / déconnexion).
 */
export function socketUrl(): string {
  if (import.meta.env.VITE_WS_URL) {
    return import.meta.env.VITE_WS_URL;
  }
  if (import.meta.env.DEV) {
    return 'http://localhost:3000';
  }
  return window.location.origin;
}
