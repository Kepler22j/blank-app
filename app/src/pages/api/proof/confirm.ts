import type { APIRoute } from 'astro';
import { ZodError } from 'zod';
import { ConfirmInput, confirmProof } from '../../../modules/proof/proof';
import { beginIdempotent } from '../../../lib/idempotency';
import { logger } from '../../../lib/logger';

export const prerender = false; // SSR — writes to Postgres

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });

export const POST: APIRoute = async ({ request }) => {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'invalid_json' }, 400);
  }

  try {
    ConfirmInput.parse(body);
  } catch (err) {
    if (err instanceof ZodError) {
      return json({ ok: false, error: 'validation', issues: err.issues.map((i) => ({ path: i.path, message: i.message })) }, 400);
    }
    return json({ ok: false, error: 'bad_request' }, 400);
  }

  const run = async (): Promise<{ status: number; resp: unknown }> => {
    const r = await confirmProof(body);
    if ('notFound' in r) return { status: 404, resp: { ok: false, error: 'order_not_found' } };
    return { status: 201, resp: r };
  };

  const idemKey = request.headers.get('idempotency-key');
  try {
    if (!idemKey) {
      const { status, resp } = await run();
      return json(resp, status);
    }
    const idem = await beginIdempotent(idemKey, '/api/proof/confirm', body);
    if (idem.kind === 'replay') return json(idem.response, idem.statusCode);
    if (idem.kind === 'conflict') return json({ ok: false, error: 'idempotency_conflict' }, 409);
    try {
      const { status, resp } = await run();
      await idem.commit(status, resp);
      return json(resp, status);
    } catch (e) {
      await idem.release();
      throw e;
    }
  } catch (err) {
    logger.error({ err: (err as Error).message }, 'proof.confirm.failed');
    return json({ ok: false, error: 'server_error' }, 500);
  }
};
