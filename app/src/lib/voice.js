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

// ---- Tiny Thai dream -> number dictionary (demo; expand from tradition) --
export const DREAM_NUMBERS = {
  'งู': [5, 6, 56], 'น้ำ': [2, 7, 27], 'ช้าง': [9, 1, 91], 'ปลา': [1, 4, 14],
  'พระ': [8, 9, 89], 'เด็ก': [2, 3, 23], 'ไฟ': [4, 7, 47], 'ทอง': [5, 9, 59],
  'รถ': [3, 8, 38], 'ฟัน': [2, 1, 21], 'แมว': [4, 6, 46], 'หมา': [3, 4, 34],
  'ผี': [0, 4, 4], 'ตาย': [0, 4, 40], 'แต่งงาน': [6, 9, 69], 'เลือด': [3, 5, 35]
};
export function dreamToNumbers(text) {
  const hits = [];
  for (const k of Object.keys(DREAM_NUMBERS)) {
    if (text.includes(k)) hits.push({ keyword: k, numbers: DREAM_NUMBERS[k] });
  }
  if (hits.length) return hits;
  // fallback: derive a stable-ish number from the text length
  const n = (text.length * 7) % 100;
  return [{ keyword: 'สัญลักษณ์รวม', numbers: [n % 10, Math.floor(n / 10) % 10, n] }];
}
