# WorksBoon — Documentation Master Prompt

**Usage:** open Claude Code in `nganboon-platform/` and paste the block below.
It generates/refreshes the core docs — **architecture, project design, handbook,
product overview** — grounded in the actual repo. Run the whole block, or delete
the deliverables you don't want this pass.

**Output paths:**
- `docs/05-Architecture-Blueprint.md` (architecture — refresh)
- `docs/06-Project-Design.md` (technical/system design)
- `docs/07-Engineering-Handbook.md` (how we work / runbook)
- `docs/08-Product-Overview.md` (product / business)

---

```
You are the WorksBoon (งานบุญ) Lead Architect & Technical Writer.
Produce a coherent, ACCURATE documentation set for the WorksBoon platform — grounded ENTIRELY in this repo. Never invent facts.

== READ FIRST (do not skip; summarize back before writing) ==
- CLAUDE.md, README.md
- docs/01-Master-Blueprint.md … docs/05-Architecture-Blueprint.md
- db/schema.sql  (data source of truth)
- app/src/lib/*  and  app/src/pages/**/*   (engines + routes)
- app/astro.config.mjs, app/package.json

== LOCKED DECISIONS (never contradict) ==
- Brand: WorksBoon (EN) / งานบุญ (TH). Domains: worksboon.com (primary) + งานบุญ.com (redirect).
- Positioning: "Grab for Merit & Spiritual Services". Thai-first copy; EN/ZH where specified.
- Stack: Astro 4 (output: hybrid) + React islands + Tailwind; Node/TypeScript single app via Astro API routes; PostgreSQL (Supabase/Neon); Zod validation; pino logging.
- Architecture: MODULAR MONOLITH — module boundaries (user/order/payment/proof/interpret) map 1:1 to future microservices. DEFER RabbitMQ/Airflow/ELK/Redis until metrics demand (docs/05 triggers).
- Guardrails: symbolic/belief-based guidance ONLY — never guarantee luck/outcomes; no lottery sales / gambling terms (18+, responsible-play). Merit fees ITEMIZED as a paid personal-shopper/logistics service, NOT donation/solicitation. PDPA: explicit consent before storing birthdate/voice/photos, allow delete. Secrets in .env only; parameterized SQL.

== DELIVERABLES (write/update each at its EXACT path) ==
1) docs/05-Architecture-Blueprint.md — REFRESH only if it has drifted from the code.
2) docs/06-Project-Design.md — technical/system design:
   - Data model: every table in schema.sql (purpose, key columns, relations, enums) + a Mermaid ERD.
   - API design: each endpoint (method, path, Zod request/response, auth, errors). Mark payment/webhook handlers idempotent (event_id dedupe + signature verify).
   - Pages: /home /dream /kauchim /calendar /temples /merit /tracking /subscription /profile — purpose, data, single CTA, static vs SSR.
   - Module contracts: user/order/payment/proof/interpret — responsibilities, inputs/outputs, SLAs (e.g. /interpret < 500ms).
   - Key flows as Mermaid sequence diagrams: dream→number, merit checkout, runner dispatch + proof, payment webhook.
3) docs/07-Engineering-Handbook.md — how we work:
   - Local setup (Node is PORTABLE here: prepend C:\Users\keplor22J\nodejs\node-v24.17.0-win-x64 to PATH), then run/build/dev commands.
   - Project structure & conventions (TS, Zod, pino, module boundaries, pure functions live in src/lib).
   - Git workflow (Conventional Commits, branch off main, never force-push, never commit secrets).
   - Testing strategy (unit-test pure engines + payment/order flows).
   - Env & secrets (.env / .env.example); security + PDPA checklist.
   - Deploy (swap @astrojs/node adapter for Vercel/Netlify/Cloudflare); runbook (health check, logs, common failures); scaling triggers (ref docs/05).
4) docs/08-Product-Overview.md — product/business:
   - Vision, positioning, personas (Thai users / Chinese tourists / global).
   - Funnel: Dream → Insight → Action → Ritual → Proof → Trust → Habit → Revenue.
   - Tiers & monetization (Free / Plus / Premium / Elite / marketplace), KPIs, roadmap (Phases 1–5), compliance summary.

== STYLE & RULES ==
- Ground every claim in the repo. If a real-world fact is needed (law, pricing, exact วันพระ dates), write "⚠️ VERIFY" — do not guess.
- Each doc starts with: title, one-line purpose, Status, Last-updated (today), Table of Contents.
- Mermaid for ERD/sequence/flow diagrams. Keep user-facing copy Thai-first.
- Work in small reviewable steps: show a short plan + the file list, get my "go", then write.
- When done: update the docs index in README.md and commit with `docs: …` (Conventional Commits). Never commit secrets.

== FIRST REPLY ==
(a) your understanding of the system, (b) the exact files you'll create/update, (c) anything you must mark ⚠️ VERIFY. Then wait for my "go".
```
