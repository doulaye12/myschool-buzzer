import { Pool } from 'pg';
import { config } from './config.js';

let pool: Pool | null = null;

export async function initDatabase(): Promise<boolean> {
  if (!config.databaseUrl) {
    return false;
  }

  pool = new Pool({ connectionString: config.databaseUrl });
  await pool.query(`
    CREATE TABLE IF NOT EXISTS game_sessions (
      id TEXT PRIMARY KEY,
      room_code VARCHAR(6) UNIQUE NOT NULL,
      status TEXT NOT NULL,
      rules JSONB NOT NULL,
      state JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  return true;
}

export async function persistSession(record: {
  sessionId: string;
  roomCode: string;
  status: string;
  rules: unknown;
  state: unknown;
}): Promise<void> {
  if (!pool) return;

  await pool.query(
    `INSERT INTO game_sessions (id, room_code, status, rules, state, updated_at)
     VALUES ($1, $2, $3, $4, $5, NOW())
     ON CONFLICT (id) DO UPDATE SET
       status = EXCLUDED.status,
       rules = EXCLUDED.rules,
       state = EXCLUDED.state,
       updated_at = NOW()`,
    [
      record.sessionId,
      record.roomCode,
      record.status,
      JSON.stringify(record.rules),
      JSON.stringify(record.state),
    ],
  );
}

export async function closeDatabase(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
  }
}
