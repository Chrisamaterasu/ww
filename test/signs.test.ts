import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import settings from '../src/settings.json' with { type: 'json' };
import { feelingSticker, feelingText, PICTURES } from '../src/core/words.ts';

Object.assign(globalThis, { localStorage: { getItem: () => null, setItem() {}, removeItem() {} } });
const { needSign, setOf, signFor } = await import('../src/app/signs.ts');
const drawn = new Set((JSON.parse(readFileSync(new URL('../themes/storybook/theme.json', import.meta.url), 'utf8')).stickers as { id: string }[]).map(s => s.id));

test('everything there is to pick has a picture of its own, and it is drawn', () => {
  const words = [...settings.feelings.recharge, ...Object.values(settings.feelings.vibes).flat(), ...settings.say.why, ...settings.say.weeks];
  assert.deepEqual(words.filter(w => signFor(w) === 'jotting' || !drawn.has(signFor(w))), []);
  const needs = [...settings.feelings.needs.map(n => n.id), 'okay'].map(needSign); assert.deepEqual(needs.filter(x => !drawn.has(x)), []); assert.equal(new Set(needs).size, needs.length);
  assert.deepEqual(Object.keys(PICTURES).filter(k => !drawn.has(k)), []);
  assert.deepEqual(Object.keys(settings.feelings.pictures), Object.keys(settings.feelings.pictureMood));
});
test('their own words get a fitting picture when there is one, and a notepad when not', () => {
  assert.deepEqual(['Long bath', 'Movie with popcorn', 'Dumplings', 'A big walk', 'Xyzzy', 'Steady on', 'Carpet'].map(signFor), ['bath', 'movie', 'well-fed', 'on-my-feet', 'jotting', 'jotting', 'jotting']);
});
test('a picked picture says how today is, in place of the four', () => {
  assert.equal(feelingText({ sticker: 'quicksand', needs: ['hug'] }), 'Stuck in quicksand, need a hug');
  assert.equal(feelingSticker({ sticker: 'quicksand' }), 'quicksand'); assert.equal(feelingSticker({ how: 'great' }), 'sunny'); assert.equal(setOf('quicksand'), 'busy');
});
