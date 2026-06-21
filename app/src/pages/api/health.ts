import type { APIRoute } from 'astro';

// SSR health check — proves the API layer runs. No DB required.
export const prerender = false;

export const GET: APIRoute = async () => {
  return new Response(
    JSON.stringify({ ok: true, service: 'worksboon', ts: new Date().toISOString() }),
    { status: 200, headers: { 'content-type': 'application/json; charset=utf-8' } },
  );
};
