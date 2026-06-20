// =====================================================================
// voice.js — speech-to-text (STT) + text-to-speech (TTS) + free-quota gate
// MVP uses the browser-native Web Speech API (free, no keys, supports th-TH
// in Chrome/Edge). Production should swap STT -> Whisper and TTS -> a premium
// voice (Azure TTS / ElevenLabs) for nicer "ASMR" story narration.
// =====================================================================

export const FREE_VOICE_USES = 3; // new users get 3 free speech-to-text uses

// ---- Quota gate (MVP: localStorage; production: voice_usage table) ----
function _key() { return 'mb_voice_stt_used'; }
export function voiceUsesLeft() {
  const used = parseInt(localStorage.getItem(_key()) || '0', 10);
  return Math.max(0, FREE_VOICE_USES - used);
}
export function canUseVoice() {
  // A real subscriber check would call the backend; MVP also honors a local flag.
  if (localStorage.getItem('mb_subscribed') === '1') return true;
  return voiceUsesLeft() > 0;
}
export function recordVoiceUse() {
  const used = parseInt(localStorage.getItem(_key()) || '0', 10) + 1;
  localStorage.setItem(_key(), String(used));
  return voiceUsesLeft();
}

// ---- Speech to text -----------------------------------------------------
// onResult(text), onError(reason). Returns a stop() handle, or null if unsupported.
export function listen(lang, onResult, onError) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { onError && onError('unsupported'); return null; }
  const rec = new SR();
  rec.lang = lang || 'th-TH';
  rec.interimResults = false;
  rec.maxAlternatives = 1;
  rec.onresult = (e) => onResult && onResult(e.results[0][0].transcript.trim());
  rec.onerror  = (e) => onError && onError(e.error || 'error');
  rec.start();
  return () => { try { rec.stop(); } catch (_) {} };
}

export function sttSupported() {
  return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
}

// ---- Text to speech (read results / stories aloud) ----------------------
export function speak(text, lang) {
  if (!('speechSynthesis' in window)) return false;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang || 'th-TH';
  u.rate = 0.95; u.pitch = 1.0;
  const voices = window.speechSynthesis.getVoices();
  const th = voices.find(v => /th/i.test(v.lang));
  if (th) u.voice = th;
  window.speechSynthesis.speak(u);
  return true;
}
export function stopSpeaking() {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
}

// ---- Thai dream -> number + meaning knowledge base ------------------------
// Cultural "เลขฝัน" associations, for entertainment/encouragement only.
// Each meaning is gentle, belief-based guidance — never a guarantee of luck.
// Expand from a proper ตำราทำนายฝัน / your temple's tradition over time.
export const DREAM_DB = {
  'งู':        { numbers: [5, 6, 56], meaning: 'เนื้อคู่หรือความรักกำลังเข้ามา ลองเปิดใจกับคนรอบตัว' },
  'น้ำท่วม':   { numbers: [2, 7, 79], meaning: 'การเปลี่ยนแปลงครั้งใหญ่ ปล่อยของเก่าเพื่อรับสิ่งใหม่' },
  'น้ำ':       { numbers: [2, 7, 27], meaning: 'อารมณ์และความรู้สึกกำลังไหลเวียน ดูแลใจให้ดี' },
  'ช้างเผือก': { numbers: [9, 1, 19], meaning: 'โอกาสหายากกำลังมา จับให้ทัน' },
  'ช้าง':      { numbers: [9, 1, 91], meaning: 'มีผู้ใหญ่คอยอุปถัมภ์ บารมีหนุนนำ' },
  'ปลา':       { numbers: [1, 4, 14], meaning: 'ความอุดมสมบูรณ์และโอกาสใหม่' },
  'พระพุทธรูป':{ numbers: [8, 9, 89], meaning: 'ศรัทธาเป็นเครื่องยึดเหนี่ยวจิตใจ' },
  'พระสงฆ์':   { numbers: [8, 9, 89], meaning: 'มีที่พึ่งทางใจ บุญหนุนนำ' },
  'พระเครื่อง':{ numbers: [8, 9, 89], meaning: 'เครื่องยึดเหนี่ยวใจให้มั่นคง' },
  'พระจันทร์': { numbers: [1, 0, 10], meaning: 'ความหวังและการได้พักใจ' },
  'พระอาทิตย์':{ numbers: [9, 0, 90], meaning: 'พลังและการเริ่มต้นวันใหม่' },
  'พระ':       { numbers: [8, 9, 89], meaning: 'ที่พึ่งทางใจ บุญหนุนนำ' },
  'เด็ก':      { numbers: [2, 3, 23], meaning: 'การเริ่มต้นใหม่และความรับผิดชอบ' },
  'ทารก':      { numbers: [1, 3, 13], meaning: 'ความคิดหรือโครงการใหม่กำลังก่อตัว' },
  'ไฟ':        { numbers: [4, 7, 47], meaning: 'พลังและอารมณ์แรงกล้า ระวังความใจร้อน' },
  'ทอง':       { numbers: [5, 9, 59], meaning: 'เห็นคุณค่าในตัวเอง มีโชคเล็ก ๆ' },
  'เงิน':      { numbers: [4, 5, 45], meaning: 'การเงินกำลังขยับ บริหารด้วยสติ' },
  'รถ':        { numbers: [3, 8, 38], meaning: 'การเดินทางและความก้าวหน้า' },
  'ฟัน':       { numbers: [2, 1, 21], meaning: 'ปล่อยวางสิ่งเก่าเพื่อเปิดทางสิ่งใหม่' },
  'แมว':       { numbers: [4, 6, 46], meaning: 'สัญชาตญาณดี เชื่อความรู้สึกของตัวเอง' },
  'หมา':       { numbers: [3, 4, 34], meaning: 'มีมิตรแท้และความซื่อสัตย์รายล้อม' },
  'ผี':        { numbers: [0, 4, 4],  meaning: 'ความกังวลที่ควรค่อย ๆ ปล่อยวาง' },
  'คนตาย':     { numbers: [0, 4, 40], meaning: 'การสิ้นสุดเพื่อเริ่มต้นใหม่ ไม่ใช่ลางร้าย' },
  'ตาย':       { numbers: [0, 4, 40], meaning: 'การสิ้นสุดเพื่อเริ่มต้นใหม่ ไม่ใช่ลางร้าย' },
  'แต่งงาน':   { numbers: [6, 9, 69], meaning: 'ความผูกพันหรือข้อตกลงใหม่กำลังมา' },
  'เลือด':     { numbers: [3, 5, 35], meaning: 'พลังชีวิตและเรื่องญาติพี่น้อง' },
  'เสือ':      { numbers: [3, 0, 30], meaning: 'อำนาจและความกล้า ระวังคู่แข่ง' },
  'พญานาค':    { numbers: [8, 9, 89], meaning: 'ศรัทธาและโชคก้อนใหญ่ตามความเชื่อ' },
  'มังกร':     { numbers: [8, 9, 89], meaning: 'บารมีและโชคใหญ่ตามความเชื่อ' },
  'นาค':       { numbers: [8, 9, 89], meaning: 'ศรัทธาและโชคตามความเชื่อ' },
  'จระเข้':    { numbers: [6, 7, 67], meaning: 'อุปสรรคที่ผ่านไปได้ด้วยความนิ่ง' },
  'เต่า':      { numbers: [0, 9, 9],  meaning: 'ความมั่นคงและอายุยืน ค่อย ๆ ไป' },
  'นก':        { numbers: [2, 5, 25], meaning: 'ข่าวดีกำลังบินมาหา' },
  'ไก่':       { numbers: [0, 8, 8],  meaning: 'ความขยันจะนำมาซึ่งผล' },
  'วัว':       { numbers: [0, 9, 9],  meaning: 'ความอดทนสร้างความมั่งคั่ง' },
  'ควาย':      { numbers: [0, 9, 9],  meaning: 'ความอดทนสร้างความมั่งคั่ง' },
  'ดอกไม้':    { numbers: [4, 5, 7],  meaning: 'ความรักและความสดใส' },
  'ต้นไม้':    { numbers: [2, 5, 25], meaning: 'การเติบโตอย่างมั่นคง' },
  'ภูเขา':     { numbers: [8, 9, 89], meaning: 'เป้าหมายใหญ่ ค่อย ๆ ปีนไป' },
  'ทะเล':      { numbers: [2, 7, 27], meaning: 'ใจกว้างเท่าทะเล โอกาสอยู่ไกลตัว' },
  'ฝนตก':      { numbers: [7, 8, 78], meaning: 'ชะล้างสิ่งเก่า โชคใหม่มาหลังฝน' },
  'ฝน':        { numbers: [7, 8, 78], meaning: 'ชะล้างสิ่งเก่า โชคใหม่หลังฝน' },
  'ดาว':       { numbers: [2, 5, 25], meaning: 'ความฝันที่คอยส่องทาง' },
  'บ้าน':      { numbers: [6, 8, 68], meaning: 'ความมั่นคงและครอบครัว' },
  'ไข่':       { numbers: [0, 8, 8],  meaning: 'โอกาสที่กำลังฟักตัว' },
  'ข้าว':      { numbers: [2, 4, 24], meaning: 'ความอุดมสมบูรณ์' },
  'ทำบุญ':     { numbers: [8, 9, 89], meaning: 'จิตใจสงบ บุญหนุนนำ' },
  'บิน':       { numbers: [1, 9, 19], meaning: 'อิสระและความทะเยอทะยาน' },
  'ตกน้ำ':     { numbers: [2, 7, 27], meaning: 'อารมณ์ท่วมท้น หาที่พึ่งทางใจ' },
  'ตกจากที่สูง':{ numbers: [4, 8, 48], meaning: 'ความกังวล ลองปล่อยวางและตั้งหลักใหม่' },
};

// Flat numbers map (backward compatible with older callers).
export const DREAM_NUMBERS = Object.fromEntries(
  Object.entries(DREAM_DB).map(([k, v]) => [k, v.numbers])
);

// Match dream text -> [{ keyword, numbers, meaning }].
// Longest keywords win, and a shorter keyword contained in a matched longer
// one is skipped (so "น้ำท่วม" doesn't also report "น้ำ").
export function interpretDream(text) {
  const t = (text || '').trim();
  const hits = [], chosen = [];
  for (const k of Object.keys(DREAM_DB).sort((a, b) => b.length - a.length)) {
    if (!t.includes(k)) continue;
    if (chosen.some((c) => c.includes(k))) continue;
    chosen.push(k);
    hits.push({ keyword: k, numbers: DREAM_DB[k].numbers, meaning: DREAM_DB[k].meaning });
  }
  if (hits.length) return hits;
  // fallback: a stable-ish number derived from the text
  const n = (t.length * 7) % 100;
  return [{
    keyword: 'สัญลักษณ์รวม',
    numbers: [n % 10, Math.floor(n / 10) % 10, n || 0],
    meaning: 'ความฝันนี้สื่อถึงการเปลี่ยนแปลงเล็ก ๆ ตั้งสติแล้วก้าวไปอย่างมั่นใจ',
  }];
}

// Back-compat helper: numbers only.
export function dreamToNumbers(text) {
  return interpretDream(text).map(({ keyword, numbers }) => ({ keyword, numbers }));
}
