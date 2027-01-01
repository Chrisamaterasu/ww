// The month at the top of Plans: which days it shows, and what it marks on them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Entry, Snapshot } from '../src/core/types.ts';
import { marks, month, monthDays, pickDay, plansOn, thisMonth, turnMonth } from '../src/core/month.ts';

const plan = (id: string, owner: 'a' | 'b' | 'both', from: string, more: Partial<Entry> = {}): Entry => ({ id, type: 'social', owner, allDay: true, startDate: from, endDate: from, ...more });
const snap = (more: Partial<Snapshot> = {}) => ({ me: 'b', today: '2026-06-17', entries: [], later: [], open: [], why: { a: {}, b: {} }, people: { a: { name: 'Kit' }, b: { name: 'Robin', quick: { type: 'work', title: 'Tower', ahead: ['2026-09-02'] } } }, ...more }) as unknown as Snapshot;

test('a month starts on a Monday, and has a sixth row only when it needs one', () => {
  assert.deepEqual([monthDays('2026-06').length, monthDays('2026-06')[0], monthDays('2026-06').at(-1)], [35, '2026-06-01', '2026-07-05']);
  assert.deepEqual([monthDays('2026-08').length, monthDays('2026-08')[0], monthDays('2026-08').at(-1)], [42, '2026-07-27', '2026-09-06']);
  assert.deepEqual([monthDays('2027-02').length, monthDays('2027-02')[0]], [28, '2027-02-01']);
  for (let m = 1; m <= 12; m++) for (const y of [2026, 2027, 2028]) { const id = `${y}-${String(m).padStart(2, '0')}`, d = monthDays(id); assert.equal(d.length % 7, 0); assert.equal(new Set(d).size, d.length); assert.ok(d.includes(`${id}-01`) && d.includes(`${id}-28`)); }
});

test('a dot for whoever is in it, both for a shared plan, a star to look forward to, and nothing for a hidden one', () => {
  const s = snap({ entries: [plan('1', 'a', '2026-06-18'), plan('2', 'both', '2026-06-19'), plan('3', 'both', '2026-06-20', { forward: true }), plan('4', 'b', '2026-06-21', { hidden: true }), plan('5', 'a', '2026-06-22', { endDate: '2026-06-24' })], why: { a: { '2026-06-25': ['Errands'] }, b: {} } as never });
  assert.deepEqual(marks(s, '2026-06-18'), { star: false, who: ['a'] }); assert.deepEqual(marks(s, '2026-06-19').who, ['a', 'b']);
  assert.equal(marks(s, '2026-06-20').star, true); assert.deepEqual(marks(s, '2026-06-21'), { star: false, who: [] });
  assert.deepEqual([marks(s, '2026-06-23').who, marks(s, '2026-06-25').who, marks(s, '2026-06-26').who], [['a'], ['a'], []]);
});

test('plans far ahead are on their day too, and one that is in both lists is there once', () => {
  const far = plan('9', 'both', '2026-09-12'), twice = plan('7', 'a', '2026-07-18', { endDate: '2026-07-22' }), s = snap({ entries: [twice], later: [twice, far] });
  assert.deepEqual(plansOn(s, '2026-09-12').map(e => e.id), ['9']); assert.equal(plansOn(s, '2026-07-21').length, 1); assert.deepEqual(marks(s, '2026-09-02').who, ['b'], 'days tapped in far ahead');
});

test('the arrows stop at this month and at the furthest a plan can go, and a tap outside the month turns to it', () => {
  const s = snap(); thisMonth(); turnMonth(s, -1); assert.equal(month.at, '', 'nothing before this month');
  turnMonth(s, 1); assert.deepEqual([month.at, month.pick], ['2026-07', '2026-07-01']); turnMonth(s, -1); assert.deepEqual([month.at, month.pick], ['2026-06', '2026-06-17']);
  for (let i = 0; i < 30; i++) turnMonth(s, 1); assert.equal(month.at, '2027-07');
  thisMonth(); pickDay(s, '2026-07-03'); assert.deepEqual([month.at, month.pick], ['2026-07', '2026-07-03']); pickDay(s, '2026-06-10'); assert.equal(month.pick, '2026-07-03', 'days gone by stay put'); thisMonth();
});
