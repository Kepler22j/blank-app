// =====================================================================
// lucky.js — "lucky number INSPIRATION" engine (entertainment only)
// Combines: historical draw frequency + curated real-world sources
// (trending news, license plates, celebrity birthdays/ages).
//
// HARD RULES (legal/ethical):
//  - This is NOT a prediction and carries NO guarantee of winning.
//  - The platform does NOT sell tickets or accept bets.
//  - Always show the disclaimer + 18+ + play-responsibly note.
//  - Never output a single "winning number" — only a menu the user picks from.
// =====================================================================

export const LOTTO_DISCLAIMER_TH =
  'เลขเหล่านี้เป็นแรงบันดาลใจเชิงวัฒนธรรมและความบันเทิงเท่านั้น ' +
  'ไม่ใช่การทำนาย และไม่รับประกันการถูกรางวัล • โปรดเล่นอย่างมีสติ • สำหรับผู้มีอายุ 18 ปีขึ้นไป';

export const LOTTO_DISCLAIMER_EN =
  'These numbers are cultural inspiration and entertainment only — not a prediction, ' +
  'with no guarantee of winning. Please play responsibly. 18+.';

// ---- Descriptive frequency of last-2-digit results (just statistics) ------
export function frequencyStats(draws) {
  const counts = {};
  for (const d of draws) {
    const k = (d.last2 ?? '').padStart(2, '0');
    if (/^\d{2}$/.test(k)) counts[k] = (counts[k] || 0) + 1;
  }
  const arr = Object.entries(counts).map(([num, count]) => ({ num, count }))
    .sort((a, b) => b.count - a.count);
  return arr;
}

// Hot = most frequent, Cold = least frequent (purely descriptive)
export function hotCold(draws, n = 5) {
  const arr = frequencyStats(draws);
  const hot = arr.slice(0, n);
  const cold = arr.slice(-n).reverse();
  return { hot, cold, totalDraws: draws.length };
}

// ---- Build the inspiration board: grouped sources + stats -----------------
// Returns categories; the UI lets the user pick. No single answer is implied.
export function buildInspirationBoard(sources, draws) {
  const byType = {};
  for (const s of (sources || [])) {
    if (s.is_active === false) continue;
    (byType[s.source_type] ||= []).push({
      label: s.label, numbers: s.numbers || [], source_url: s.source_url || null,
    });
  }
  const stats = draws && draws.length ? hotCold(draws) : null;
  const labels = {
    history_stat: 'สถิติย้อนหลัง (เลขออกบ่อย)',
    news: 'ข่าวดังช่วงนี้',
    license_plate: 'ทะเบียนรถเด่น',
    celebrity: 'วันเกิด/อายุคนดัง',
    date_event: 'วันสำคัญช่วงนี้',
    other: 'อื่น ๆ',
  };
  const categories = Object.keys(byType).map((t) => ({
    type: t, title: labels[t] || t, items: byType[t],
  }));
  return {
    disclaimer: LOTTO_DISCLAIMER_TH,
    stats,
    categories,
    note: 'ผู้ใช้เลือกเลขเอง • เราเป็นเพียงแหล่งรวมข้อมูลเชิงวัฒนธรรม',
  };
}

// ---- Responsible-play nudge (encourage healthy limits) --------------------
export function responsiblePlayNudge(viewsToday) {
  if (viewsToday >= 10) {
    return 'คุณดูเลขบ่อยวันนี้ — การเสี่ยงโชคควรเป็นเรื่องสนุก ไม่ใช่ความกดดัน พักบ้างนะคะ 💛';
  }
  return null;
}
