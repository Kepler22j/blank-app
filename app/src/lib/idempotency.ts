// Idempotency helper. Atomic claim via the UNIQUE (idem_key, endpoint) constraint:
// two concurrent identical requests can't both win.
import { query } from './db';
import { hashRequest } from './hash.js';

export { hashRequest };

export type IdemOutcome =
  | { kind: 'run'; commit: (statusCode: number, response: unknown) => Promise<void>; release: () => Promise<void> }
  | { kind: 'replay'; statusCode: number; response: unknown }
  | { kind: 'conflict' };

export async function beginIdempotent(key: string, endpoint: string, body: unknown): Promise<IdemOutcome> {
  const reqHash = hashRequest(body);

  // Try to claim the slot atomically.
  const claimed = await query<{ id: string }>(
    `INSERT INTO idempotency_keys (idem_key, endpoint, request_hash)
     VALUES ($1, $2, $3)
     ON CONFLICT (idem_key, endpoint) DO NOTHING
     RETURNING id`,
    [key, endpoint, reqHash],
  );

  if (claimed.length > 0) {
    const id = claimed[0].id;
    return {
      kind: 'run',
      commit: async (statusCode, response) => {
        await query(
          `UPDATE idempotency_keys SET status_code = $1, response_json = $2::jsonb WHERE id = $3`,
          [statusCode, JSON.stringify(response), id],
        );
      },
      // Free the slot if the operation failed, so a transient error can be retried.
      release: async () => {
        await query(`DELETE FROM idempotency_keys WHERE id = $1 AND status_code IS NULL`, [id]);
      },
    };
  }

  // Key already exists — decide replay vs conflict.
  const rows = await query<{ request_hash: string; status_code: number | null; response_json: unknown }>(
    `SELECT request_hash, status_code, response_json
     FROM idempotency_keys WHERE idem_key = $1 AND endpoint = $2`,
    [key, endpoint],
  );
  const row = rows[0];
  if (!row) return { kind: 'conflict' };                        // rare race — ask client to retry
  if (row.request_hash !== reqHash) return { kind: 'conflict' }; // same key, different body
  if (row.status_code == null) return { kind: 'conflict' };      // still in flight — retry shortly
  return { kind: 'replay', statusCode: row.status_code, response: row.response_json };
}
