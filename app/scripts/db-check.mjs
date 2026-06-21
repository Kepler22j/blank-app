// Verify DB connectivity + leads table. Usage: npm run db:check
// Reads app/.env — never prints the connection string.
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import dotenv from 'dotenv';
import pg from 'pg';

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: resolve(__dirname, '..', '.env') });

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('✗ DATABASE_URL not set — create app/.env first');
  process.exit(1);
}

const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
try {
  await client.connect();
  const { rows } = await client.query('SELECT count(*)::int AS leads FROM leads');
  console.log('✓ DB reachable. leads rows:', rows[0].leads);
} catch (e) {
  console.error('✗ DB check failed:', e.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
