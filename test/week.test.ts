import test from 'node:test';
import assert from 'node:assert/strict';
import settings from '../src/settings.json' with { type: 'json' };
import type { Entry, EntryType, Level } from '../src/core/types.ts';
import { addDays } from '../src/core/dates.ts';
import { batteryPercent, batteryWord, dayLevel, eveningPlan, eveningOpen, guessBattery, guessType, nextCountdown } from '../src/core/week.ts';
import { batteryText, dayWords, feelingText, labelsFor, labelsZh, nthDay, timeText } from '../src/core/words.ts';

const MON = '2026-06-15', SAT = '2026-06-20';
let n = 0;
const e = (type: EntryType, x: Partial<Entry> = {}): Entry => {
  const startDate = x.startDate ?? MON;
  return { id: `t${n++}`, type, owner: 'a', allDay: !x.start, startDate, endDate: startDate, ...x };
};
const level = (types: EntryType[], date = MON) => dayWords(dayLevel(types.map(t => e(t, { startDate: date })), 'a', date));

test('busy levels from the brief', () => {
  assert.equal(level(['clinic']), 'Busy', 'a clinic by itself is a busy day');
  assert.equal(level(['clinic', 'social']), 'Busy', 'dinner after a clinic is still only busy');
  assert.equal(level(['ward', 'gaming']), 'Busy');
  assert.equal(level(['ward', 'clinic']), 'Flat out');
  assert.equal(level(['ward', 'oncall']), 'Flat out');
  assert.equal(level(['weekend-oncall'], SAT), 'Busy');
  assert.equal(level(['weekend-work'], SAT), 'Busy');
  assert.equal(level([]), 'Free');
});

test('an ordinary ward or work day is steady, and something on top makes it busy', () => {
  assert.equal(level(['ward']), 'Steady'); assert.equal(level(['work']), 'Steady');
  assert.equal(level(['ward', 'work']), 'Busy', 'other work in a ward week fills the day, but is not a second one');
  const maps = e('clinic', { endDate: '2026-06-19' }), says = (...more: Entry[]) => dayLevel([maps, ...more], 'a', MON).level; assert.deepEqual([says(), says(e('work')), says(e('clinic'))], ['busy', 'busy', 'flat'], 'a whole week of clinics takes other work the way a ward week does');
  assert.equal(level(['work', 'clinic']), 'Flat out'); assert.equal(level(['ward', 'work', 'clinic']), 'Flat out'); assert.equal(level(['work', 'work']), 'Flat out');
});

test('whose evening is taken, and by what', () => {
  const list = [e('ward', { endDate: '2026-06-19' }), e('clinic', { start: '13:15' }), e('social', { start: '19:00', title: 'Dinner' }), e('gaming', { start: '20:30', owner: 'b' }), e('social', { start: '18:30', startDate: '2026-06-16', hidden: true })];
  assert.equal(eveningPlan(list, 'a', MON)?.title, 'Dinner'); assert.equal(eveningPlan(list, 'b', MON)?.type, 'gaming');
  assert.equal(eveningPlan(list, 'a', '2026-06-16'), undefined, 'ward week alone leaves the evening free, and a hidden plan is not given away');
  assert.equal(eveningPlan([e('ward'), e('clinic', { start: '13:15' })], 'a', MON), undefined, 'flat out, with the evening free');
});

test('on call entered on a Saturday scores as weekend on call', () => {
  const day = [e('oncall', { startDate: SAT }), e('gaming', { startDate: SAT })];
  assert.equal(dayLevel(day, 'a', SAT).level, 'flat');
});

test('recharge, leave and away add nothing; away wins; leave shows its level', () => {
  assert.equal(level(['recharge']), 'Free');
  assert.equal(level(['away', 'work']), 'Away');
  assert.equal(level(['leave']), 'Leave, free');
  assert.equal(level(['leave', 'appointment']), 'Leave, light');
});

test('an own level wins, and shared entries count for both', () => {
  assert.deepEqual(dayLevel([e('ward')], 'a', MON, 'free'), { level: 'free', kind: 'normal', set: true });
  const both = [e('social', { owner: 'both' })];
  assert.equal(dayLevel(both, 'a', MON).level, 'light');
  assert.equal(dayLevel(both, 'b', MON).level, 'light');
  assert.equal(dayLevel([e('ward')], 'b', MON).level, 'free');
});

test('a ward week covers Monday to Friday only', () => {
  const ward = [e('ward', { endDate: '2026-06-21' })];
  assert.equal(dayLevel(ward, 'a', '2026-06-19').level, 'steady');
  assert.equal(dayLevel(ward, 'a', '2026-06-20').level, 'free');
  assert.equal(dayLevel(ward, 'a', '2026-06-21').level, 'free');
});

test('a late finish does not make tomorrow busy, a night shift does', () => {
  const late = e('social', { start: '19:00', end: '01:00', endDate: '2026-06-16' });
  const night = e('work', { start: '21:00', end: '07:30', endDate: '2026-06-16' });
  assert.equal(dayLevel([late], 'a', '2026-06-16').level, 'free');
  assert.equal(dayLevel([night], 'a', '2026-06-16').level, 'steady');
});

test('battery examples from the brief', () => {
  const f = (free: number, x: Level, k: number) => batteryPercent([...Array(free).fill('free'), ...Array(k).fill(x)]);
  assert.equal(f(2, 'busy', 5), 50);
  assert.equal(f(3, 'flat', 4), 0);
  assert.equal(batteryWord(f(2, 'busy', 5)), 'average'); assert.equal(batteryWord(f(3, 'flat', 4)), 'very-tired');
  assert.deepEqual([100, 80, 79, 60, 59, 40, 39, 15, 14, 0].map(batteryWord),
    ['charged', 'charged', 'good', 'good', 'average', 'average', 'tired', 'tired', 'very-tired', 'very-tired']);
});

test('battery reads the seven days before today, ignores rest, and treats leave as free', () => {
  const today = '2026-06-22'; // the week before is 15 to 21 June
  const wards = [e('ward', { endDate: '2026-06-19' })];
  assert.equal(guessBattery(wards, 'a', today), 100); // 80, five steady = 55, two free = 100 at most
  const games = [0, 1, 2, 3, 4].map(i => e('gaming', { startDate: `2026-06-${15 + i}` }));
  assert.equal(guessBattery([...wards, ...games], 'a', today), 100);
  const clinics = [0, 1, 2, 3, 4].map(i => e('clinic', { startDate: `2026-06-${15 + i}` })); assert.equal(guessBattery([...wards, ...clinics], 'a', today), 60, 'five flat out empties it, two free days fill it a little');
  const leave = [e('leave', { endDate: '2026-06-21' }), ...wards];
  assert.equal(guessBattery(leave, 'a', today), 100);
  assert.equal(guessBattery([e('ward', { startDate: today })], 'a', today), 100, 'today itself is not counted');
});

test('a guess always says probably and an answer never does', () => {
  for (const word of ['charged', 'good', 'average', 'tired', 'very-tired'] as const) {
    assert.match(batteryText({ word, percent: 1, guess: true }), /^Probably /);
    assert.doesNotMatch(batteryText({ word, percent: 1, guess: false }), /probably/i);
  }
});

test('open evenings', () => {
  assert.ok(eveningOpen([], MON));
  assert.ok(eveningOpen([e('ward'), e('work', { owner: 'b' })], MON), 'a work day leaves the evening alone');
  assert.ok(!eveningOpen([e('oncall')], MON), 'on call is never open');
  assert.ok(!eveningOpen([e('weekend-oncall', { startDate: SAT })], SAT));
  assert.ok(!eveningOpen([e('gaming', { start: '20:00' })], MON));
  assert.ok(!eveningOpen([e('exercise', { owner: 'b', start: '17:30', end: '18:30' })], MON));
  assert.ok(eveningOpen([e('exercise', { start: '17:00', end: '18:00' })], MON));
  assert.ok(eveningOpen([e('clinic', { start: '13:15' })], MON));
  assert.ok(!eveningOpen([e('driving', { start: '16:00' })], MON), 'no known finish, so not claimed as open');
  assert.ok(!eveningOpen([e('away', { endDate: '2026-06-17' })], '2026-06-16'));
});

test('an unknown finish is never filled in', () => {
  assert.equal(timeText(e('clinic', { start: '13:15' })), 'from 1:15 pm');
  const zh = (more: object) => timeText(e('clinic', more), undefined, true); assert.deepEqual([zh({ start: '19:30' }), zh({ start: '08:00', end: '12:00' }), zh({ start: '13:15', end: '00:30', endDate: addDays(e('clinic').startDate, 1) }), zh({ start: '20:00', end: '15:00', endDate: '2099-01-02' }), zh({ allDay: true })], ['晚上7:30开始', '上午8点到中午12点', '下午1:15到第二天凌晨0:30', '晚上8点到1月2日下午3点', '']);
  assert.equal(timeText(e('away', { start: '20:00', end: '15:00', endDate: '2026-06-21' })), '8 pm to 3 pm on Sun 21 Jun', 'a trip with times says which day it ends');
  assert.equal(nthDay(3, 5), 'Day 3 of 5'); assert.equal(nthDay(3, 5, true), '第3天，共5天');
  assert.equal(timeText(e('clinic', { start: '08:30', end: '12:00' })), '8:30 am to 12 pm');
});

test('labels: fun title, plain meaning, theme override, own words', () => {
  assert.deepEqual(labelsFor(e('ward', { site: 'Northside' })), { title: 'Hospital quest', under: 'Ward week, Northside' });
  assert.equal(labelsFor(e('ward'), { ward: { title: 'All hands' } }).title, 'All hands');
  assert.deepEqual(labelsFor(e('appointment', { title: 'Dentist' })), { title: 'Dentist', under: 'Appointment' });
  assert.deepEqual(labelsFor(e('appointment', { brief: true })), { title: 'Appointment', under: '' });
  const out = (title?: string) => labelsFor(e('social', title ? { title } : {})).under;
  assert.deepEqual([out('Dinner with Sam'), out('Fancy dinner'), out('Brunch'), out('dessert '), out('Big parade'), out(), out('Dinnerware sale')], ['Dinner', 'Dinner', '', '', 'Social', 'Seeing friends', 'Social'], 'a meal says which one, once');
  assert.equal(labelsFor(e('social', { title: 'Lunch with Sam' }), labelsZh).under, '午餐');
});

test('feelings read as a sentence', () => {
  assert.equal(feelingText({ how: 'tough', needs: ['space'], imOkay: true }), "Tough day, need space, I'm okay");
  assert.equal(feelingText({ needs: ['hug', 'quiet'] }), 'Need quiet and a hug');
  assert.equal(feelingText(null), '');
});

test('countdown uses the nearest shared plan that is looked forward to', () => {
  const list = [
    e('social', { owner: 'both', forward: true, startDate: '2026-07-01', title: 'Later' }),
    e('social', { owner: 'both', forward: true, startDate: '2026-06-18', title: 'Sooner' }),
    e('social', { owner: 'both', startDate: '2026-06-16' }), e('social', { forward: true, startDate: '2026-06-16' }),
    e('social', { owner: 'both', forward: true, startDate: '2026-06-01', title: 'Past' }),
  ];
  assert.equal(nextCountdown(list, MON)?.title, 'Sooner');
  assert.equal(nextCountdown([], MON), null);
});

test('types guessed from titles', () => {
  const g = Object.fromEntries(['Pilates', 'Gym with Jo', 'Drop-off', 'Pick up Mum', 'Violin', 'Dentist', 'Doctors', 'Book club', 'Gymnastics show', 'Mumbai call'].map(t => [t, guessType(t)]));
  assert.deepEqual(g, { Pilates: 'exercise', 'Gym with Jo': 'exercise', 'Drop-off': 'driving', 'Pick up Mum': 'driving', Violin: 'kids', Dentist: 'appointment', Doctors: 'appointment', 'Book club': 'other', 'Gymnastics show': 'other', 'Mumbai call': 'other' });
});

test('every kind of plan has a name in both languages', () => {
  for (const [type, l] of Object.entries(settings.labels)) { const zh = (settings.labelsZh as Record<string, typeof l>)[type]; for (const k of ['title', 'under', 'short'] as const) assert.match(zh?.[k] ?? '', /\p{Script=Han}/u, `${type} ${k}`); }
  assert.equal(guessType('下午3点看牙'), 'appointment'); assert.equal(guessType('Dinner with Jo'), 'social'); assert.equal(guessType('琴课'), 'kids');
});
