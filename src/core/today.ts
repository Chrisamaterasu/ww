// One day as a short timetable: what is on, for whom, in the order of the clock.
import settings from '../settings.json' with { type: 'json' };
import type { Entry, PersonId } from './types.ts';
import { addDays, dateZh, dayShort, shortTime } from './dates.ts';
import { covers } from './week.ts';

/** tail: when it finishes, only if that is known. done: it has a known finish, and that has passed. */
export interface Slot { entry: Entry; tail: string; done: boolean }
/** at: when it starts, or empty for all day. A plan for both people gets a row of its own. */
export interface Row { at: string; a: Slot[]; b: Slot[]; both: Slot[] }
/** now: how many rows have started, or -1 on any other day. more: plans left out to keep it short. idle: who has nothing on. */
export interface Timetable { rows: Row[]; now: number; more: number; idle: PersonId[] }

function place(e: Entry, date: string, zh: boolean): { at: string; tail: string } {
  const to = (t: string) => (zh ? `到${t}` : `to ${t}`);
  if (e.allDay || !e.start) return { at: '', tail: '' };
  if (e.startDate < date) return e.end && e.endDate === date ? { at: '00:00', tail: to(shortTime(e.end, zh)) } : { at: '', tail: '' };
  if (!e.end) return { at: e.start, tail: '' };
  return { at: e.start, tail: to(e.endDate > addDays(date, 1) ? (zh ? dateZh(e.endDate).slice(-2) : dayShort(e.endDate)) : shortTime(e.end, zh)) };
}

const count = (r: Row) => r.a.length + r.b.length + r.both.length;
const over = (r: Row) => r.at !== '' && [...r.a, ...r.b, ...r.both].every(s => s.done);

/** clock: the time in Melbourne when the day is today, otherwise null. */
export function timetable(entries: Entry[], date: string, clock: string | null, zh = false): Timetable {
  const rows: Row[] = [];
  for (const entry of entries.filter(e => covers(e, date))) {
    const { at, tail } = place(entry, date, zh), shared = entry.owner === 'both';
    const done = !!clock && !!entry.end && !entry.allDay && entry.endDate === date && entry.end <= clock;
    let row = rows.find(r => r.at === at && !!r.both.length === shared && !(shared && at));
    if (!row) rows.push(row = { at, a: [], b: [], both: [] });
    row[entry.owner as PersonId | 'both'].push({ entry, tail, done });
  }
  rows.sort((x, y) => x.at.localeCompare(y.at) || x.both.length - y.both.length);
  // Short on purpose. What is already over goes first, then the end of the day.
  let more = 0;
  while (rows.length > settings.today.rows) {
    const i = rows.findIndex(over);
    more += count(rows.splice(i < 0 ? rows.length - 1 : i, 1)[0]!);
  }
  // Someone with nothing on still gets a place to say so.
  const idle = (['a', 'b'] as const).filter(who => !rows.some(r => r[who].length || r.both.length));
  if (idle.length === 1 && !rows.some(r => !r.at && !r.both.length)) rows.unshift({ at: '', a: [], b: [], both: [] });
  return { rows, idle, now: clock ? rows.filter(r => r.at <= clock).length : -1, more };
}
