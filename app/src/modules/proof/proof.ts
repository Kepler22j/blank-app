// proof module — issue a presigned R2 upload URL so the client uploads media
// DIRECTLY to storage (never through our server). Route → module → storage.
import { z } from 'zod';
import { randomUUID } from 'node:crypto';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { getR2 } from '../../lib/storage';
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
