import test from 'node:test';
import assert from 'node:assert/strict';
import type { Entry } from '../src/core/types.ts';
import { timetable } from '../src/core/today.ts';
import { shortTime } from '../src/core/dates.ts';
import { shortLabel } from '../src/core/words.ts';
import settings from '../src/settings.json' with { type: 'json' };

const D = '2026-06-17'; let n = 0;
const e = (x: Partial<Entry>): Entry => ({ id: `e${++n}`, type: 'social', owner: 'a', allDay: !x.start, startDate: D, endDate: x.startDate ?? D, ...x });
const show = (entries: Entry[], clock: string | null = null, date = D) => {
  const t = timetable(entries, date, clock), say = (l: { entry: Entry; tail: string; done: boolean }[]) => l.map(s => [s.entry.title ?? s.entry.type, s.tail, s.done ? 'done' : ''].filter(Boolean).join(' ')).join('+');
  return { ...t, rows: t.rows.map(r => `${r.at || 'all day'} | ${r.both.length ? `both ${say(r.both)}` : `${say(r.a)} | ${say(r.b)}`}`) };
};

test('one row per time, in order, with a column each and shared plans on their own', () => {
  assert.deepEqual(show([e({ type: 'gaming', start: '20:00', end: '23:00' }), e({ type: 'clinic', start: '13:15' }), e({ owner: 'b', type: 'kids', start: '13:15', end: '14:00' }), e({ owner: 'both', title: 'Dinner', start: '18:30' }), e({ type: 'ward' }), e({ owner: 'b', type: 'work' })]).rows,
    ['all day | ward | work', '13:15 | clinic | kids to 2pm', '18:30 | both Dinner', '20:00 | gaming to 11pm | ']);
});

test('an unknown finish is never filled in, and never counts as over', () => {
  const t = show([e({ type: 'clinic', start: '08:00' }), e({ type: 'exercise', start: '09:00', end: '10:00' })], '22:00');
  assert.deepEqual(t.rows, ['all day |  | ', '08:00 | clinic | ', '09:00 | exercise to 10am done | ']);
});

test('the "now" line sits after what has started', () => {
  const list = [e({ type: 'ward' }), e({ owner: 'b', type: 'work' }), e({ type: 'clinic', start: '13:15' }), e({ type: 'gaming', start: '20:00' })];
  assert.deepEqual(['00:00', '13:14', '13:15', '23:00'].map(c => show(list, c).now), [1, 1, 2, 3]); assert.equal(show(list).now, -1);
  assert.equal(show([e({ type: 'clinic', start: '13:15' })], '09:00').now, 1, 'counts the row that says the other person has nothing on');
});

test('past midnight, several days, and weekends of a ward week', () => {
  const night = e({ type: 'weekend-work', start: '21:00', end: '07:30', endDate: '2026-06-18' }), late = e({ title: 'Party', start: '19:00', end: '01:00', endDate: '2026-06-18' });
  assert.deepEqual(show([night, late]).rows.slice(1), ['19:00 | Party to 1am | ', '21:00 | weekend-work to 7:30am | ']);
  assert.deepEqual(show([night, late], null, '2026-06-18').rows, ['all day |  | ', '00:00 | weekend-work to 7:30am | '], 'a late finish does not carry over, a night shift does');
  const trip = e({ type: 'away', owner: 'both', start: '09:00', end: '16:00', endDate: '2026-06-20' });
  assert.deepEqual([D, '2026-06-18', '2026-06-20'].map(d => show([trip], null, d).rows[0]), ['09:00 | both away to Sat', 'all day | both away', '00:00 | both away to 4pm']);
  assert.deepEqual(show([e({ type: 'ward', startDate: '2026-06-15', endDate: '2026-06-21' })], null, '2026-06-20').rows, []);
});

test('nothing on: for both, for one', () => {
  assert.deepEqual(show([]), { rows: [], now: -1, more: 0, idle: ['a', 'b'] });
  assert.deepEqual(show([e({ type: 'ward' })]).idle, ['b']); assert.deepEqual(show([e({ owner: 'both' })]).idle, []);
});

test('a very full day stays short: finished things go first, and the rest is counted', () => {
  const at = (h: number) => `${String(h).padStart(2, '0')}:00`, list = Array.from({ length: 9 }, (_, i) => e({ owner: i % 2 ? 'a' : 'b', title: `p${i}`, start: at(8 + i), end: at(9 + i) }));
  const t = show(list, '10:30'); assert.equal(t.rows.length, settings.today.rows); assert.equal(t.more, 3); assert.match(t.rows[0]!, /^10:00/); assert.match(show(list).rows[0]!, /^08:00/);
});

test('shorthand', () => {
  assert.deepEqual(['00:00', '09:00', '12:00', '13:15', '23:59'].map(t => shortTime(t)), ['12am', '9am', '12pm', '1:15pm', '11:59pm']); assert.deepEqual(['00:30', '09:00', '20:00'].map(t => shortTime(t, true)), ['0:30', '9:00', '20:00']);
  const late = timetable([e({ type: 'gaming', start: '20:00', end: '01:00', allDay: false, endDate: '2026-06-18' }), e({ type: 'away', start: '08:00', end: '15:00', allDay: false, endDate: '2026-06-20' })], '2026-06-17', null, true); assert.deepEqual(late.rows.flatMap(r => r.a.map(x => x.tail)), ['到周六', '到1:00']);
  assert.equal(shortLabel(e({ type: 'appointment', brief: true })), 'Appt'); assert.equal(shortLabel(e({ title: 'Dentist', type: 'appointment' })), 'Dentist'); assert.equal(shortLabel(e({ type: 'oncall' }), {}, '2026-06-20'), 'On call');
  assert.equal(shortLabel(e({ type: 'ward' }), { ward: { short: 'Deck' } }), 'Deck');
  for (const [k, l] of Object.entries(settings.labels)) assert.ok(l.short && l.short.length <= 9, k);
});
