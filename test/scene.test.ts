import test from 'node:test';
import assert from 'node:assert/strict';
import { belongs, beside, choose, chooseLoved, freshNow, moment, outfit, ownLights, ring, sun, trail, TRIPS } from '../src/core/scene.ts';
import { readable } from '../src/app/photo.ts';
import { shade } from '../src/app/shade.ts';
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

test('they dress up on the day a countdown reaches, but not in bed', () => {
  assert.equal(outfit('day', '2026-06-20', '2026-06-20'), 'party'); assert.equal(outfit('dusk', '2026-06-20', '2026-06-20'), 'party');
  assert.equal(outfit('night', '2026-06-20', '2026-06-20'), 'night'); assert.equal(outfit('day', '2026-06-20', '2026-06-19'), 'day'); assert.equal(outfit('dawn', undefined, '2026-06-19'), 'dawn');
});

test('the light follows the day, and the small hours belong to the night before', () => {
  assert.deepEqual(['03:00', '07:30', '10:00', '14:00', '17:00', '21:00'].map(t => at('2026-06-17', t).light), ['night', 'dawn', 'day', 'day', 'dusk', 'night']);
  assert.deepEqual(['05:40', '17:00', '20:30', '22:00'].map(t => at('2026-12-26', t).light), ['dawn', 'day', 'dusk', 'night']);
  assert.deepEqual(['02:00', '07:30', '10:00', '18:00', '21:50', '22:10'].map(t => at('2026-06-17', t).pose), ['night', 'dawn', 'day', 'dusk', 'dusk', 'night'], 'awake on a dark winter evening');
  assert.equal(at('2026-06-18', '02:00').turn, at('2026-06-17', '23:00').turn);
  const turns = ['07:30', '10:00', '14:00', '17:00', '21:00'].map(t => at('2026-06-17', t).turn);
  assert.deepEqual(turns.map(t => t - turns[0]!), [0, 1, 2, 3, 4]); assert.equal(at('2026-06-18', '07:30').turn, turns[4]! + 1);
});

test('no picture follows itself in a whole year, with drawings, photos for day or night, or both', () => {
  const start = instant('2026-12-26', '12:00'), photos = [photo('p1', 'day'), photo('p2', 'night'), photo('p3', 'any'), photo('p4', 'day')];
  for (const [name, places, s] of [['two', ['one', 'two'], none], ['three', ['one', 'two', 'three'], none], ['four', drawn, none], ['one more', [...drawn, 'five'], none], ['with photos', drawn, { off: [], photos }], ['mostly photos', drawn, { off: ['one', 'two', 'three'], photos }]] as [string, string[], Scenes][]) {
    let last = '', turn = -1; const twice: string[] = [], seen = new Set<string>();
    for (let h = 0; h < 366 * 24; h++) { const ms = start + h * 3_600_000, m = moment(ms); if (m.turn === turn) continue; const id = choose(s, places, m); if (id === last) twice.push(new Date(ms).toISOString()); last = id; turn = m.turn; seen.add(id); }
    assert.deepEqual([name, twice.length], [name, 0]); assert.equal(seen.size, places.length + s.photos.length - s.off.length, name);
  }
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

test('a swipe goes through the look first, then its other times of day, then whatever else suits now', () => {
  const own = (id: string, light: 'dawn' | 'day' | 'dusk' | 'night', look = 'village'): ScenePhoto => ({ ...photo(id, 'day'), set: { look, light } });
  const s: Scenes = { off: ['rested', 'two'], photos: [own('m-dusk', 'dusk', 'meadow'), own('v-day', 'day'), photo('p-day', 'day'), own('v-dusk', 'dusk'), photo('p-night', 'night'), own('v-night', 'night'), own('m-day', 'day', 'meadow'), photo('rested', 'any')] };
  assert.deepEqual(ring(s, drawn, 'dusk', 'village'), ['v-dusk', 'v-night', 'v-day', 'p-night', 'm-dusk']);
  assert.deepEqual(ring(s, drawn, 'day', TRIPS), ['p-day', 'p-night', 'v-day', 'm-day'], 'the shared ones for now come before those for the evening');
  assert.deepEqual(ring(s, drawn, 'day', 'storybook'), ['one', 'three', 'four', 'p-day', 'v-day', 'm-day'], 'a drawn look starts with its drawings');
  for (const light of ['dawn', 'day', 'dusk', 'night'] as const) for (const look of ['village', 'meadow', 'storybook', TRIPS]) { const all = ring(s, drawn, light, look); assert.equal(new Set(all).size, all.length); assert.ok(!all.includes('rested') && !all.includes('two')); }
});

test('swiping goes round and round, both ways', () => {
  const all = ['a', 'b', 'c']; assert.deepEqual([1, 2, 3, -1, -4].map(n => beside(all, 'a', n)), ['b', 'c', 'a', 'c', 'c']);
  assert.equal(beside(all, 'z', 1), 'a', 'one that is not in the round leads to its start'); assert.equal(beside(all, 'z', -1), 'c'); assert.equal(beside(['a'], 'a', 1), 'a'); assert.equal(beside([], 'a', 1), 'a');
});

test('someone who has picked a look sees its pictures and nothing else, unless they ask for a mix', () => {
  const own = (id: string, light: 'dawn' | 'day' | 'dusk' | 'night', look = 'village'): ScenePhoto => ({ ...photo(id, 'day'), set: { look, light } }), all = (theme: string, mix: boolean, s: Scenes) => { const seen = new Set<string>(); for (let d = 1; d <= 28; d++) for (const t of ['07:40', '10:00', '14:00', '17:10', '21:00']) seen.add(choose(s, drawn, at(`2026-06-${String(d).padStart(2, '0')}`, t), theme, mix)); return [...seen].sort(); };
  const s: Scenes = { off: ['rested'], photos: [own('v-day', 'day'), own('v-night', 'night'), photo('p1', 'day'), photo('p2', 'day'), photo('p3', 'night'), photo('rested', 'day')] };
  assert.deepEqual(all('village', false, s), ['v-day', 'v-night']); assert.deepEqual(all('village', true, s), ['p1', 'p2', 'p3', 'v-day', 'v-night']);
  assert.deepEqual(all('storybook', false, s), [...drawn].sort(), 'a look with no pictures of its own stays with its drawings');
  assert.deepEqual(all(TRIPS, false, s), ['p1', 'p2', 'p3']); assert.deepEqual(all(TRIPS, true, s), ['p1', 'p2', 'p3'], 'the shared pictures are a look of their own');
  assert.deepEqual(all(TRIPS, false, { off: [], photos: [photo('p1', 'day')] }), ['p1'], 'a day picture will do at night if it is the only one'); assert.deepEqual(all(TRIPS, false, { off: [], photos: [] }), [...drawn].sort());
});

test("a look's own pictures take the place of the drawn ones at their time of day, and only in that look", () => {
  const own = (id: string, light: 'dawn' | 'day' | 'dusk' | 'night', look = 'village'): ScenePhoto => ({ ...photo(id, 'day'), set: { look, light } });
  const s: Scenes = { off: [], photos: [own('v-day', 'day'), own('v-night', 'night'), own('m-day', 'day', 'meadow')] }, seen = { village: new Set<string>(), storybook: new Set<string>() };
  for (let d = 1; d <= 28; d++) for (const t of ['07:40', '10:00', '14:00', '17:10', '21:00']) { const m = at(`2026-06-${String(d).padStart(2, '0')}`, t), id = choose(s, drawn, m, 'village');
    assert.equal(id, m.light === 'day' || m.light === 'dawn' ? 'v-day' : 'v-night', 'dawn borrows from the day, and dusk from the night');
    seen.village.add(id); seen.storybook.add(choose(s, drawn, m, 'storybook')); }
  assert.ok(!seen.village.has('m-day')); assert.deepEqual([...seen.storybook].sort(), [...drawn].sort());
  assert.deepEqual(ownLights(s, 'village').sort(), ['day', 'night']); assert.deepEqual(ownLights({ ...s, off: ['v-day'] }, 'village'), ['night']); assert.deepEqual(ownLights(s, 'storybook'), []);
  assert.ok(drawn.includes(choose({ ...s, off: ['v-day'] }, drawn, at('2026-06-17', '10:00'), 'village')), 'switched off, the drawn ones come back');
  const mixed: Scenes = { off: [], photos: [own('v-day', 'day'), photo('p1', 'day')] }, days = new Set<string>(); for (let d = 1; d <= 20; d++) days.add(choose(mixed, drawn, at(`2026-06-${String(d).padStart(2, '0')}`, '10:00'), 'village')); assert.deepEqual([...days].sort(), ['p1', 'v-day'], 'family photos still take turns');
});

test('with a lot of shared pictures, the look someone picked still gets every other turn, and nothing follows itself', () => {
  const own = (['dawn', 'day', 'dusk', 'night'] as const).map(light => ({ ...photo(`own-${light}`, 'day'), set: { look: 'village', light } })), trips = [...Array.from({ length: 12 }, (_, i) => photo(`d${i}`, 'day')), ...Array.from({ length: 5 }, (_, i) => photo(`n${i}`, 'night'))];
  for (const [name, photos, off] of [['its own pictures', [...own, ...trips], []], ['drawn ones', trips, []], ['one drawn one', trips, drawn.slice(1)], ['one light only', [own[1]!, ...trips], drawn.slice(1)]] as [string, ScenePhoto[], string[]][]) {
    const s: Scenes = { off, photos }, seen = new Set<string>(); let last = '', turn = -1, mine = 0, turns = 0;
    for (let h = 0; h < 366 * 24; h++) { const m = moment(instant('2026-12-26', '12:00') + h * 3_600_000); if (m.turn === turn) continue; turn = m.turn; const id = choose(s, drawn, m, 'village'); assert.notEqual(id, last, name); last = id; seen.add(id); turns++; if (/^own|^(one|two|three|four)$/.test(id)) mine++; }
    assert.ok(mine / turns > 0.45 && mine / turns < 0.55, `${name}: ${mine} of ${turns}`); assert.ok(trips.every(t => seen.has(t.id)), `${name}: every trip gets seen`);
  }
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

test('the shade makes every place behind the words safe, wherever they are, and leaves the rest alone', () => {
  const w = 400, h = 260, d = new Uint8ClampedArray(w * h * 4), lum = (c: number[]) => { const f = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * f(c[0]!) + 0.7152 * f(c[1]!) + 0.0722 * f(c[2]!); };
  // A bright sky with dark trunks across it, over grass.
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) d.set(y > h * 0.62 ? [96, 150, 70, 255] : x % 100 < 26 ? [40, 34, 26, 255] : [170, 215, 245, 255], (y * w + x) * 4);
  for (const ink of ['light', 'dark'] as const) for (const lines of [[[40, 80, 120, 24]], [[40, 80, 300, 24], [40, 108, 340, 24]], [[16, 180, 360, 28]]] as [number, number, number, number][][]) {
    const { nx, map, over } = shade(d, w, h, lines, ink); let bad = 0, all = 0;
    for (const [x0, y0, a, b] of lines) for (let y = y0; y < y0 + b; y++) for (let x = x0; x < x0 + a; x++) { const t = map[Math.floor(y / 12) * nx + Math.floor(x / 12)]!, k = (y * w + x) * 4, l = lum([0, 1, 2].map(c => d[k + c]! * (1 - t) + over[c]! * t)); all++; if (ink === 'light' ? l > 0.16 : l < 0.3) bad++; }
    assert.ok(bad / all < 0.04, `${ink} words: ${bad} of ${all} still hard to read`);
    assert.equal(map[0], 0, 'the far corner is untouched'); assert.ok(map.filter(t => t === 0).length > map.length * 0.2, 'most of what is far from the words is untouched');
  }
});
test('a calm picture gets no shade at all', () => {
  const d = new Uint8ClampedArray(100 * 60 * 4).fill(20); assert.ok(shade(d, 100, 60, [[10, 10, 60, 12]], 'light').map.every(t => t === 0));
});

test('new pictures come first when swiping on, and going back still leads to the one before', () => {
  assert.deepEqual(trail(['a', 'b', 'c', 'd'], 'b', []), ['b', 'c', 'd', 'a']);
  const way = trail(['a', 'b', 'c', 'd'], 'b', ['d', 'x']); assert.deepEqual(way, ['b', 'd', 'x', 'c', 'a']); assert.equal(beside(way, 'b', -1), 'a'); assert.equal(beside(way, 'd', -1), 'b');
  assert.deepEqual(trail(['a', 'b'], 'z', ['b']), ['z', 'b', 'a'], 'one from outside the round leads into it'); assert.deepEqual(trail(['a', 'b'], 'a', ['a', 'b']), ['a', 'b'], 'the one that is up is not next as well');
  const own = (id: string, light: 'dawn' | 'day' | 'dusk' | 'night', look = 'village'): ScenePhoto => ({ ...photo(id, 'day'), set: { look, light } }), list = [own('m', 'day', 'meadow'), photo('p', 'day'), own('v', 'day'), own('late', 'night'), photo('n', 'night')];
  assert.deepEqual(freshNow(list, 'day', 'village'), ['v', 'm', 'p'], "the theme's own first, and only what suits now"); assert.deepEqual(freshNow(list, 'night', TRIPS), ['n', 'late']); assert.deepEqual(freshNow(list, 'day', TRIPS)[0], 'p');
});

test('favourites only: they take turns by the light, whichever theme they are from, and one alone stays up', () => {
  const own = (id: string, light: 'dawn' | 'day' | 'dusk' | 'night', look = 'village'): ScenePhoto => ({ ...photo(id, 'day'), set: { look, light } });
  const s: Scenes = { off: ['rested'], photos: [own('v', 'day'), own('m', 'dusk', 'meadow'), photo('p', 'any'), own('rested', 'day'), own('other', 'day')] }, year = (loved: string[]) => { const day = new Set<string>(), night = new Set<string>(); let last = '', again = 0; for (let d = 1; d <= 30; d++) for (const t of ['10:00', '14:00', '21:00']) { const id = chooseLoved(s, drawn, loved, at(`2026-06-${String(d).padStart(2, '0')}`, t))!; (t === '21:00' ? night : day).add(id); if (id === last) again++; last = id; } return { day: [...day].sort(), night: [...night].sort(), again }; };
  const some = year(['v', 'm', 'p', 'rested']); assert.deepEqual(some.day, ['p', 'v']); assert.deepEqual(some.night, ['m', 'p']);
  assert.deepEqual(year(['v']), { day: ['v'], night: ['v'], again: 89 }, 'one alone, day and night'); assert.deepEqual(year(['one', 'v']).night, ['one'], 'a drawn one goes with any light');
  assert.equal(chooseLoved(s, drawn, [], at('2026-06-01', '10:00')), undefined); assert.equal(chooseLoved(s, drawn, ['rested', 'gone', 'from another theme'], at('2026-06-01', '10:00')), undefined, 'none left to show: back to the usual');
});
