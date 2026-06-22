import type { APIRoute } from 'astro';
import { ZodError } from 'zod';
import { OrderInput, createOrder } from '../../modules/order/order';
import { beginIdempotent } from '../../lib/idempotency';
import { logger } from '../../lib/logger';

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

  // Validate BEFORE claiming an idempotency key.
  try {
    OrderInput.parse(body);
  } catch (err) {
    if (err instanceof ZodError) {
      return json({ ok: false, error: 'validation', issues: err.issues.map((i) => ({ path: i.path, message: i.message })) }, 400);
    }
    return json({ ok: false, error: 'bad_request' }, 400);
  }

  const idemKey = request.headers.get('idempotency-key');

  try {
    if (!idemKey) {
      const r = await createOrder(body);
      return json({ ok: true, ...r }, 201);
    }

    const idem = await beginIdempotent(idemKey, '/api/orders', body);
    if (idem.kind === 'replay') return json(idem.response, idem.statusCode);
    if (idem.kind === 'conflict') return json({ ok: false, error: 'idempotency_conflict' }, 409);

    try {
      const r = await createOrder(body);
      const resp = { ok: true, ...r };
      await idem.commit(201, resp);
      return json(resp, 201);
    } catch (e) {
      await idem.release();
      throw e;
    }
  } catch (err) {
    logger.error({ err: (err as Error).message }, 'order.create.failed');
    return json({ ok: false, error: 'server_error' }, 500);
  }
};
