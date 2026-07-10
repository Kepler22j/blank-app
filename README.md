# งานบุญ (WorksBoon) — Spiritual-as-a-Service Platform
**"Grab for Merit & Spiritual Services"** · ขับเคลื่อนด้วย AI · วัฒนธรรมไทย
🌐 **worksboon.com** (หลัก) · **งานบุญ.com** (ภาษาไทย → redirect ไป worksboon.com)

ดูดวง–เซียมซี่–แนะนำวัด เพื่อดึงคน → **ทำบุญแทน + proof จริง** เป็นรายได้หลัก → ต่อยอดสินค้า/subscription

---

## 🏷️ Multi-brand — 1 repo, 2 แบรนด์ (อ่านก่อนสับสน)

โปรเจกต์นี้คือ **โค้ดชุดเดียว** ที่ re-skin ตามโดเมนอัตโนมัติ — **ไม่แยก repo ตามโดเมน**

| โดเมน | แบรนด์ | จุดเน้น |
|-------|--------|---------|
| `fundee.com` · `ฝันดี.com` | **ฝันดี (Fundee)** | สาย content/ดูดวง–ฝัน–เซียมซี่ |
| `nganboon.com` · `worksboon.com` · `งานบุญ.com` | **งานบุญ (WorksBoon)** | สาย marketplace/ทำบุญแทน |

- การเลือกแบรนด์ทำที่ `app/src/lib/brands.js` → `getBrand(hostname)` (มี unit tests)
- ทุกโดเมน **ชี้มาที่ deployment เดียวกัน** ใช้ engine / API / DB ชุดเดียว (zero code duplication)
- ⚠️ **อย่าสร้าง repo แยก** `fundee.com` กับ `nganboon.com` — จะทำให้โค้ดซ้ำ ต้องแก้ 2 ที่ และพังหลัก shared-core
- repo เดียวที่ใช้: **`nganboon-platform`** (โฟลเดอร์/repo กลาง ไม่ผูกกับโดเมนใดโดเมนหนึ่ง)

---

## โครงสร้างโปรเจกต์
```
nganboon-platform/
├── docs/                         เอกสารธุรกิจ + สเปก (ไทย/อังกฤษ/จีน)
│   ├── 01-Master-Blueprint.md    วิสัยทัศน์ · pro/con · tiers · architecture · master prompt · compliance
│   ├── 02-Voice-Feature.md       พูด→ข้อความ · ทวนยืนยัน · 3 ฟรี→สมัคร · อ่านให้ฟัง · โหมดนิทาน
│   ├── 03-Merit-Execution-Anti-Fail.md  runner tiers · commission · SLA 9:09 · GPS+proof gate
│   └── 04-Lotto-Inspiration-and-Shop.md เลขแรงบันดาลใจ (legal-safe) · ร้านน้ำแดงแบรนด์เรา
├── db/
│   └── schema.sql                PostgreSQL 14+ (13 ตาราง) — ผ่าน parser จริง
└── app/                          Astro frontend (รันได้จริง)
    ├── src/data/temples.json
    ├── src/lib/recommend.js      แนะนำวัด + เขย่าเซียมซี่ (hybrid 70/30)
    ├── src/lib/voice.js          STT/TTS + กั้นโควต้า 3 ฟรี + dream→number
    ├── src/lib/dispatch.js       runner score/assign/commission/SLA/GPS/proof
    ├── src/lib/lucky.js          เลขแรงบันดาลใจ + disclaimer + responsible-play
    ├── src/pages/index.astro     หน้าแรก: เซียมซี่ · อ่านให้ฟัง · แนะนำวัด · ลีด
    └── src/pages/dream.astro     เล่าฝันด้วยเสียง + ทวนยืนยัน + paywall
```

## รันแอป
```bash
cd app
npm install
npm run dev      # http://localhost:4321
```

## โหลด schema
```bash
psql "$DATABASE_URL" -f db/schema.sql
```

---

## ✅ สถานะ: พร้อมอะไร / ❌ ยังขาดอะไร (อ่านก่อน)

**พร้อมแล้ว (เก็บเป็นโปรเจกต์/เวอร์ชันได้):**
- คอนเซปต์ธุรกิจ + tiers + monetization ครบ
- Frontend prototype รันได้ (เซียมซี่ · เสียง · แนะนำวัด)
- DB schema 13 ตาราง ผ่านการตรวจ syntax จริง
- Engine logic 4 ตัว ทดสอบด้วย Node ผ่าน

**❌ ยังขาด ก่อน "launch จริง" (ไม่ใช่ตัวบล็อกการสร้าง repo):**
1. **Backend/API จริง** — ตอนนี้ logic เป็น client-side; ต้องมี API + auth
2. **Payment gateway** (Omise/Stripe/PromptPay) — ยังไม่เชื่อม
3. **เก็บลีด/ออเดอร์จริง** — ฟอร์มยัง console.log ต้องต่อ backend
4. **Unit economics sheet** — กำไรต่อออเดอร์จริง + break-even
5. **กฎหมาย** — ทนายตรวจ เรี่ยไร/พนัน/PDPA/อย.(น้ำแดง)
6. **คนวิ่งบุญจริง + proof SOP** — ทดสอบ manual 10–20 ออเดอร์
7. **Astro build verification** บนเครื่องจริง (sandbox ติดตั้ง dep ช้า)

> เริ่มที่ **Phase 0: ขาย manual 10–20 ออเดอร์** ก่อนลงทุนโค้ดหนัก (ดู docs/01)

---
*เอกสารแนวทางธุรกิจ/เทคนิค ไม่ใช่คำปรึกษากฎหมาย/การเงิน — ปรึกษาทนายและนักบัญชีไทยก่อนเปิดบริการ*
