import { test } from 'node:test';
import assert from 'node:assert/strict';

import { interpretDream, dreamToNumbers, DREAM_DB } from '../src/lib/voice.js';
import { generateKauCim, luckyNumbers, recommendTemple } from '../src/lib/recommend.js';
import { calcCommission, tierOf, withinRadius, validateProof } from '../src/lib/dispatch.js';
import { frequencyStats, hotCold } from '../src/lib/lucky.js';

test('DREAM_DB has a healthy number of symbols', () => {
  assert.ok(Object.keys(DREAM_DB).length >= 40);
});

test('interpretDream maps a known symbol with numbers + meaning', () => {
  const r = interpretDream('ฝันเห็นงูตัวใหญ่');
  assert.equal(r[0].keyword, 'งู');
  assert.deepEqual(r[0].numbers, [5, 6, 56]);
  assert.ok(r[0].meaning.length > 0);
});

test('interpretDream dedupes overlapping keywords (น้ำท่วม not also น้ำ)', () => {
  const kws = interpretDream('ฝันน้ำท่วมบ้าน').map((h) => h.keyword);
  assert.ok(kws.includes('น้ำท่วม'));
  assert.ok(!kws.includes('น้ำ'));
});

test('interpretDream falls back when nothing matches', () => {
  const r = interpretDream('xyz nothing here');
  assert.equal(r.length, 1);
  assert.equal(r[0].keyword, 'สัญลักษณ์รวม');
});

test('dreamToNumbers stays backward-compatible (no meaning field)', () => {
  const r = dreamToNumbers('งู');
  assert.ok(Array.isArray(r));
  assert.ok('numbers' in r[0] && !('meaning' in r[0]));
});

test('generateKauCim always returns a stick in 1..28', () => {
  for (let i = 0; i < 300; i++) {
    const s = generateKauCim('1990-05-15', 'career');
    assert.ok(Number.isInteger(s) && s >= 1 && s <= 28, `got ${s}`);
  }
});

test('luckyNumbers returns 3 single digits', () => {
  const n = luckyNumbers(15);
  assert.equal(n.length, 3);
  n.forEach((x) => assert.ok(x >= 0 && x <= 9));
});

test('recommendTemple picks the highest-scoring temple', () => {
  const temples = [
    { name: 'A', best_intents: ['career'], rituals: ['kau_cim'], country: 'TH', strength: 5 },
    { name: 'B', best_intents: [], rituals: [], country: 'TH', strength: 0 },
  ];
  const r = recommendTemple(temples, 'career', 'TH');
  assert.equal(r.temple.name, 'A');
  assert.ok(r.score > 0);
});

test('calcCommission sums base + bonuses', () => {
  const c = calcCommission({ onTime: true, photoOk: true, priority: true });
  assert.equal(c.total, 50 + 50 + 30 + 70);
});

test('tierOf thresholds', () => {
  assert.equal(tierOf(96), 'elite');
  assert.equal(tierOf(90), 'gold');
  assert.equal(tierOf(82), 'silver');
  assert.equal(tierOf(50), 'bronze');
});

test('withinRadius: identical point is a 0m match', () => {
  const r = withinRadius(13.75, 100.5, 13.75, 100.5, 120);
  assert.equal(r.match, true);
  assert.ok(r.meters <= 1);
});

test('validateProof ok when all required + gps present', () => {
  const v = validateProof(
    { proof_item: true, proof_temple: true, proof_offering: true, gps_match: true },
    'alms',
  );
  assert.equal(v.ok, true);
});

test('frequencyStats counts last-2-digit results', () => {
  const s = frequencyStats([{ last2: '12' }, { last2: '12' }, { last2: '07' }]);
  assert.equal(s[0].num, '12');
  assert.equal(s[0].count, 2);
});

test('hotCold returns hot + cold arrays', () => {
  const draws = [{ last2: '01' }, { last2: '01' }, { last2: '02' }, { last2: '99' }];
  const { hot, cold } = hotCold(draws, 2);
  assert.ok(Array.isArray(hot) && Array.isArray(cold));
  assert.equal(hot[0].num, '01');
});
