# 11 — Backend & Scaling Architecture
> web + queue + worker + cache + idempotency — สำหรับ AI + commerce + logistics
> ⚠️ อ่าน "เมื่อไรค่อยทำ" ก่อน — อย่าสร้างทั้งหมดนี้ตอน MVP

---

## ⛔ Reality check (อ่านก่อน — สำคัญ)

สถาปัตยกรรมนี้ **ถูกต้องสำหรับตอนมีโหลดจริง** แต่ **ยังไม่ต้องสร้างทั้งหมดใน Phase 0–1**

- Phase 0 (10–20 ออเดอร์ manual): ไม่ต้องมี Redis/queue/worker เลย — แค่ API + DB + ทำมือ
- เพิ่ม **idempotency key** ตั้งแต่วันแรกที่มี "ปุ่มจ่ายเงิน/สร้างออเดอร์" (อันนี้คุ้มทันที กันออเดอร์ซ้ำ)
- เพิ่ม **queue + worker** เมื่อ: งาน AI/รูป/โลจิสติกส์เริ่มทำให้ request ช้า > 1–2 วิ หรือมีออเดอร์พร้อมกันหลายรายการ
- เพิ่ม **Redis cache** เมื่อ: query วัด/ฤกษ์/สัญลักษณ์ฝัน ซ้ำ ๆ จนเป็นภาระ DB

> กฎ: เพิ่ม component เมื่อมี "อาการ" ไม่ใช่เพิ่มเพราะกลัวล่วงหน้า — over-engineer = ช้าและแพง

---

## หลักการที่ถูกต้อง (ยึดไว้)

- งานหนักห้ามอยู่ใน request → ตอบ user เร็ว แล้วประมวลผลทีหลัง
- AI (ฝัน/เซียมซี่), โลจิสติกส์, gen รูป, proof → เข้า **queue → worker**
- cache ของกึ่งคงที่: temples, rituals, dream symbols
- **idempotency** สำหรับทุก action ที่จ่ายเงิน/ลบไม่ได้ → 1 tap = 1 order
- rate limit + validation กัน spam/bad input
- log ทุก failure + retry

---

## สถาปัตยกรรม (target)

```
[Astro frontend]  --- เก็บ input, โชว์ UI, poll สถานะ
       |
   [API server]   --- validate, สร้าง order (เร็ว), ตอบทันที
       |   \
       |    \--> [Cache: Redis]   temples / rituals / dream symbols
       |
   [Queue: Redis/BullMQ]  --- เก็บงานหนักอย่างปลอดภัย
       |
   [Workers]      --- AI · logistics(Grab/LINE MAN) · proof · notify
       |              + retry + dead-letter
       |
   [PostgreSQL]   --- orders, users, results, status logs, idempotency
       |
   [Object storage/CDN]  --- proof photo/video, share cards
```

| Layer | หน้าที่ |
|-------|---------|
| Astro frontend | โชว์ UI + เก็บ input + poll/รับ push สถานะ |
| API server | validate, สร้าง order, ตอบเร็ว (ไม่ทำงานหนัก) |
| Queue | พักงานหนักอย่างปลอดภัย |
| Worker | AI, โลจิสติกส์, proof, แจ้งเตือน (+ retry/DLQ) |
| DB | orders, users, results, logs, idempotency |
| Cache | temple/ritual/dream ที่ใช้ซ้ำ |
| CDN | static + share cards |

**คำเตือนหลัก:** อย่าเอา dream interpretation + temple lookup + proof gen + order dispatch ไว้ใน endpoint เดียว = bottleneck + crash ง่ายตอนโหลดสูง

---

## Folder structure (backend)

```
app/                      Astro (frontend + thin API routes)
  src/pages/api/          /api/leads, /api/orders, /api/kauchim (validate+enqueue เท่านั้น)
  src/lib/                recommend.js voice.js dispatch.js lucky.js (pure logic)
server/                   (เมื่อแยก service จริง)
  src/
    api/                  routes + validation (zod) + rate-limit
    services/             order, prediction, dispatch, payment, media
    queue/                producers (enqueue) + connection
    workers/              ai.worker, logistics.worker, proof.worker, notify.worker
    db/                   migrations, queries, client
    cache/                redis client + cache helpers
    lib/                  idempotency, logger, errors, config(env)
  tests/
```

---

## API routes (MVP → scale)

| Method | Route | ทำอะไร | หมายเหตุ |
|--------|-------|--------|----------|
| POST | `/api/leads` | เก็บลีดจากฟอร์ม → DB | slice แรกที่ควรทำให้เสร็จ |
| POST | `/api/kauchim` | เขย่า → ผล (เร็ว, sync ได้) | logic เบา ไม่ต้อง queue |
| POST | `/api/dream` | ฝัน→เลข; ถ้าใช้ AI หนัก → enqueue | ตอบ jobId, poll ผล |
| POST | `/api/orders` | สร้างออเดอร์ทำบุญ | **ต้องมี idempotency key** |
| GET | `/api/orders/:id` | สถานะ + timeline | poll |
| POST | `/api/orders/:id/proof` | worker/แอดมินอัปโหลด proof | gate ก่อนจ่ายค่าคอม |
| GET | `/api/temples?intent=` | แนะนำวัด (cache) | pagination |
| POST | `/api/payments/webhook` | callback จาก gateway | **idempotent** |

---

## Idempotency (ทำตั้งแต่แรกสำหรับ order/payment)

- frontend ส่ง `Idempotency-Key` (uuid) ต่อ 1 การกด
- server: ถ้า key เคยมี → คืนผลเดิม (ไม่สร้างซ้ำ)
- schema เพิ่ม:

```sql
CREATE TABLE IF NOT EXISTS idempotency_keys (
  key          TEXT PRIMARY KEY,
  user_id      UUID REFERENCES users(id) ON DELETE SET NULL,
  scope        TEXT NOT NULL,         -- 'order' | 'payment'
  response     JSONB,                 -- cached result to replay
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

## Jobs / dead-letter (เมื่อมี queue)

```sql
CREATE TABLE IF NOT EXISTS jobs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type        TEXT NOT NULL,          -- 'ai' | 'logistics' | 'proof' | 'notify'
  payload     JSONB NOT NULL,
  status      TEXT NOT NULL DEFAULT 'pending', -- pending|processing|completed|failed|dead
  attempts    INT NOT NULL DEFAULT 0,
  last_error  TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

---

## What to add (ตามคำแนะนำ — เห็นด้วย)

idempotency keys · dead-letter/retry · Redis queue+cache · pagination (orders/logs) ·
CDN (static + share cards) · fallback status page เมื่อ AI/โลจิสติกส์ล่ม

## Best next step (ลำดับลงมือ)

1. `POST /api/leads → Postgres` (slice แรก — เห็น row จริงลง DB)
2. `POST /api/orders` + **idempotency key**
3. แยก worker เมื่อ AI/โลจิสติกส์เริ่มหน่วง request
4. ใส่ Redis cache เมื่อ query วัด/ฤกษ์ซ้ำเยอะ
5. status tracking + fallback page

---
*สถาปัตยกรรมเป้าหมาย — เริ่มเล็กก่อน เพิ่มเมื่อมีอาการจริง*
