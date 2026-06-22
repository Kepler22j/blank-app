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
    "AllowedMethods": ["PUT", "GET", "HEAD"],
    "AllowedHeaders": ["content-type"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  }
]
```
(Browsers send the punycode origin for งานบุญ.com → add `https://xn--72cm9ae2jpb.com` only if you serve the app from that host directly; normally it just redirects to worksboon.com.)

## 5. Public delivery (later)
To serve proof to customers, attach a public domain / Cloudflare CDN to the bucket and set `R2_PUBLIC_BASE`.

## 6. Upload flow
```mermaid
sequenceDiagram
  participant C as Client (browser/worker)
  participant API as WorksBoon API
  participant R2 as Cloudflare R2
  participant DB as Postgres
  C->>API: POST /api/proof/presign {contentType, kind, orderId}
  API->>API: Zod validate (MIME allowlist) + generate key proof/{orderId}/{uuid}.ext
  API-->>C: { uploadUrl (15-min), key, maxBytes }
  C->>R2: PUT uploadUrl (file bytes, matching Content-Type)
  R2-->>C: 200 OK (ETag)
  C->>API: POST /api/proof/confirm {orderId, key}  (Phase 2/3)
  API->>DB: store key on order + validateProof()
  API-->>C: { ok, status }
```

## 7. Minimal client upload example
```js
// 1) ask our API for a signed URL
const presign = await fetch('/api/proof/presign', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ contentType: file.type, kind: 'photo', orderId }),
}).then((r) => r.json());
if (!presign.ok) throw new Error('presign failed');

// 2) client-side size guard (hard cap is enforced later via POST policy)
if (file.size > presign.maxBytes) throw new Error('file too large');

// 3) upload bytes STRAIGHT to R2 (not through our server)
const put = await fetch(presign.uploadUrl, {
  method: 'PUT',
  headers: { 'content-type': file.type }, // must match the signed contentType
  body: file,
});
if (!put.ok) throw new Error('upload failed');

// 4) tell our API it's done (Phase 2/3 — stores key + validates)
await fetch('/api/proof/confirm', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ orderId, key: presign.key }),
});
```

## 8. Validation checklist
- [ ] CORS policy applied (origins = your app domains only)
- [x] MIME allowlist enforced server-side (jpeg/png/mp4) — `proof.ts`
- [x] Object key generated server-side; client cannot choose the path
- [x] Short TTL on the presigned URL (15 min)
- [ ] Client sends `Content-Type` on PUT matching the signed `contentType`
- [ ] Client-side size guard using `maxBytes`
- [x] Store only the R2 **key** in Postgres (never the file)
- [ ] (Phase 3) `/api/proof/confirm` + `validateProof` before marking an order proven
- [ ] (later) hard server-side size cap via presigned POST policy
- [ ] (later) optional virus scan for large/video files

## 9. Common failure cases
- **CORS error in browser console** → policy missing or origin not listed (the #1 cause).
- **403 SignatureDoesNotMatch** → PUT `Content-Type` ≠ signed value, wrong key/secret, or clock skew.
- **403 / expired** → URL older than the 15-min TTL → request a fresh presign.
- **Upload OK but file won't display** → no public domain/CDN attached, or wrong stored `Content-Type`.

## Notes / decisions
- **Keys are server-generated** (`proof/{orderId}/{uuid}.{ext}`) — clients can't choose bucket paths.
- **TTL = 15 min** (in `src/modules/proof/proof.ts`). Deliberately longer than the "5 min" rule-of-thumb because a ~100 MB video on mobile 4G can take >5 min; tune as needed.
- **MIME allowlist**: jpeg / png / mp4 (Zod-validated server-side).
- **After upload** (Phase 2/3): client calls a confirm endpoint that stores the key in Postgres and runs proof validation (`dispatch.validateProof`). A queue/worker for proof processing is **Phase 4** (deferred), not needed for MVP.
