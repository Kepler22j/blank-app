// Postgres pool (Supabase / Neon). Lazy singleton — importing never throws at
// build time; the connection is only created on first query.
import 'dotenv/config';
import pg from 'pg';

let pool: pg.Pool | null = null;

export function getPool(): pg.Pool {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error(
        'DATABASE_URL is not set — copy app/.env.example to app/.env and add your Supabase connection string',
      );
    }
    pool = new pg.Pool({
      connectionString,
      ssl: { rejectUnauthorized: false }, // Supabase/Neon require SSL
      max: 5,
    });
  }
  return pool;
}

export async function query<T = any>(text: string, params: unknown[] = []): Promise<T[]> {
  const { rows } = await getPool().query(text, params as any[]);
  return rows as T[];
}
