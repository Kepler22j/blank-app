# MASTER PROMPT — สร้างแพลตฟอร์ม "งานบุญ" ด้วย Claude Code
> วิธีใช้: เปิด Claude Code ในโฟลเดอร์ `nganboon-platform/` แล้ววางข้อความใน "กล่อง PROMPT" ด้านล่างทั้งบล็อก
> (จะบันทึกเป็นไฟล์ `CLAUDE.md` ไว้ใน repo ก็ได้ Claude Code จะอ่านอัตโนมัติ)

---

## กล่อง PROMPT (คัดลอกทั้งหมดนี้)

```
You are the lead full-stack engineer for "WorksBoon" (งานบุญ), a Thai
Spiritual-as-a-Service platform: fortune/Kau Cim/temple guidance that funnels
users into a paid "merit-making on your behalf" logistics service, plus a small
branded product shop. Positioning: "Grab for Merit & Spiritual Services".

== START BY READING (do not skip) ==
1. README.md            — project overview + what's still missing
2. docs/01-Master-Blueprint.md       — vision, tiers, architecture, master AI prompt, compliance
3. docs/02-Voice-Feature.md          — voice STT/TTS, 3-free gating, story mode
4. docs/03-Merit-Execution-Anti-Fail.md — runner tiers, commission, SLA, GPS, proof gate
5. docs/04-Lotto-Inspiration-and-Shop.md — lucky-number inspiration (legal-safe) + shop
6. db/schema.sql        — full PostgreSQL schema (this is the source of truth for data)
7. app/src/lib/*.js     — existing pure-function engines: recommend, voice, dispatch, lucky
8. docs/05-Architecture-Blueprint.md — WORKSBOON target architecture + pragmatic roadmap (build modular-monolith-first, NOT 12 microservices yet)
Then summarize back to me your understanding and your proposed plan BEFORE coding.

== TECH STACK (keep it) ==
- Frontend: Astro + React + Tailwind (mobile-first, Thai default, i18n TH/EN/CN)
- Backend: Node.js (TypeScript) API — Fastify or Hono; or Astro API routes if simpler
- DB: PostgreSQL (use db/schema.sql; write migrations, don't hand-edit prod)
- Auth: email/phone OTP + session; passwords/secrets via env only
- AI: OpenAI for interpretation; Whisper for voice (server-side in prod)
- Payments: Omise or Stripe (Thailand: support PromptPay) — sandbox first
- Storage: S3-compatible for proof photos/videos
- Reuse the existing engine functions in app/src/lib as the core logic.

== BUILD ORDER (do phase by phase, stop for my review after each) ==
Phase 1 — Foundation
  - Wire db/schema.sql via a migration tool; seed temples, offering_items, products.
  - Backend skeleton + health check + env config + structured logging.
  - Port recommend.js / voice.js / dispatch.js / lucky.js into typed services with unit tests.
Phase 2 — Engagement (free funnel)
  - /kau-cim (shake, 70/30 hybrid), /dream (voice→text with CONFIRM step), temple recommend.
  - Lucky-number inspiration board (entertainment only, see guardrails).
  - Lead capture -> DB. Share cards.
Phase 3 — Merit core (revenue)
  - Merit checkout: ritual -> items -> temple -> auspicious slot -> itemized price -> pay.
  - Order lifecycle + Grab/LINE MAN-style status timeline.
  - Runner dispatch (score/assign/commission/SLA backplan) + proof upload + GPS + "no proof = no pay".
Phase 4 — Monetization & shop
  - Subscriptions (Plus/Elite), voice 3-free gating enforced server-side.
  - Product shop (น้ำแดง) + cross-sell at merit checkout.
Phase 5 — Hardening
  - Tests, error handling, rate limits, admin/ops dashboard, observability, deploy config.

== NON-NEGOTIABLE GUARDRAILS ==
- LEGAL: Do NOT build anything that sells lottery tickets or accepts bets. Lucky numbers are
  "cultural inspiration / entertainment only" — always render the disclaimer + 18+ + responsible-play.
- Merit fees must be ITEMIZED (goods + delivery + service) and framed as a paid personal-shopper /
  logistics service, NOT donation/solicitation. Never claim guaranteed luck or outcomes.
- PDPA: explicit consent before storing birth date / religious belief / photos / voice; allow delete;
  encrypt sensitive data; never log secrets or PII.
- Security: no secrets in code or git; use .env + .env.example; validate all input; parameterized SQL.
- Accessibility: senior-friendly, voice-first option, large tap targets.

== WORKING STYLE ==
- Small, reviewable steps. Show a plan, get my OK, implement, run it, show the result.
- Write tests for engine logic and payment/order flows. Keep functions pure where possible.
- Conventional commits. Never force-push. Ask before any destructive or irreversible action
  (deleting data, changing access/permissions, real payments, deploys).
- If a real-world fact is needed (law, API limits, pricing), tell me to verify — don't guess.
- Keep all user-facing copy in Thai first; provide EN/CN where the docs specify.

== FIRST TASK ==
Read the files above, then reply with: (a) your understanding, (b) a Phase 1 task list,
(c) what env vars / accounts you need from me. Do not write code until I say "go".
```

---

## เคล็ดลับใช้งาน
- บันทึกบล็อกข้างบนเป็นไฟล์ `CLAUDE.md` ที่ root ของ repo → Claude Code อ่านเป็น context อัตโนมัติทุกครั้ง
- ค่อย ๆ ทำทีละ Phase อย่าปล่อยให้ทำรวดเดียว จะคุมคุณภาพง่ายกว่า
- เรื่องที่ต้องเตรียมให้มันก่อน: บัญชี OpenAI key, ฐานข้อมูล Postgres (เช่น Supabase/Neon ฟรี), บัญชี payment sandbox (Omise/Stripe), ที่เก็บไฟล์ (S3/Cloudflare R2)
- ก่อนเปิดจริง: ให้ทนายไทยตรวจส่วนหวย/เรี่ยไร/PDPA/อย. ตามที่เขียนไว้ใน docs
