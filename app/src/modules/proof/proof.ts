// proof module — issue a presigned R2 upload URL so the client uploads media
// DIRECTLY to storage (never through our server). Route → module → storage.
import { z } from 'zod';
import { randomUUID } from 'node:crypto';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { getR2 } from '../../lib/storage';
import { withTransaction } from '../../lib/db';
import { validateProof } from '../../lib/dispatch.js';
import { logger } from '../../lib/logger';

const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'video/mp4': 'mp4' };
// Advisory client-side limits (hard server-side enforcement = presigned POST policy, later).
const MAX_BYTES: Record<string, number> = {
  'image/jpeg': 10 * 1024 * 1024,
  'image/png': 10 * 1024 * 1024,
  'video/mp4': 100 * 1024 * 1024,
};

export const PresignInput = z.object({
  contentType: z.enum(['image/jpeg', 'image/png', 'video/mp4']),
  kind: z.enum(['photo', 'video', 'receipt']).default('photo'),
  orderId: z.string().uuid().optional(),
});
export type PresignInput = z.infer<typeof PresignInput>;

export async function createPresignedUpload(input: unknown) {
  const data = PresignInput.parse(input);
  const { client, bucket } = getR2();
  const key = `proof/${data.orderId ?? 'unassigned'}/${randomUUID()}.${EXT[data.contentType]}`;
  const cmd = new PutObjectCommand({ Bucket: bucket, Key: key, ContentType: data.contentType });
  const uploadUrl = await getSignedUrl(client, cmd, { expiresIn: 900 }); // 15 minutes
  logger.info({ key, kind: data.kind }, 'proof.presigned');
  return { uploadUrl, key, maxBytes: MAX_BYTES[data.contentType], expiresIn: 900 };
}

// ---- Confirm: record an uploaded proof file against an order, validate, advance status.
export const ConfirmInput = z.object({
  orderId: z.string().uuid(),
  key: z.string().trim().min(1).max(300), // the R2 object key returned by presign
  type: z.enum(['photo', 'video', 'receipt', 'name_slip']),
  capturedAt: z.string().datetime().optional(),
  // The runner checks off which proof categories this submission satisfies (for "no proof = no pay").
  proofs: z
    .object({ item: z.boolean().optional(), temple: z.boolean().optional(), offering: z.boolean().optional(), nameSlip: z.boolean().optional() })
    .optional(),
  gps: z.object({ match: z.boolean() }).optional(),
});

const TERMINAL = ['completed', 'refunded', 'cancelled', 'failed'];

export async function confirmProof(input: unknown) {
  const data = ConfirmInput.parse(input);
  return withTransaction(async (client) => {
    const ord = await client.query(`SELECT id, ritual::text AS ritual, status::text AS status FROM orders WHERE id = $1`, [data.orderId]);
    const order = ord.rows[0];
    if (!order) return { notFound: true as const };

    await client.query(
      `INSERT INTO media (order_id, type, url, captured_at) VALUES ($1, $2, $3, $4)`,
      [data.orderId, data.type, data.key, data.capturedAt ?? null],
    );

    let validation: ReturnType<typeof validateProof> | null = null;
    let newStatus = 'offered';
    if (data.proofs) {
      const job = {
        proof_item: !!data.proofs.item,
        proof_temple: !!data.proofs.temple,
        proof_offering: !!data.proofs.offering,
        proof_name_slip: !!data.proofs.nameSlip,
        gps_match: !!data.gps?.match,
      };
      validation = validateProof(job, order.ritual);
      newStatus = validation.ok ? 'completed' : 'offered';
    }

    const isTerminal = TERMINAL.includes(order.status);
    const statusToSet = isTerminal ? order.status : newStatus;
    if (!isTerminal) {
      await client.query(`UPDATE orders SET status = $1, updated_at = now() WHERE id = $2`, [newStatus, data.orderId]);
    }
    const note = 'proof received: ' + data.type + (validation ? (validation.ok ? ' · validated' : ' · missing: ' + validation.missing.join(',')) : '');
    await client.query(`INSERT INTO order_status_logs (order_id, status, note) VALUES ($1, $2, $3)`, [data.orderId, statusToSet, note]);

    logger.info({ orderId: data.orderId, type: data.type, status: statusToSet, validated: validation?.ok ?? null }, 'proof.confirmed');
    return { ok: true as const, status: statusToSet, validation };
  });
}
