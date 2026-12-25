import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, agoText, daysBetween, instant, isDate, melbourne, mondayOf, sayTime, weekday } from '../src/core/dates.ts';

test('change of year', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(mondayOf('2027-01-01'), '2026-12-28');
  assert.equal(daysBetween('2026-12-26', '2027-01-02'), 7);
  assert.ok(isDate('2028-02-29') && !isDate('2027-02-29'));
});

test('Melbourne midnight, whatever the device thinks', () => {
  // 1 pm UTC is midnight in Melbourne in summer but only 11 pm in Brisbane.
  assert.deepEqual(melbourne(Date.UTC(2026, 11, 26, 13, 0)), { date: '2026-12-27', time: '00:00' });
  assert.deepEqual(melbourne(Date.UTC(2026, 11, 26, 12, 59)), { date: '2026-12-26', time: '23:59' });
  assert.deepEqual(melbourne(Date.UTC(2026, 5, 15, 14, 0)), { date: '2026-06-16', time: '00:00' });
});

test('daylight saving starts and ends', () => {
  // Starts Sunday 4 October 2026: 23-hour day. Ends Sunday 4 April 2027: 25-hour day.
  const hours = (a: string, b: string) => (instant(b, '00:00') - instant(a, '00:00')) / 3_600_000;
  assert.equal(hours('2026-10-04', '2026-10-05'), 23);
  assert.equal(hours('2027-04-04', '2027-04-05'), 25);
  assert.equal(hours('2026-06-15', '2026-06-16'), 24);
  assert.deepEqual(melbourne(instant('2026-10-04', '09:00')), { date: '2026-10-04', time: '09:00' });
  assert.deepEqual(melbourne(instant('2026-10-04', '02:30')), { date: '2026-10-04', time: '03:30' }, 'a time that does not exist moves forward');
  assert.deepEqual(melbourne(instant('2027-04-04', '19:00')), { date: '2027-04-04', time: '19:00' });
  assert.equal(addDays('2026-10-03', 1), '2026-10-04');
});

test('words', () => {
  assert.equal(weekday('2026-12-26'), 5);
  assert.equal(sayTime('00:05'), '12:05 am');
  assert.equal(sayTime('12:00'), '12 pm');
  assert.equal(agoText(0, 3 * 60_000), '3 min ago');
  assert.equal(agoText(0, 20_000), 'just now');
});
