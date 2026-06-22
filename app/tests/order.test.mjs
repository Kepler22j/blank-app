import { test } from 'node:test';
import assert from 'node:assert/strict';

import { computeTotals } from '../src/lib/totals.js';

test('computeTotals sums items*qty + fees (satang)', () => {
  const r = computeTotals([{ price: 10000, quantity: 2 }, { price: 5000, quantity: 1 }], 3000, 4000);
  assert.equal(r.itemsAmount, 25000); // 200.00 THB
  assert.equal(r.totalAmount, 32000); // + 30 delivery + 40 service
});

test('computeTotals with no items is just the fees', () => {
  assert.deepEqual(computeTotals([], 2500, 7500), { itemsAmount: 0, totalAmount: 10000 });
});

test('computeTotals defaults', () => {
  assert.deepEqual(computeTotals(), { itemsAmount: 0, totalAmount: 0 });
});
