// What the moving pictures find in a picture, tried on small made-up ones.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { DRAWN } from '../src/app/living/drawn.ts';
import { ACROSS, CELLS, DOWN, near, on, read, soften, spots } from '../src/app/living/read.ts';
import { AIRS, STILLS, type Living } from '../src/core/types.ts';

(globalThis as { Path2D?: unknown }).Path2D ??= class {}; // only browsers have it
const { BURSTS, PAINT, tint } = await import('../src/app/living/draw.ts');

type RGB = [number, number, number];
/** A picture from a rule: x and y are shares of its width and height. */
function picture(at: (x: number, y: number, i: number) => RGB): Uint8ClampedArray { const d = new Uint8ClampedArray(CELLS * 4); for (let i = 0; i < CELLS; i++) d.set([...at((i % ACROSS + 0.5) / ACROSS, (Math.floor(i / ACROSS) + 0.5) / DOWN, i), 255], i * 4); return d; }
const grain = (c: RGB, i: number, by = 9): RGB => c.map(v => v + (i * 7919 % 13 - 6) / 6 * by) as RGB, share = (m: Uint8Array) => m.reduce((n, v) => n + v, 0) / CELLS;
const SKY: RGB = [150, 200, 235], SEA: RGB = [40, 130, 170], LAND: RGB = [110, 150, 70], DARK: RGB = [14, 20, 48];
const coast = (x: number, y: number, i: number): RGB => (y < 0.45 ? SKY : x < 0.6 ? grain(SEA, i) : grain(LAND, i));

test('sky, water and land are told apart, and the water never reaches the land or the sky', () => {
  const s = read(picture(coast)); assert.equal(s.hour, 'day'); assert.equal(s.air, 'glints'); assert.ok(on(s.sky, [0.3, 0.2]) && on(s.sky, [0.9, 0.2])); assert.ok(!on(s.sky, [0.3, 0.8]));
  assert.ok(on(s.water, [0.3, 0.8])); assert.ok(!on(s.water, [0.8, 0.8]) && !on(s.water, [0.3, 0.2])); assert.ok(s.shore.length > 10); assert.equal(s.drop, undefined); assert.equal(s.moon, undefined); assert.deepEqual(s.glows, []);
});
test('a plain backdrop is not water, however blue, and neither is a blue shirt', () => {
  const plain = read(picture((x, y, i) => (x > 0.4 && x < 0.9 && y > 0.3 && y < 0.9 ? grain(LAND, i) : [60, 110, 170]))); assert.equal(share(plain.water), 0);
  const shirt = read(picture((x, y, i) => (y < 0.4 ? SKY : Math.abs(x - 0.5) < 0.02 && Math.abs(y - 0.7) < 0.04 ? grain(SEA, i) : grain(LAND, i)))); assert.equal(share(shirt.water), 0); assert.equal(shirt.air, 'butterflies');
});
test('at night there are a moon, lights and fireflies, and no light is found on the two of them', () => {
  const night = (x: number, y: number, i: number): RGB => (Math.hypot((x - 0.7) * 1.56, y - 0.15) < 0.035 ? [245, 245, 250] : [[0.3, 0.7], [0.8, 0.7]].some(([a, b]) => Math.hypot((x - a!) * 1.56, y - b!) < 0.02) ? [255, 200, 90] : y > 0.55 ? grain([26, 40, 30], i, 3) : DARK);
  const s = read(picture(night)); assert.equal(s.hour, 'night'); assert.equal(s.air, 'fireflies'); assert.ok(s.moon && Math.hypot(s.moon[0] - 0.7, s.moon[1] - 0.15) < 0.03); assert.equal(s.glows.length, 2);
  assert.equal(read(picture(night), { a: [30, 70] }).glows.length, 1); assert.equal(read(picture(night), { still: ['lights'] }).glows.length, 0); assert.deepEqual(read(picture(night), { moon: [10, 20] }).moon, [0.1, 0.2]);
});
test('what has been noted about a picture wins over what was found', () => {
  const pic = picture(coast), at = (live: Living) => read(pic, live);
  assert.equal(share(at({ still: ['water'] }).water), 0); assert.equal(share(at({ still: ['sky'] }).sky), 0); assert.equal(at({ air: 'petals' }).air, 'petals'); assert.equal(at({ air: 'starlight' }).hour, 'night');
  const wet = at({ wet: [[0, 60], [30, 60], [30, 95], [0, 95]] }).water; assert.ok(on(wet, [0.15, 0.8])); assert.ok(!on(wet, [0.45, 0.8])); const low = at({ low: 20 }).sky; assert.ok(on(low, [0.3, 0.1]) && !on(low, [0.3, 0.3]));
  const inside = at({ air: 'indoors' }); assert.equal(share(inside.sky) + share(inside.water), 0); const under = read(picture((_, y, i) => grain([40, 170, 190 - y * 40], i)), { air: 'bubbles' }); assert.ok(share(under.water) > 0.8); assert.equal(share(under.sky), 0);
  const with2 = at({ a: [20, 75], b: [40, 75] }); assert.ok(!on(with2.water, [0.2, 0.75]) && !on(with2.water, [0.4, 0.75]) && on(with2.water, [0.3, 0.9]), 'the water keeps off the two of them'); assert.ok(near([0.2, 0.75], [0.22, 0.8]) && !near([0.2, 0.75], [0.3, 0.75]));
});
test('a waterfall is only ever one that has been pointed out, and only its pale part moves', () => {
  const pic = picture((x, y, i) => (y < 0.3 ? SKY : x > 0.6 && x < 0.66 && y < 0.6 ? [220, 240, 245] : y > 0.6 ? grain(SEA, i) : grain([90, 80, 70], i))); assert.equal(share(read(pic).fall), 0);
  const s = read(pic, { fall: [56, 30, 70, 60] }); assert.ok(on(s.fall, [0.63, 0.5])); assert.ok(!on(s.fall, [0.58, 0.5])); assert.ok(s.feet.length > 0 && s.feet.every(([, y]) => y > 0.5)); assert.deepEqual(s.drop, [0.56, 0.3, 0.7, 0.6]);
});
test('snow is known by day, and white clouds in the sky are not snow', () => {
  assert.equal(read(picture((_, y, i) => (y < 0.4 ? SKY : grain([236, 242, 250], i, 4)))).air, 'snow'); assert.notEqual(read(picture((x, y, i) => (y < 0.5 ? (Math.hypot(x - 0.5, y - 0.2) < 0.08 ? [250, 250, 252] : SKY) : grain(LAND, i)))).air, 'snow');
});
test('edges are soft, and nothing is added far outside them', () => {
  const m = new Uint8Array(CELLS); for (let y = 30; y < 50; y++) for (let x = 40; x < 80; x++) m[y * ACROSS + x] = 1; const s = soften(m);
  assert.equal(s[40 * ACROSS + 60], 255); assert.ok(s[30 * ACROSS + 60]! > 128 && s[30 * ACROSS + 60]! < 255); assert.ok(s[29 * ACROSS + 60]! > 0 && s[29 * ACROSS + 60]! < 90); assert.equal(s[20 * ACROSS + 60], 0); assert.equal(spots(m).length, 800);
});
test('any picture at all can be read, even one plain colour', () => { for (const c of [[0, 0, 0], [255, 255, 255], [40, 130, 170], [255, 0, 0]] as RGB[]) { const s = read(picture(() => c)); assert.ok(AIRS.includes(s.air)); assert.equal(share(s.fall), 0); } });
test('every drawn scene has its hints, and every hint makes sense', () => {
  const themes = new URL('../themes/', import.meta.url), ids = new Set(readdirSync(themes, { recursive: true }).flatMap(f => /scenes[\\/](\w+)-day\.svg$/.exec(String(f))?.[1] ?? [])); assert.ok(ids.size > 25);
  assert.deepEqual([...ids].sort(), Object.keys(DRAWN).sort()); for (const h of Object.values(DRAWN)) { for (const n of [...(h.wet ?? []).flat(), ...(h.fall ?? [])]) assert.ok(n >= 0 && n <= 100); for (const k of h.still ?? []) assert.ok(STILLS.includes(k)); if (h.fall) assert.ok(h.fall[0] < h.fall[2] && h.fall[1] < h.fall[3]); }
  assert.ok(!/rgb|#[0-9a-f]{6}/i.test(readFileSync(new URL('../src/app/living/drawn.ts', import.meta.url), 'utf8')));
});
test('every colour is one a browser understands, and every firework picture stays inside its burst', () => {
  const all = (x: unknown): string[] => (typeof x === 'string' ? [x] : Object.values(x as object).flatMap(all)); assert.ok(all(PAINT).length > 30);
  for (const c of all(PAINT)) assert.match(tint(c as never, 0.5), /^rgb\(\d{1,3} \d{1,3} \d{1,3} \/ 0\.5\)$/);
  assert.equal(BURSTS.length, 4); for (const b of BURSTS) { assert.ok(b.length > 20); for (const [x, y] of b) assert.ok(Math.abs(x) <= 1.3 && Math.abs(y) <= 1.5); }
});
