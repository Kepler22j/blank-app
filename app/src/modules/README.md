# Modules — domain boundaries (modular monolith)

Per `docs/05-Architecture-Blueprint.md`, business logic lives in modules whose
boundaries map 1:1 to the future microservices. Today they are folders in one
app; later they split out with minimal rework.

| Module | Responsibility |
|--------|----------------|
| `user/`      | accounts, OTP auth, sessions, PDPA consent |
| `order/`     | merit orders, status lifecycle |
| `payment/`   | Omise/Stripe + PromptPay, idempotent webhooks |
| `proof/`     | proof media, presigned S3 uploads, GPS/timestamp validation |
| `interpret/` | dream→number + ทำนาย, kau cim (wraps the pure engines in `src/lib`) |

Rules:
- Pure, deterministic logic stays in `src/lib/*` (reusable client + server).
- HTTP routes live in `src/pages/api/*` and call into these modules.
- Validate all input with Zod; log with the shared `src/lib/logger`.
