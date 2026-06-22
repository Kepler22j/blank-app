// =====================================================================
// calendar.js — spiritual calendar engine. Pure functions, no DOM.
// Dates are "YYYY-MM-DD"; lunar/Buddhist dates should be verified upstream.
// =====================================================================

export function parseDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
  if (!m) return null;
  return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
}

const dayUTC = (d) => Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());

export function sortByDate(events) {
  return [...(events || [])]
    .filter((e) => parseDate(e.date))
    .sort((a, b) => parseDate(a.date) - parseDate(b.date));
}

// Events on/after `from`, soonest first, capped at n.
export function getUpcoming(events, n = 5, from = new Date()) {
  const f = dayUTC(from);
  return sortByDate(events).filter((e) => parseDate(e.date).getTime() >= f).slice(0, n);
}

// The event exactly on `today`, or null.
export function getToday(events, today = new Date()) {
  const t = dayUTC(today);
  return sortByDate(events).find((e) => parseDate(e.date).getTime() === t) || null;
}

// Whole days from `from` until the event (0 = today, 1 = tomorrow).
export function daysUntil(iso, from = new Date()) {
  const d = parseDate(iso);
  if (!d) return null;
  return Math.round((d.getTime() - dayUTC(from)) / 86400000);
}

const TH_MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];

// "3 มี.ค. 2569" (Buddhist year).
export function formatThaiDate(iso) {
  const d = parseDate(iso);
  if (!d) return String(iso);
  return d.getUTCDate() + ' ' + TH_MONTHS[d.getUTCMonth()] + ' ' + (d.getUTCFullYear() + 543);
}
