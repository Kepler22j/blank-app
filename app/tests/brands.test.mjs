import { test } from 'node:test';
import assert from 'node:assert/strict';

import { getBrand } from '../src/lib/brands.js';

test('resolves fundee by domain', () => assert.equal(getBrand('fundee.com').id, 'fundee'));
test('resolves fundee by Thai punycode (ฝันดี.com)', () => assert.equal(getBrand('xn--l3cjl4fwa.com').id, 'fundee'));
test('resolves worksboon by domain', () => assert.equal(getBrand('worksboon.com').id, 'worksboon'));
test('resolves worksboon by Thai punycode (งานบุญ.com)', () => assert.equal(getBrand('xn--72cm9ae2jpb.com').id, 'worksboon'));
test('handles www / subdomain', () => assert.equal(getBrand('www.fundee.com').id, 'fundee'));
test('defaults to worksboon for unknown host', () => assert.equal(getBrand('localhost').id, 'worksboon'));
