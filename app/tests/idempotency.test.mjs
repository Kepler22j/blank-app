import { test } from 'node:test';
import assert from 'node:assert/strict';

import { hashRequest } from '../src/lib/hash.js';

test('hashRequest is stable for identical bodies', () => {
  assert.equal(
    hashRequest({ name: 'x', contact: 'y', ritual: 'alms' }),
    hashRequest({ name: 'x', contact: 'y', ritual: 'alms' }),
  );
});

test('hashRequest differs for different bodies', () => {
  assert.notEqual(hashRequest({ a: 1 }), hashRequest({ a: 2 }));
});

test('hashRequest treats null and undefined the same and returns a hex string', () => {
  assert.equal(hashRequest(null), hashRequest(undefined));
  assert.match(hashRequest(undefined), /^[0-9a-f]{64}$/);
});
