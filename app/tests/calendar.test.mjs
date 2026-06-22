import { test } from 'node:test';
import assert from 'node:assert/strict';

import { sortByDate, getUpcoming, getToday, daysUntil, formatThaiDate } from '../src/lib/calendar.js';

const ev = [
  { date: '2026-05-31', event: 'B' },
  { date: '2026-03-03', event: 'A' },
  { date: '2026-07-29', event: 'C' },
];

test('sortByDate ascending', () => {
  assert.deepEqual(sortByDate(ev).map((e) => e.event), ['A', 'B', 'C']);
});

test('getUpcoming returns next events from a given date', () => {
  const u = getUpcoming(ev, 2, new Date(Date.UTC(2026, 3, 1))); // Apr 1, 2026
  assert.deepEqual(u.map((e) => e.event), ['B', 'C']);
});

test('getToday matches the exact day', () => {
  const t = getToday(ev, new Date(Date.UTC(2026, 2, 3))); // Mar 3, 2026
  assert.equal(t.event, 'A');
});

test('getToday returns null when nothing on that day', () => {
  assert.equal(getToday(ev, new Date(Date.UTC(2026, 2, 4))), null);
});

test('daysUntil counts whole days', () => {
  assert.equal(daysUntil('2026-03-10', new Date(Date.UTC(2026, 2, 3))), 7);
});

test('formatThaiDate uses the Buddhist year (+543)', () => {
  assert.ok(formatThaiDate('2026-03-03').includes('2569'));
});
