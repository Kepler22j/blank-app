// order module — guest-checkout merit order. Creates/finds user, order, items,
// and the first status log atomically in one transaction. Server computes totals.
import { z } from 'zod';
import { withTransaction, query } from '../../lib/db';
import { computeTotals } from '../../lib/totals.js';
import { logger } from '../../lib/logger';

export const OrderItemInput = z.object({
  name: z.string().trim().min(1).max(120),
  quantity: z.number().int().positive().max(999).default(1),
  price: z.number().int().nonnegative(), // satang per unit
});

export const OrderInput = z.object({
  name: z.string().trim().min(1).max(100),
  contact: z.string().trim().min(1).max(100), // phone / LINE id (stored as the unique handle)
  ritual: z.enum(['alms', 'sangha_dana', 'release_fish', 'prayer', 'custom']).default('sangha_dana'),
  templeId: z.string().uuid().optional(),
  nameOnSlip: z.string().trim().max(100).optional(),
  items: z.array(OrderItemInput).default([]),
  deliveryFee: z.number().int().nonnegative().default(0), // satang
  serviceFee: z.number().int().nonnegative().default(0), // satang (our margin)
});
export type OrderInput = z.infer<typeof OrderInput>;

export async function createOrder(input: unknown): Promise<{ id: string; status: string; totalAmount: number }> {
  const data = OrderInput.parse(input);
  const { itemsAmount, totalAmount } = computeTotals(data.items, data.deliveryFee, data.serviceFee);

  return withTransaction(async (client) => {
    // Guest checkout: create-or-get the user by their contact handle (stored in users.phone).
    const u = await client.query(
      `INSERT INTO users (phone, display_name) VALUES ($1, $2)
       ON CONFLICT (phone) DO UPDATE SET display_name = EXCLUDED.display_name, updated_at = now()
       RETURNING id`,
      [data.contact, data.name],
    );
    const userId = u.rows[0].id;

    const o = await client.query(
      `INSERT INTO orders (user_id, temple_id, ritual, items_amount, delivery_fee, service_fee, total_amount, name_on_slip)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, status, total_amount`,
      [userId, data.templeId ?? null, data.ritual, itemsAmount, data.deliveryFee, data.serviceFee, totalAmount, data.nameOnSlip ?? null],
    );
    const order = o.rows[0];

    for (const it of data.items) {
      await client.query(
        `INSERT INTO order_items (order_id, item_name, quantity, price) VALUES ($1, $2, $3, $4)`,
        [order.id, it.name, it.quantity, it.price],
      );
    }

    await client.query(
      `INSERT INTO order_status_logs (order_id, status, note) VALUES ($1, 'created', 'order created')`,
      [order.id],
    );

    logger.info({ orderId: order.id, ritual: data.ritual, totalAmount }, 'order.created');
    return { id: order.id, status: order.status, totalAmount: order.total_amount };
  });
}

// Read an order + its items + status timeline (for the /track page). null if not found.
export async function getOrder(id: string) {
  const orders = await query(
    `SELECT id, ritual::text AS ritual, items_amount, delivery_fee, service_fee,
            total_amount, name_on_slip, status::text AS status, created_at
       FROM orders WHERE id = $1`,
    [id],
  );
  const order = orders[0];
  if (!order) return null;
  const items = await query(
    `SELECT item_name, quantity, price FROM order_items WHERE order_id = $1`,
    [id],
  );
  const timeline = await query(
    `SELECT status::text AS status, note, created_at FROM order_status_logs
       WHERE order_id = $1 ORDER BY created_at ASC`,
    [id],
  );
  const media = await query(
    `SELECT type::text AS type, url, captured_at, created_at FROM media
       WHERE order_id = $1 ORDER BY created_at ASC`,
    [id],
  );
  return { order, items, timeline, media };
}
