import test from 'node:test';
import assert from 'node:assert/strict';
import { choose, moment, sun } from '../src/core/scene.ts';
import { readable } from '../src/app/photo.ts';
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

test('with everything switched off there is still a picture', () => {
  assert.ok(drawn.includes(choose({ off: [...drawn], photos: [] }, drawn, at('2026-06-17', '10:00')))); assert.ok(drawn.includes(choose(none, drawn, at('2026-01-01', '00:10'))));
});

test('words on a photo: bright gets dark words, dark gets pale ones, and a mixed one gets a veil', () => {
  const fill = (...c: [number, number, number][]) => Array.from({ length: 100 }, (_, i) => c[i % c.length]!);
  assert.deepEqual(readable(fill([235, 240, 245]), false), { ink: 'dark', veil: 0 }); assert.deepEqual(readable(fill([20, 24, 60]), true), { ink: 'light', veil: 0 });
  assert.ok(readable(fill([240, 240, 240], [20, 20, 20]), false).veil > 0.3);
});
