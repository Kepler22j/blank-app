// admin module — read-only ops summary (metrics + recent leads/orders).
import { query } from '../../lib/db';

export async function getAdminSummary() {
  const [leadCount] = await query<{ n: number }>(`SELECT count(*)::int AS n FROM leads`);
  const [orderCount] = await query<{ n: number }>(`SELECT count(*)::int AS n FROM orders`);
  const [rev] = await query<{ satang: string }>(
    `SELECT COALESCE(sum(total_amount), 0)::bigint AS satang
       FROM orders WHERE status NOT IN ('cancelled','refunded','failed')`,
  );
  const ordersByStatus = await query<{ status: string; n: number }>(
    `SELECT status::text AS status, count(*)::int AS n FROM orders GROUP BY status ORDER BY n DESC`,
  );
  const recentLeads = await query(
    `SELECT id, name, contact, ritual::text AS ritual, source, status, created_at
       FROM leads ORDER BY created_at DESC LIMIT 20`,
  );
  const recentOrders = await query(
    `SELECT id, ritual::text AS ritual, total_amount, status::text AS status, created_at
       FROM orders ORDER BY created_at DESC LIMIT 20`,
  );

  return {
    metrics: {
      leads: leadCount?.n ?? 0,
      orders: orderCount?.n ?? 0,
      revenueSatang: Number(rev?.satang ?? 0),
      ordersByStatus,
    },
    recentLeads,
    recentOrders,
  };
}
