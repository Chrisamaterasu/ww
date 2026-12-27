import test from 'node:test';
import assert from 'node:assert/strict';
import { KIND, kindWords } from '../src/app/kind.ts';
import { addDays } from '../src/core/dates.ts';

test('a different few words every day for more than a year, the same on both phones', () => {
  for (const from of ['2026-12-27', '2027-06-01', '2031-02-28']) assert.equal(new Set(Array.from({ length: 366 }, (_, i) => kindWords(addDays(from, i)))).size, 366);
  assert.equal(kindWords('2027-01-05'), kindWords('2027-01-05')); assert.ok(kindWords('2025-01-01'), 'a phone with the wrong date still gets one');
});

test('every line is short, plain and only there once', () => {
  assert.equal(new Set(KIND.map(x => x.toLowerCase())).size, KIND.length);
  for (const x of KIND) { assert.ok(x.length >= 8 && x.length <= 60, x); assert.match(x, /^[A-Z][A-Za-z0-9 ,.'"?-]+[.?]$/, x); assert.doesNotMatch(x, /\b(?:should|must|smile more|cheer up|at least you)\b/i, x); }
});
