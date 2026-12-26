import test from 'node:test';
import assert from 'node:assert/strict';
import { belongs, choose, moment, ownLights, sun } from '../src/core/scene.ts';
import { readable, wash } from '../src/app/photo.ts';
import { instant, minutes } from '../src/core/dates.ts';
import type { ScenePhoto, Scenes } from '../src/core/types.ts';

const at = (d: string, t: string) => moment(instant(d, t));
const photo = (id: string, when: ScenePhoto['when']): ScenePhoto => ({ id, owner: 'a', when, ink: 'dark', ground: '#445566', sky: '#aabbcc' });
const drawn = ['one', 'two', 'three', 'four'], none: Scenes = { off: [], photos: [] };

test('sunrise and sunset match Melbourne within a few minutes, summer time included', () => {
  for (const [d, rise, set] of [['2026-06-21', '07:35', '17:08'], ['2026-12-21', '05:54', '20:42']] as const) {
    const s = sun(d); assert.ok(Math.abs(s.rise - minutes(rise)) <= 5, `${d} rise ${s.rise}`); assert.ok(Math.abs(s.set - minutes(set)) <= 5, `${d} set ${s.set}`);
  }
  assert.ok(sun('2026-10-04').rise - sun('2026-10-03').rise > 50, 'clocks go forward');
});

test('the light follows the day, and the small hours belong to the night before', () => {
  assert.deepEqual(['03:00', '07:30', '10:00', '14:00', '17:00', '21:00'].map(t => at('2026-06-17', t).light), ['night', 'dawn', 'day', 'day', 'dusk', 'night']);
  assert.deepEqual(['05:40', '17:00', '20:30', '22:00'].map(t => at('2026-12-26', t).light), ['dawn', 'day', 'dusk', 'night']);
  assert.deepEqual(['02:00', '07:30', '10:00', '18:00', '21:50', '22:10'].map(t => at('2026-06-17', t).pose), ['night', 'dawn', 'day', 'dusk', 'dusk', 'night'], 'awake on a dark winter evening');
  assert.equal(at('2026-06-18', '02:00').turn, at('2026-06-17', '23:00').turn);
  const turns = ['07:30', '10:00', '14:00', '17:00', '21:00'].map(t => at('2026-06-17', t).turn);
  assert.deepEqual(turns.map(t => t - turns[0]!), [0, 1, 2, 3, 4]); assert.equal(at('2026-06-18', '07:30').turn, turns[4]! + 1);
});

test('every picture gets a turn, never twice in a row, and always the same on both phones', () => {
  const s: Scenes = { off: ['two'], photos: [photo('p1', 'day'), photo('p2', 'day'), photo('p3', 'night'), photo('p4', 'any')] }, seen = new Set<string>(); let before = '', repeats = 0;
  for (let d = 1; d <= 28; d++) for (const t of ['07:40', '10:00', '14:00', '17:10', '21:00']) {
    const m = at(`2026-06-${String(d).padStart(2, '0')}`, t), id = choose(s, drawn, m); assert.equal(id, choose(structuredClone(s), [...drawn], m));
    if (id === before) repeats++; before = id; seen.add(id);
    assert.notEqual(id, 'two'); if (m.light === 'night' || m.light === 'dusk') assert.ok(!['p1', 'p2'].includes(id)); else assert.notEqual(id, 'p3');
  }
  assert.deepEqual([...seen].sort(), ['four', 'one', 'p1', 'p2', 'p3', 'p4', 'three']); assert.equal(repeats, 0);
});

test("a look's own pictures take the place of the drawn ones at their time of day, and only in that look", () => {
  const own = (id: string, light: 'dawn' | 'day' | 'dusk' | 'night', look = 'village'): ScenePhoto => ({ ...photo(id, 'day'), set: { look, light } });
  const s: Scenes = { off: [], photos: [own('v-day', 'day'), own('v-night', 'night'), own('m-day', 'day', 'meadow')] }, seen = { village: new Set<string>(), storybook: new Set<string>() };
  for (let d = 1; d <= 28; d++) for (const t of ['07:40', '10:00', '14:00', '17:10', '21:00']) { const m = at(`2026-06-${String(d).padStart(2, '0')}`, t), id = choose(s, drawn, m, 'village');
    if (m.light === 'day') assert.equal(id, 'v-day'); else if (m.light === 'night') assert.equal(id, 'v-night'); else assert.ok(drawn.includes(id), `${m.light} ${id}`);
    seen.village.add(id); seen.storybook.add(choose(s, drawn, m, 'storybook')); }
  assert.ok(!seen.village.has('m-day')); assert.deepEqual([...seen.storybook].sort(), [...drawn].sort());
  assert.deepEqual(ownLights(s, 'village').sort(), ['day', 'night']); assert.deepEqual(ownLights({ ...s, off: ['v-day'] }, 'village'), ['night']); assert.deepEqual(ownLights(s, 'storybook'), []);
  assert.ok(drawn.includes(choose({ ...s, off: ['v-day'] }, drawn, at('2026-06-17', '10:00'), 'village')), 'switched off, the drawn ones come back');
  const mixed: Scenes = { off: [], photos: [own('v-day', 'day'), photo('p1', 'day')] }, days = new Set<string>(); for (let d = 1; d <= 20; d++) days.add(choose(mixed, drawn, at(`2026-06-${String(d).padStart(2, '0')}`, '10:00'), 'village')); assert.deepEqual([...days].sort(), ['p1', 'v-day'], 'family photos still take turns');
});

test('a picture says which look it belongs to, in a hidden line or its name', () => {
  const looks = ['storybook', 'meadow', 'village'];
  assert.deepEqual(belongs('\xff\xd8\xff\xfe..WW look=village light=dusk\xff\xe0', 'IMG_1.jpg', looks), { look: 'village', light: 'dusk' }); assert.deepEqual(belongs('', 'WW Meadow dawn (1).jpg', looks), { look: 'meadow', light: 'dawn' });
  for (const [start, name] of [['WW look=other light=day', 'x.jpg'], ['WW look=meadow light=noon', 'x.jpg'], ['', 'meadow dawn.jpg'], ['', 'WW meadow.jpg'], ['', 'IMG_2024.jpg']]) assert.equal(belongs(start!, name!, looks), undefined, name);
});

test('with everything switched off there is still a picture', () => {
  assert.ok(drawn.includes(choose({ off: [...drawn], photos: [] }, drawn, at('2026-06-17', '10:00')))); assert.ok(drawn.includes(choose(none, drawn, at('2026-01-01', '00:10'))));
});

test('words on a photo: bright gets dark words, dark gets pale ones, and a mixed one gets a veil', () => {
  const fill = (...c: [number, number, number][]) => Array.from({ length: 100 }, (_, i) => c[i % c.length]!);
  assert.deepEqual(readable(fill([235, 240, 245]), false), { ink: 'dark', veil: 0 }); assert.deepEqual(readable(fill([20, 24, 60]), true), { ink: 'light', veil: 0 });
  assert.ok(readable(fill([240, 240, 240], [20, 20, 20]), false).veil > 0.3);
});

test('the veil makes the place for the words safe and leaves the rest of the picture alone', () => {
  const w = 600, h = 384, d = new Uint8ClampedArray(w * h * 4), lum = (x: number, y: number) => { const i = (y * w + x) * 4, f = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * f(d[i]!) + 0.7152 * f(d[i + 1]!) + 0.0722 * f(d[i + 2]!); };
  // A bright sky with dark trunks across it, over grass.
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) d.set(y > h * 0.62 ? [96, 150, 70, 255] : x % 150 < 40 ? [40, 34, 26, 255] : [170, 215, 245, 255], (y * w + x) * 4);
  const before = d.slice(); wash(d, 'light', w, h); let bad = 0, all = 0, spared = 0;
  for (let y = Math.round(h * 0.22); y < h * 0.54; y += 3) for (let x = Math.round(w * 0.04); x < w * 0.56; x += 3) { all++; if (lum(x, y) > 0.18) bad++; }
  assert.ok(bad / all < 0.05, `${bad} of ${all} still too bright for pale words`);
  for (let y = Math.round(h * 0.8); y < h; y++) for (let x = 0; x < w; x++) assert.equal(d[(y * w + x) * 4], before[(y * w + x) * 4]);
  for (let x = Math.round(w * 0.85); x < w; x++) if (before[(100 * w + x) * 4] === 170 && d[(100 * w + x) * 4]! > 150) spared++; assert.ok(spared > 20, 'the sky on the right keeps its light');
});
