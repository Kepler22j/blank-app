// =====================================================================
// recommend.js — temple recommendation + hybrid Kau Cim engine
// Pure functions, no framework. Reusable on the server (Node) or client.
// =====================================================================

// --- Intent options shown in the UI -------------------------------------
export const INTENTS = [
  { id: "career",   label: "💼 การงาน" },
  { id: "travel",   label: "🧳 เดินทาง/ต่างประเทศ" },
  { id: "money",    label: "💰 การเงิน" },
  { id: "love",     label: "❤️ ความรัก" },
  { id: "decision", label: "🔀 ตัดสินใจ A/B" },
  { id: "luck",     label: "🍀 เสี่ยงโชค" },
];

// --- Temple recommendation (explainable scoring) ------------------------
// Returns { temple, score, confidence }.
export function recommendTemple(temples, intent, userCountry) {
  const scored = temples.map((t) => {
    let score = 0;
    if (t.best_intents.includes(intent)) score += 5;        // intent match
    if (t.rituals.includes("kau_cim") &&
        ["decision", "career", "travel"].includes(intent)) score += 2; // ritual fit
    if (userCountry && t.country === userCountry) score += 2; // local preference
    score += (t.strength || 0);                              // editorial weight
    return { ...t, score };
  }).sort((a, b) => b.score - a.score);

  const top = scored[0];
  return { temple: top, score: top.score, confidence: confidenceLevel(top.score) };
}

// --- Confidence label (relevance, NOT win probability) ------------------
export function confidenceLevel(score) {
  if (score >= 11) return "ความเกี่ยวข้องสูง";   // high relevance
  if (score >= 8)  return "ความเกี่ยวข้องปานกลาง"; // medium relevance
  return "ความเกี่ยวข้องน้อย";                    // low relevance
}

// --- Hybrid Kau Cim: 70% randomness + 30% personalization ---------------
// birthDate format "YYYY-MM-DD" (optional). Returns stick number 1..28.
export function generateKauCim(birthDate, intent) {
  const STICKS = 28;
  const random = Math.random() * STICKS;                    // 70% weight
  let birthNum = 0;
  if (birthDate && /^\d{4}-\d{2}-\d{2}$/.test(birthDate)) {
    const d = birthDate.replace(/-/g, "");
    birthNum = (parseInt(d.slice(-4), 10) % STICKS);         // from birth
  } else {
    birthNum = Math.floor(Math.random() * STICKS);
  }
  const intentSalt = (intent || "").length % STICKS;
  const blended = (random * 0.7) + (((birthNum + intentSalt) % STICKS) * 0.3);
  return Math.max(1, Math.round(blended)) || 1;             // 1..28
}

// --- Lucky numbers derived from the stick (symbolic, for entertainment) -
export function luckyNumbers(stick) {
  const a = stick % 10;
  const b = (stick * 3) % 10;
  const c = (stick * 7) % 10;
  return [a, b, c];
}
