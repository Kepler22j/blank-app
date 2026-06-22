import type { APIRoute } from 'astro';
import { getAdminSummary } from '../../../modules/admin/admin';
import { logger } from '../../../lib/logger';

export const prerender = false; // SSR — reads Postgres

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });

// Simple shared-secret gate (no auth system yet). ADMIN_TOKEN must be set in env;
// if unset, access is denied (fail closed). Replace with real auth in Phase 3.
function authorized(request: Request): boolean {
  const token = process.env.ADMIN_TOKEN;
  if (!token) return false;
  return request.headers.get('x-admin-token') === token;
}

export const GET: APIRoute = async ({ request }) => {
  if (!authorized(request)) return json({ ok: false, error: 'unauthorized' }, 401);
  try {
    const data = await getAdminSummary();
    return json({ ok: true, ...data }, 200);
  } catch (err) {
    logger.error({ err: (err as Error).message }, 'admin.summary.failed');
    return json({ ok: false, error: 'server_error' }, 500);
  }
};
