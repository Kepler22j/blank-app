import { createHash } from 'node:crypto';

// Stable hash of a request body — used to detect "same idempotency key, different payload".
export function hashRequest(body) {
  return createHash('sha256').update(JSON.stringify(body ?? null)).digest('hex');
}
