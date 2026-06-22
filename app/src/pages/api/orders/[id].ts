import type { APIRoute } from 'astro';
import { z } from 'zod';
import { getOrder } from '../../../modules/order/order';
import { logger } from '../../../lib/logger';

export const prerender = false; // SSR — reads Postgres

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });

export const GET: APIRoute = async ({ params }) => {
  const id = params.id ?? '';
  if (!z.string().uuid().safeParse(id).success) return json({ ok: false, error: 'invalid_id' }, 400);
  try {
    const data = await getOrder(id);
    if (!data) return json({ ok: false, error: 'not_found' }, 404);
    return json({ ok: true, ...data }, 200);
  } catch (err) {
    logger.error({ err: (err as Error).message }, 'order.get.failed');
    return json({ ok: false, error: 'server_error' }, 500);
  }
};
