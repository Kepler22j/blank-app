# Cloudflare R2 setup — proof media (presigned direct upload)

Our `POST /api/proof/presign` issues a short-lived presigned PUT URL; the client
(browser/worker) uploads **directly to R2**, never through our server. Only the
object **key** is stored in Postgres.

## 1. Create the bucket
Cloudflare dashboard → **R2** → **Create bucket** → name `worksboon-proof` (Location: Automatic).

## 2. Create an S3 API token
R2 → **Manage R2 API Tokens** → **Create API token** → permission **Object Read & Write** (scope to the bucket).
Copy: **Access Key ID**, **Secret Access Key**, and the **S3 endpoint** `https://<ACCOUNT_ID>.r2.cloudflarestorage.com`.

## 3. Put creds in `app/.env`
```
R2_ENDPOINT=https://<ACCOUNT_ID>.r2.cloudflarestorage.com
R2_BUCKET=worksboon-proof
R2_ACCESS_KEY_ID=...
R2_SECRET_ACCESS_KEY=...
```

## 4. CORS — REQUIRED for browser/worker direct uploads
Without this, the browser `PUT` to the presigned URL fails with a CORS error.
R2 → bucket → **Settings → CORS Policy** → add (edit origins for your real/preview domains):
```json
[
  {
    "AllowedOrigins": ["http://localhost:4321", "https://worksboon.com"],
    "AllowedMethods": ["PUT", "GET"],
    "AllowedHeaders": ["content-type"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  }
]
```
(Browsers send the punycode origin for งานบุญ.com → add `https://xn--72cm9ae2jpb.com` only if you serve the app from that host directly; normally it just redirects to worksboon.com.)

## 5. Public delivery (later)
To serve proof to customers, attach a public domain / Cloudflare CDN to the bucket and set `R2_PUBLIC_BASE`.

## Notes / decisions
- **Keys are server-generated** (`proof/{orderId}/{uuid}.{ext}`) — clients can't choose bucket paths.
- **TTL = 15 min** (in `src/modules/proof/proof.ts`). Deliberately longer than the "5 min" rule-of-thumb because a ~100 MB video on mobile 4G can take >5 min; tune as needed.
- **MIME allowlist**: jpeg / png / mp4 (Zod-validated server-side).
- **After upload** (Phase 2/3): client calls a confirm endpoint that stores the key in Postgres and runs proof validation (`dispatch.validateProof`). A queue/worker for proof processing is **Phase 4** (deferred), not needed for MVP.
