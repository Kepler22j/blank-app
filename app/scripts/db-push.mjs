// Apply db/schema.sql to DATABASE_URL (idempotent). Usage: npm run db:push
// Reads app/.env — never prints the connection string.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import dotenv from 'dotenv';
import pg from 'pg';

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: resolve(__dirname, '..', '.env') });

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('✗ DATABASE_URL not set — create app/.env (see app/.env.example)');
  process.exit(1);
}

const schemaPath = resolve(__dirname, '..', '..', 'db', 'schema.sql');
const sql = readFileSync(schemaPath, 'utf8');

const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
try {
  await client.connect();
  console.log('• Connected. Applying schema:', schemaPath);
  await client.query(sql);
  console.log('✓ Schema applied (all tables + leads ready)');
} catch (e) {
  console.error('✗ Schema push failed:', e.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
