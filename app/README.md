# มูแอนด์บุญ — Astro Validation Landing

ต้นแบบเว็บ (MVP) สำหรับ **ทดสอบตลาด (Phase 0)**: เขย่าเซียมซี่เล่นได้จริง (hybrid 70% สุ่ม + 30% ส่วนตัว),
แนะนำวัดตาม intent, ทำนายเป็นเลข, และฟอร์มเก็บลีดสำหรับบริการ "ทำบุญแทน".

> เป้าหมายของไฟล์ชุดนี้: **พิสูจน์ว่ามีคนสนใจ/ลงชื่อจริงก่อนลงทุน backend เต็ม**

## รันยังไง
```bash
npm install
npm run dev      # เปิด http://localhost:4321
npm run build    # สร้าง static ใน ./dist (เอาขึ้น Netlify/Vercel/Cloudflare ได้เลย)
```
ต้องมี Node.js 18+.

## โครงสร้าง
```
src/
  data/temples.json   # ชุดข้อมูลวัด + intent + เหตุผล (แก้ได้อิสระ)
  lib/recommend.js    # logic: recommendTemple, generateKauCim, luckyNumbers, confidence
  lib/lucky.js        # เลขแรงบันดาลใจ (สถิติ+ข่าว+ทะเบียน+คนดัง) + disclaimer/responsible-play
  lib/dispatch.js     # runner: score/assign/commission/SLA schedule/GPS/proof gate
  lib/voice.js        # เสียง: STT (Web Speech API) + TTS + กั้นโควต้า 3 ฟรี + dream->number
  pages/index.astro   # หน้าแรก: hero, เซียมซี่, อ่านให้ฟัง, แนะนำวัด, 4 บริการ, ฟอร์มลีด
  pages/dream.astro   # เล่าฝันด้วยเสียง + ทวนยืนยัน + 3 ฟรี -> paywall
```

## สิ่งที่ต้องต่อเอง (TODO ก่อนใช้จริง)
- **เก็บลีดจริง**: ใน `index.astro` ส่วน `leadForm` ตอนนี้แค่ `console.log` →
  เปลี่ยนเป็น POST ไป Google Form / Airtable / LINE Notify / `/api/lead`
- **Tailwind**: ตอนนี้ใช้ Play CDN (`cdn.tailwindcss.com`) เพื่อให้ติดตั้งง่าย —
  ตอนขึ้น production ควรเปลี่ยนเป็น `@astrojs/tailwind` (build จริง ไฟล์เล็กกว่า)
- **เนื้อหาเซียมซี่**: เพิ่มชุดคำทำนาย (VERSES) และจำนวนใบเซียมซี่ให้ครบตามตำราที่ต้องการ
- **กฎหมาย**: ตรวจ copy เรื่อง "บริการรับจ้างจัดซื้อ+จัดส่ง" กับทนายก่อนเปิดรับเงินจริง

## หมายเหตุจริยธรรม/กฎหมาย (สำคัญ)
- กรอบคำพูดทั้งหมดเป็น "แนวทาง/กำลังใจ" — ไม่การันตีโชคลาภ ไม่เชื่อมการพนัน
- ฟอร์มมี checkbox consent ตาม PDPA
- บริการทำบุญวางเป็น personal-shopper + logistics (itemize ค่าใช้จ่าย) ไม่ใช่รับบริจาค
