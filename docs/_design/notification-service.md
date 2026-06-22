# Notification Service (LINE OA / SMS / Email) — Phase 3 design

> **Status: DESIGN ONLY (not built).** Powers the daily spiritual-occasion push:
> *วันสำคัญ → ยิงข้อความหา user → แนะนำวัด/พิธี/สินค้า + อ่านออกเสียง → ทำบุญผ่านปฏิทิน.*
> Prereqs: LINE OA + Messaging API channel token, an SMS/email provider, Postgres (live), a scheduler.

## Flow
```mermaid
sequenceDiagram
  participant Cron as Scheduler (node-cron, ~07:00 daily)
  participant NS as Notification Service
  participant CAL as calendar.json
  participant DB as Postgres
  participant CH as LINE OA / SMS / Email
  participant U as User
  Cron->>NS: trigger daily
  NS->>CAL: today's event(s)
  NS->>DB: opted-in subscribers for event.audience (+ channel consent)
  loop each subscriber (idempotent per user+date+channel)
    NS->>DB: claim notification_log (UNIQUE user_id,event_date,channel)
    NS->>CH: push (event.push + deep link to /calendar or prefilled /merit)
    CH-->>U: message + 🔊 + CTA
    NS->>DB: mark sent
  end
```

## Channels (priority)
1. **LINE OA (primary)** — Messaging API push / Flex message. Richest + cheapest in Thailand.
2. **SMS** — fallback for non-LINE users (provider). Per-message cost → subscribers only.
3. **Email** — cheapest, lowest urgency.

## Data model (additions)
- `notification_consent` (or extend `subscriptions`): per-user, per-channel opt-in (`line`/`sms`/`email`), `opted_at`, `revoked_at`.
- `notification_log`: `id, user_id, event_date, event_key, channel, status, sent_at`, **`UNIQUE(user_id, event_date, channel)`** → idempotent; never double-send.
- Calendar event already carries: `audience` (tier), `channels`, `push` (message), `templeUrl`, `product` (cross-sell).

## Rules / guardrails
- **PDPA:** explicit opt-in before any marketing push; one-tap unsubscribe; store consent + timestamp.
- **Frequency cap:** ≤ 1 push/day; quiet hours (no sends 21:00–07:00).
- **Subscriber-gated** (Plus/Premium) = a paid perk + monetization, not spam to everyone.
- **Idempotent send** via the `notification_log` UNIQUE key (same pattern as our `idempotency_keys`) — a re-run never double-sends.
- **Deep link** straight to the in-app action so the push converts (not just informs).
- **Cross-sell:** candle-appropriate days surface `product` (เทียนแสงทิพย์) — ties the marketplace in.

## Phasing
- **Phase 3:** LINE OA push + node-cron + consent + `notification_log` (single instance).
- **Phase 4:** move scheduling/sending to a queue + worker; add SMS/email; distributed lock so multi-instance cron can't double-fire.
