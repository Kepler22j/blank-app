# Multi-brand architecture (ฝันดี / WorksBoon) — design

> Goal: multiple branded sites sharing ONE core; multi-faith; worldwide.
> Status: DESIGN. Today is a single app — this is the path to split *when justified*.

## Brands
| Brand | Domain | Role | Emphasis |
|---|---|---|---|
| **ฝันดี (Fundee)** | ฝันดี.com / fundee.com | Spiritual **content / funnel** | dream interpretation, เซียมซี่, calendar — free engagement |
| **งานบุญ / WorksBoon** | worksboon.com / งานบุญ.com | **Marketplace / merit service** | merit booking, products (candles/ritual sets), fulfillment + proof |

Both share the **same core features** (dream, kau cim, calendar) and the **same backend**.

## Shared core (already in place)
- Pure engines `src/lib/*` (`interpretDream`, recommend/kau cim, calendar, lucky) — reusable by any site.
- Backend API (`leads`, `orders`, `proof`, `calendar`, `admin`) — one backend serves all brands.
- One PostgreSQL.

## Recommendation: ONE codebase + brand layer NOW → separate deploys LATER
- **Do NOT run two separate sites pre-revenue** — 2× ops/SEO/maintenance for 0 users is the over-build trap.
- Add a **brand layer**: per-domain config (name, palette, tagline, primary CTA); the app renders the right brand by hostname while engines + API stay shared.
- **When to split** into a monorepo (`packages/core` + `apps/fundee` + `apps/worksboon`, separate deploys): when a brand needs independent SEO/perf/team or a fully distinct marketing site. The split is cheap because the core is already pure.

## Multi-faith calendar — honest scope ⚠️
- The `calendar` already has a `tradition` field → add a **faith filter** (พุทธ/คริสต์/ฮินดู/อิสลาม) + more event data.
- **Cultural-fit caveat (important):** the **เซียมซี่ / ทำบุญ / candle-offering** model is **Buddhist + Chinese-folk specific**. It does **NOT** map onto Christianity or Islam. For those faiths, show holy days + respectful info, but do **NOT** force the merit-service/product model (esp. Islam: no candle/merit selling; selling religious "services" can offend). **Adapt per faith — don't copy-paste one model.**
- **Dates need real sources:** Islamic (Hijri lunar — Ramadan/Eid), Christian movable feasts (Easter), Hindu festivals → all `verify:true`; never assert as fact.

## Worldwide phasing
- i18n **TH/EN first** (engines are Thai-first), then more locales.
- Multi-currency + region-specific temple/observance data later.
- Legal/compliance per market (religious content + commerce rules differ by country).

## Phasing
- **Phase A (now):** one app, brand config by domain, shared core. *(core already shared ✅)*
- **Phase B:** multi-faith calendar (Buddhist + Hindu now; Christian/Islam with per-faith adaptation).
- **Phase C:** split to monorepo + separate deploys when a brand justifies it.
- **Phase D:** i18n + worldwide rollout.
