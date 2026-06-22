# WorksBoon ecosystem — master strategy + Plan A/B

> Multi-brand, shared-core. Grounded to OUR stack (Astro + Node/TS + Postgres) and stage (pre-revenue MVP).
> Companion to `multi-brand.md` (architecture).

## Master strategy (one line)
**ONE shared core** (engines + API + Postgres) → **MULTIPLE brand frontends by domain** → grow into separate deploys + ops maturity **only when traffic justifies**.

## Brands (don't over-split)
- **fundee.com / ฝันดี.com** — content / funnel (dream, kau cim, calendar).
- **WorksBoon (worksboon.com / งานบุญ.com)** — merit service + marketplace + proof/ops.
- **(nagnbook)** — a *separate* marketplace brand is OPTIONAL; split it from WorksBoon only when there's a real reason. **2 brands is enough to start** — over-splitting brands is the same over-build trap.

## Pros / Cons
**Pros:** one source of truth (orders/proof) · shared engines/API/calendar · per-domain UX & voice · scale/test brands independently · far cheaper than separate systems.
**Cons:** more config than single-brand · needs clear domain separation + docs · one backend = shared failure point · needs versioning/flag discipline *as it grows*.

## Plan A — Preventive
**Now (cheap; mostly done):**
- Domain-aware **brand config** (theme/name/CTA by hostname) — *Phase A, the one new thing worth doing now*.
- Zod validation + **idempotency** + **transactions** ✅ · **26 tests** + build gate ✅ · `.env`/secrets discipline ✅ · graceful degradation (fail-closed/clean 500) ✅ · git discipline ✅.
**Later (at real traffic — DON'T build now):** feature flags per brand (+owner/expiry), canary/gradual rollout, kill switches for revenue flows, rollout governance, monitoring/alerts (docs/05 Phase 4).

## Plan B — Fallback
**Now (cheap):** static **maintenance/fallback page** per brand · graceful degradation already in place (missing DB/R2 → clean 500; admin fails closed) · **git revert** a bad change.
**Later (at scale):** per-brand **kill switches** + read-only mode (keep browsing alive, pause payments/proof) · roll back one brand's config without touching others · blast-radius isolation across deploys.

## Brand-risk quick matrix
| Situation | Plan A (prevent) | Plan B (fallback) |
|---|---|---|
| New feature | flag → small cohort *(later)* | hide feature / static page |
| Bug in one feature | kill switch *(later)* | revert flag / commit |
| Backend wobbly | keep read-only flows | pause payments/proof |
| DB/R2 down | graceful 500 ✅ | maintenance page |

## Honest stage check
At **0 users**, the real preventive value is **config + tests + graceful degradation (already done)**. Feature-flag platforms, canary, queues, kill switches are **premature** until there's traffic — this doc is the playbook to *grow into*, not a now-list.

## Fact-checks (vs the forwarded plan)
- "FastAPI backend" → we use **Node/TS** (already built). Ignore Python.
- "Redis / RabbitMQ queue layer" → **Phase 4**, deferred (0 users).
- 3-brand split (fundee / WorksBoon / nagnbook) → start with **2**; add the 3rd only when justified.
