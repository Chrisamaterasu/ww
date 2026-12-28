import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { LOOKS, TIMES } from '../src/app/sayings.ts';

const root = new URL('../themes/', import.meta.url), all = [...Object.values(TIMES), ...Object.values(LOOKS)].flat();
test('every look has gold words of its own, and none belong to a look that is gone', () => {
  assert.deepEqual(Object.keys(LOOKS).sort(), readdirSync(root).filter(d => existsSync(new URL(`${d}/theme.json`, root))).sort());
});
test('gold words are short, tidy and never repeated', () => {
  assert.equal(new Set(all).size, all.length);
  for (const line of all) { const [words, means, more] = line.split(' = '); assert.ok(words && words.length <= 38, line); assert.ok(means === undefined || (means.length > 3 && means.length <= 38), line); assert.equal(more, undefined, line); assert.doesNotMatch(line, /[\u2013\u2014"]|^\s|\s$|\.$|!/, line); }
});
