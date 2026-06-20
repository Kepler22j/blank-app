// =====================================================================
// dispatch.js — Ritual Agent (runner) scoring, assignment, commission,
// SLA back-plan, GPS check, and proof enforcement. Pure functions.
// =====================================================================

export const RUNNER_MIN_RATING = 4.5;   // only 4.5–5.0 eligible
export const GPS_RADIUS_M = 120;        // must check in within 120m of temple

// ---- Composite score: on-time 40% + photo 30% + completion 30% (0..100) --
export function scoreRunner(r) {
  const s = (r.on_time_rate * 0.4) + (r.photo_quality * 0.3) + (r.completion_rate * 0.3);
  return Math.round(s * 100);
}

export function tierOf(score) {
  if (score >= 95) return 'elite';
  if (score >= 88) return 'gold';
  if (score >= 80) return 'silver';
  return 'bronze';
}

// ---- Assignment: eligible -> sorted by score. Returns {primary, backup} ---
export function assignRunner(runners, order, { priority = false } = {}) {
  const pool = runners
    .filter(r => r.is_active && !r.is_banned)
    .filter(r => r.rating >= RUNNER_MIN_RATING)
    .filter(r => !order.zone || r.zone === order.zone)
    .map(r => ({ ...r, _score: r.score ?? scoreRunner(r) }))
    .sort((a, b) => b._score - a._score);
  // priority (e.g. 9:09 slot) requires gold/elite
  const eligible = priority ? pool.filter(r => tierOf(r._score) === 'gold' || tierOf(r._score) === 'elite') : pool;
  const list = eligible.length ? eligible : pool;
  return { primary: list[0] || null, backup: list[1] || null };
}

// ---- Commission engine (THB). Base + bonuses. Penalty handled by gate. ----
// Defaults give 100–200+ THB, matching the founder's target.
export function calcCommission({ onTime = false, photoOk = false, priority = false } = {},
  cfg = { base: 50, ontime: 50, photo: 30, priority: 70 }) {
  const base = cfg.base;
  const ontime_bonus = onTime ? cfg.ontime : 0;
  const photo_bonus = photoOk ? cfg.photo : 0;
  const priority_bonus = priority ? cfg.priority : 0;
  const total = base + ontime_bonus + photo_bonus + priority_bonus;
  return { base, ontime_bonus, photo_bonus, priority_bonus, total };
}

// ---- SLA back-plan from an auspicious target time (Date) -------------------
// Returns ordered steps with deadlines so we never assign too late.
export function buildSchedule(target, opts = {}) {
  const t = (target instanceof Date) ? target : new Date(target);
  const m = (mins) => new Date(t.getTime() - mins * 60000);
  const fmt = (d) => d.toTimeString().slice(0, 5);
  const steps = [
    { step: 'assign runner',     at: m(opts.assignBefore ?? 75) },
    { step: 'confirm vendor open', at: m(60) },
    { step: 'buy items',         at: m(40) },
    { step: 'travel to temple',  at: m(25) },
    { step: 'arrive + write name', at: m(12) },
    { step: 'offer (execute)',   at: t },
  ];
  return {
    target: fmt(t),
    windowStart: fmt(m(9)),    // sell as a WINDOW, not exact minute
    windowEnd: fmt(new Date(t.getTime() + 21 * 60000)),
    steps: steps.map(s => ({ step: s.step, time: fmt(s.at) })),
  };
}

// ---- Proof checklist by ritual + validate (NO PROOF = NO PAY) -------------
export function proofChecklist(ritual) {
  const base = ['proof_item', 'proof_temple', 'proof_offering'];
  if (ritual === 'sangha_dana' || ritual === 'custom') base.push('proof_name_slip');
  return base;
}
export function validateProof(job, ritual) {
  const required = proofChecklist(ritual);
  const ok = required.every(k => job[k] === true) && job.gps_match === true;
  return { ok, required, missing: required.filter(k => job[k] !== true).concat(job.gps_match ? [] : ['gps_match']) };
}

// ---- Haversine GPS check ---------------------------------------------------
export function withinRadius(aLat, aLng, bLat, bLng, meters = GPS_RADIUS_M) {
  const R = 6371000, toRad = (x) => x * Math.PI / 180;
  const dLat = toRad(bLat - aLat), dLng = toRad(bLng - aLng);
  const s = Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLng / 2) ** 2;
  const d = 2 * R * Math.asin(Math.sqrt(s));
  return { meters: Math.round(d), match: d <= meters };
}
