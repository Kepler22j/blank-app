import type { APIRoute } from 'astro';
import { ZodError } from 'zod';
import { createLead } from '../../modules/lead/leads';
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

  try {
    const { id } = await createLead(body);
    return json({ ok: true, id }, 201);
  } catch (err) {
    if (err instanceof ZodError) {
      return json(
        { ok: false, error: 'validation', issues: err.issues.map((i) => ({ path: i.path, message: i.message })) },
        400,
      );
    }
    // Don't leak internals to the client; log the detail server-side.
    logger.error({ err: (err as Error).message }, 'lead.create.failed');
    return json({ ok: false, error: 'server_error' }, 500);
  }
};
