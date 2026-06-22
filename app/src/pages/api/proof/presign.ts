import type { APIRoute } from 'astro';
import { ZodError } from 'zod';
import { createPresignedUpload } from '../../../modules/proof/proof';
import { logger } from '../../../lib/logger';

export const prerender = false; // SSR — signs an R2 upload URL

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
    const result = await createPresignedUpload(body);
    return json({ ok: true, ...result }, 200);
  } catch (err) {
    if (err instanceof ZodError) {
      return json(
        { ok: false, error: 'validation', issues: err.issues.map((i) => ({ path: i.path, message: i.message })) },
        400,
      );
    }
    logger.error({ err: (err as Error).message }, 'proof.presign.failed');
    return json({ ok: false, error: 'server_error' }, 500);
  }
};
