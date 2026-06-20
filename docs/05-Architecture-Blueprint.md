# WorksBoon (งานบุญ) — Architecture Blueprint

**Spiritual AI + Ritual Execution + Proof-Based Trust Platform**

> Core formula: **AI creates Emotion → Operations create Trust → Proof creates Revenue → Infrastructure enables Scale**

> ⚠️ **Status: NORTH-STAR / TARGET — not yet built.** Today the repo is a static
> Astro frontend prototype (Phase 1 voice funnel committed). This document
> captures the *full* target architecture **and** the pragmatic path to reach it
> without over-building before there is revenue. Read §2–§4 before writing backend code.

---

## 1. Target architecture (from the WORKSBOON diagram)

**User segments:** Thai users · Chinese tourists · Global users

**Channels:** Web (Astro+React) · Mobile web · LINE OA · Facebook · Instagram · TikTok · WeChat Mini Program · API partners

**Frontend (Astro + React):** Dream/Kau Chim · AI Guidance · Ritual Marketplace · Merit Bundles · Subscription · Proof Tracking · User Dashboard

**API Gateway & BFF:** Auth · Rate limiting · Request validation · Routing · Localization (TH/EN/ZH)

**Core services (target = microservices):** User · AI · Order · Payment · Token · Subscription · Ritual · Batch · Worker · Proof · Notification · Analytics

**Distributed processing — RabbitMQ:** queues `order.created`, `payment.completed`, `batch.scheduled`, `proof.uploaded`, `notification.send`, `subscription.renewal`, `analytics.events` · durable queues · DLQ · retry/backoff · HA cluster

**Workflow orchestration — Apache Airflow:** DAGs `BatchExecution` (09:00 / 14:00), `SubscriptionRenewal`, `ProofReprocess`, `DailyAnalytics`, `Notification`, `MediaCleanup`

**Observability — ELK:** Elasticsearch + Logstash + Kibana; logs (API/error/queue/worker/upload/payment/system); dashboards (error/queue/worker/conversion/infra)

**Operations platform:** core-staff dashboard · worker assignment · temple routing · inventory tracking · SOP validation · QA/QC

**Proof engine (Trust-by-Proof):** capture photo → capture video → GPS validation → timestamp → QR/order-id check → fraud detection → upload to S3 → proof ready

**Storage & CDN:** Amazon S3 → CloudFront · lifecycle: full video 7 days, compressed 30 days

**Reliability / failure handling:** alerting P1–P4 (Email/LINE/Slack) · self-healing (ELK detect → Airflow reprocess → exponential backoff → support escalation) · AWS infra (ECS / RDS Postgres / ElastiCache Redis / S3 / CloudFront) · auto-remediation (Lambda)

**KPIs:** availability 99.9% · proof success >95% · queue >99% · upload >98% · MTTR <30min · batch >95% · alert <10min

**Security & compliance:** TLS 1.3 · encryption at rest · GDPR/PDPA ready · least-privilege access

**Legal/ethical guardrails:** no guarantee claims · symbolic guidance · no gambling terms · e-commerce positioning

**Cost optimization:** media lifecycle · AI response caching · auto-scaling · reserved instances

---

## 2. Reality check (today)

- Repo = static Astro frontend prototype: 4 pure engines + 2 pages + JSON seed; Phase 1 voice funnel committed (`03161c5`).
- **Missing:** backend, API, DB, queue, Airflow, ELK, AWS, payments, auth, storage, admin/worker app.
- **Environment:** Node.js NOT installed on the dev machine; no Postgres; no cloud accounts.
- **Business:** pre-validation — **no orders sold yet** (README itself says do Phase 0 = sell 10–20 manual orders first).

## 3. The honest engineering call

Building the full diagram now (12 services + RabbitMQ + Airflow + ELK + AWS) before the first paid order is the classic over-build trap. The diagram's own logic agrees: *Operations create Trust* and *Infrastructure enables Scale* only matter **after** *Proof creates Revenue*.

**Decision: keep the diagram as the 12-month north-star, but implement as a MODULAR MONOLITH first** — one deployable app whose internal modules use the *same boundaries* as the target services, so they can later be split out with minimal rework. Add heavy infra only when load forces it.

Right-sizing notes:
- **One language: Node/TypeScript** (reuse existing `app/src/lib` engines). Drop the Node-*and*-FastAPI split.
- **Postgres only** to start (schema.sql already exists). Defer Redis/ElastiCache.
- **No RabbitMQ/Airflow yet** — a cron job + transactional DB writes cover early batching.
- **No ELK yet** — structured logs + a managed log viewer are enough early.
- **The one piece worth doing early:** presigned-URL media upload **straight to S3** (never stream proof media through the app server).

## 4. Pragmatic phased roadmap (grand arch → reality)

| Phase | Build | Infra added | Graduate when |
|------|-------|-------------|---------------|
| **1 — Engagement** ✅ done | Frontend voice funnel: dream/kau cim + TTS | none | (validate engagement) |
| **2 — Thin backend** | 1 app (Astro API routes *or* Fastify/Hono) + Postgres. Modules = folders: user, order, payment, proof, notification. Persist leads/orders/predictions (replace console.log + localStorage). Phone OTP auth. Payment sandbox (Omise/Stripe + PromptPay). Presigned-URL proof upload → S3. | Postgres, S3 | first paid orders flowing |
| **3 — Operations** | Mobile-first admin/worker dashboard (assign → capture proof → change status, ≤3 taps). Batch via `node-cron`. Order status timeline. | — | manual ops can't keep up |
| **4 — Scale-out** | Split hot modules into services; RabbitMQ for async (`order.created`, `proof.uploaded`); Airflow for DAGs/batch; ELK for logs; Redis. | RabbitMQ, Airflow, ELK, Redis, ECS | sustained load / team growth |
| **5 — Hardening** | KPIs, P1–P4 alerting, auto-remediation (Lambda), cost optimization, DR. | CloudWatch/SNS | pre/post real scale |

**Trigger to graduate monolith → microservices:** sustained load, a module needing independent scaling, or a growing team — *not before*.

## 5. Next concrete step (Phase 2, one vertical slice)

Stand up a thin backend for **ONE flow end-to-end**: lead/order capture → Postgres, plus presigned-URL proof upload → S3. This is the first real step toward the north-star and unblocks validation.

**Prerequisites needed from the founder:**
1. Install Node LTS — `winget install OpenJS.NodeJS.LTS`
2. A Postgres connection URL (Supabase / Neon free tier)
3. Decide: **Astro API routes** (simplest, one app) vs **Fastify/Hono** (cleaner if it grows)
4. Later: Omise/Stripe sandbox keys, an AWS S3 bucket (or Cloudflare R2)

---
*This is a technical plan, not legal/financial advice. Have a Thai lawyer review the lottery-adjacent, solicitation, PDPA, and FDA (น้ำแดง) aspects before launch, per docs/01.*
