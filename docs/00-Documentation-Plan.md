# 00 — Documentation Plan (เราควรมีเอกสารอะไรบ้าง)
> ดัชนีเอกสารของโปรเจกต์ WorksBoon / งานบุญ — บอกว่าควรมีเอกสารอะไร แต่ละอันไว้ทำอะไร
> ใครอ่าน ลำดับความสำคัญ และอันไหนมีแล้ว/ยังต้องทำ
> หลักการ: **MVP ต้อง lean** — ทำเฉพาะที่ใช้จริง อย่าทำเอกสารเยอะจนไม่มีเวลาสร้างของ

---

## สรุปคำแนะนำ (อ่านอันเดียวจบ)

- **ทำเลย (Tier 1):** README, 01 Business, 05 Architecture, **09 Compliance/Legal** ⭐(ยังไม่มี — สำคัญสุดสำหรับธุรกิจนี้), schema.sql, CLAUDE.md
- **ทำต่อ (Tier 2):** 06 Project-Design, 07 Engineering-Handbook, 08 Product-Overview, **10 Ops Runbook** ⭐(proof standard + runner SOP), specs 02–04
- **ไว้ทีหลัง (Tier 3):** API Reference, Test Plan, Privacy Policy/ToS (ต้องทนาย), Pitch deck, CHANGELOG
- **จุดที่แผน 06–08 ยังขาด → ผมแนะนำเพิ่ม 2 ตัว:** `09 Compliance` กับ `10 Ops Runbook` เพราะธุรกิจนี้ "เป็น/ตาย" ที่กฎหมายและความเชื่อใจ ไม่ใช่โค้ด

---

## Tier 1 — ต้องมี (core, อัปเดตเสมอ)

| Doc | ไว้ทำอะไร | ใครอ่าน | สถานะ |
|-----|-----------|---------|-------|
| `README.md` | โปรเจกต์คืออะไร, รันยังไง, สถานะ | ทุกคน/dev ใหม่ | ✅ มี |
| `docs/01-Master-Blueprint` | วิสัยทัศน์, positioning, tiers, monetization, master AI prompt | founder/นักลงทุน | ✅ มี |
| `docs/05-Architecture` | system design, services, data flow, tech stack | engineer | ✅ มี |
| `db/schema.sql` | โครงฐานข้อมูล = source of truth (โค้ด ไม่ใช่เอกสาร) | engineer | ✅ มี |
| `CLAUDE.md` | context ให้ AI agent ทำงานต่อ | Claude Code | ✅ มี |
| `docs/09-Compliance-Legal` ⭐ | PDPA, พ.ร.บ.พนัน(หวย=คอนเทนต์), เรี่ยไร(itemize ไม่ใช่บริจาค), responsible-play, อย.(น้ำแดง), wording ที่ห้าม/ใช้ได้ | founder/ทนาย/dev | ❌ **ยังไม่มี — ทำก่อน** |

## Tier 2 — ควรมีเร็ว ๆ นี้

| Doc | ไว้ทำอะไร | สถานะ |
|-----|-----------|-------|
| `docs/06-Project-Design` | ขอบเขต, phases/milestones, decisions (ADR-lite: ทำไมเลือกอะไร) | ⏳ planned |
| `docs/07-Engineering-Handbook` | setup, env vars, โครงโค้ด, convention, test, deploy, branch/commit | ⏳ planned |
| `docs/08-Product-Overview` | ฟีเจอร์, user flows, tiers/ราคา, UX copy (TH/EN/CN) | ⏳ planned |
| `docs/10-Ops-Runbook` ⭐ | **Proof standard** (รูป/วิดีโอแบบไหนผ่าน), **runner SOP**, ฤกษ์/queue, refund, fallback ตอน fail | ❌ ยังไม่มี — แนะนำเพิ่ม |
| `docs/02-Voice-Feature` | สเปกเสียง (STT/TTS, 3 ฟรี, story mode) | ✅ มี |
| `docs/03-Merit-Execution-Anti-Fail` | runner tier, commission, SLA, GPS, proof gate | ✅ มี |
| `docs/04-Lotto-Inspiration-and-Shop` | เลขแรงบันดาลใจ (legal-safe) + ร้านน้ำแดง | ✅ มี |

## Tier 3 — ไว้ทีหลัง (อย่าเพิ่งทำตอน MVP)

| Doc | ไว้ทำอะไร | เมื่อไรค่อยทำ |
|-----|-----------|--------------|
| `docs/11-API-Reference` | endpoint, request/response, auth | เมื่อ backend จริงเริ่มนิ่ง |
| `docs/12-Test-Plan` | กลยุทธ์เทสต์, coverage เป้าหมาย | ก่อนมีผู้ใช้จริง |
| `legal/Privacy-Policy` + `legal/ToS` | นโยบายผู้ใช้ (ต้องทนายตรวจ) | ก่อนเปิดรับผู้ใช้จริง |
| `docs/Pitch-Deck` (.pptx) | สำหรับนักลงทุน/พาร์ทเนอร์วัด | เมื่อจะระดมทุน/หาพาร์ทเนอร์ |
| `CHANGELOG.md` / `CONTRIBUTING.md` | ประวัติเวอร์ชัน / กติกาคนร่วมโค้ด | เมื่อมีทีม |

---

## โครงเอกสารที่แนะนำ (final set)

```
README.md
CLAUDE.md
docs/
  00-Documentation-Plan.md   (ไฟล์นี้ — ดัชนี)
  01-Master-Blueprint.md     ✅ business/vision
  02-Voice-Feature.md        ✅ spec
  03-Merit-Execution-Anti-Fail.md ✅ spec
  04-Lotto-Inspiration-and-Shop.md ✅ spec
  05-Architecture.md         ✅ system design
  06-Project-Design.md       ⏳ scope + phases + decisions
  07-Engineering-Handbook.md ⏳ how to build/run/deploy
  08-Product-Overview.md     ⏳ features + flows + pricing + copy
  09-Compliance-Legal.md     ⭐ ต้องทำก่อน (กฎหมาย/PDPA/responsible-play)
  10-Ops-Runbook.md          ⭐ proof standard + runner SOP + refund/fallback
  _prompts/                  prompts สำหรับ generate docs ด้วย AI
db/schema.sql                source of truth ของข้อมูล
```

---

## ลำดับลงมือ (ถ้าถามว่า "ทำอันไหนก่อน")

1. **09 Compliance-Legal** — เพราะถ้า framing ผิด (หวย/เรี่ยไร/การันตี) เจ็บหนักกว่าโค้ดพัง
2. **10 Ops-Runbook (proof standard)** — หัวใจความเชื่อใจ + ใช้คุม runner ตั้งแต่ pilot
3. **08 Product-Overview** — ให้ทีม/ตัวเองเห็นภาพฟีเจอร์ + ราคา ตรงกัน
4. **07 Engineering-Handbook** — พอเริ่มมีคนช่วยโค้ด
5. **06 Project-Design** — บันทึก decision ไว้กันลืมว่าทำไมเลือกอะไร

> เกณฑ์ตัดสิน: เอกสารที่ "ลดความเสี่ยงเป็น/ตาย" หรือ "คนหลายคนต้องอ่านให้ตรงกัน" = ทำ
> เอกสารที่ "เขียนแล้วไม่มีใครเปิดอีก" = ข้าม. MVP ชนะที่ execution ไม่ใช่จำนวนเอกสาร

---
*แนวทางภายใน ไม่ใช่คำปรึกษากฎหมาย — เอกสาร 09 และนโยบายผู้ใช้ต้องให้ทนายไทยตรวจก่อนเปิดบริการจริง*
