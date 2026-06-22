// Cloudflare R2 (S3-compatible) client. Lazy singleton — importing never throws;
// the client is only built on first use, and only if R2 is configured.
import 'dotenv/config';
import { S3Client } from '@aws-sdk/client-s3';

let client: S3Client | null = null;

export function getR2(): { client: S3Client; bucket: string } {
  const { R2_ENDPOINT, R2_BUCKET, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY } = process.env;
  if (!R2_ENDPOINT || !R2_BUCKET || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY) {
    throw new Error(
      'R2 not configured — set R2_ENDPOINT / R2_BUCKET / R2_ACCESS_KEY_ID / R2_SECRET_ACCESS_KEY in app/.env',
    );
  }
  if (!client) {
    client = new S3Client({
      region: 'auto', // R2 ignores region
      endpoint: R2_ENDPOINT,
      credentials: { accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY },
    });
  }
  return { client, bucket: R2_BUCKET };
}
