// How busy is a day, how charged is a person, and which evenings are open.
import settings from '../settings.json' with { type: 'json' };
import type { BatteryWord, DayLevel, Entry, EntryType, Level, PersonId, Quick } from './types.ts';
import { addDays, isWeekend, minutes } from './dates.ts';

const points = settings.points as Record<EntryType, number>, onWard = settings.onWard as Partial<Record<EntryType, number>>, atLeast = settings.atLeast as Partial<Record<EntryType, number>>;
/** Quietest first. */
export const LEVELS: Level[] = ['free', 'light', 'steady', 'busy', 'flat'];

export const isFor = (e: Entry, who: PersonId) => e.owner === who || e.owner === 'both';

/** A day of the kind this person adds by tapping. Any plan with that name is one, however it got there. */
export const isQuick = (e: Entry, q: Quick, who: PersonId, date: string) => !e.outside && e.type === q.type && (e.title ?? '').trim().toLowerCase() === q.title.toLowerCase() && isFor(e, who) && covers(e, date);

/** Does this entry count on this day? */
export function covers(e: Entry, date: string): boolean {
  if (date < e.startDate || date > e.endDate) return false;
  if (e.type === 'ward' && isWeekend(date)) return false;
  const tail = !e.allDay && date === e.endDate && e.endDate > e.startDate;
  return !(tail && e.end && minutes(e.end) <= minutes(settings.overnightCountsAfter));
}

export const pointsFor = (e: Entry, date: string) =>
  points[e.type === 'oncall' && isWeekend(date) ? 'weekend-oncall' : e.type] ?? points.other;

export function levelFor(total: number): Level {
  const { light, steady, busy, flat } = settings.levels;
  return total >= flat ? 'flat' : total >= busy ? 'busy' : total >= steady ? 'steady' : total >= light ? 'light' : 'free';
}

function theirs(entries: Entry[], who: PersonId, date: string): Entry[] {
  return entries.filter(e => !e.hidden && isFor(e, who) && covers(e, date));
}

export function dayLevel(entries: Entry[], who: PersonId, date: string, own?: Level): DayLevel {
  const day = theirs(entries, who, date);
  const kind = day.some(e => e.type === 'away') ? 'away' : day.some(e => e.type === 'leave') ? 'leave' : 'normal';
  // A day of other work during a ward week, or a week of clinics, makes the day fuller, but isn't a second whole day.
  const allWeek = (e: Entry) => e.type === 'ward' || (e.type === 'clinic' && e.endDate > e.startDate), ward = day.some(allWeek);
  const level = own ?? levelFor(Math.max(day.reduce((n, e) => n + (allWeek(e) ? points.ward : (ward ? onWard[e.type] : undefined) ?? pointsFor(e, date)), 0), ...day.map(e => atLeast[e.type] ?? 0)));
  return own ? { level, kind, set: true } : { level, kind };
}

/** The level the battery uses: rest is not work, and leave is always a free day. */
export function batteryDay(entries: Entry[], who: PersonId, date: string, own?: Level): Level {
  if (own) return own;
  const day = theirs(entries, who, date);
  if (day.some(e => e.type === 'leave')) return 'free';
  return dayLevel(day.filter(e => !settings.battery.ignore.includes(e.type)), who, date).level;
}

export function batteryPercent(previousDays: Level[]): number {
  return previousDays.reduce((n, l) => Math.min(100, Math.max(0, n + settings.battery.change[l])), settings.battery.start);
}

export function batteryWord(percent: number): BatteryWord {
  const b = settings.battery;
  return percent >= b.charged ? 'charged' : percent >= b.good ? 'good' : percent >= b.average ? 'average' : percent >= b.tired ? 'tired' : 'very-tired';
}

export function guessBattery(entries: Entry[], who: PersonId, today: string, own: Record<string, Level> = {}): number {
  const n = settings.battery.days;
  return batteryPercent(Array.from({ length: n }, (_, i) => addDays(today, i - n)).map(d => batteryDay(entries, who, d, own[d])));
}

function blocksEvening(e: Entry, date: string): boolean {
  const ev = settings.evening;
  if (e.type === 'oncall' || e.type === 'weekend-oncall' || e.type === 'away') return true;
  if (e.allDay) return !ev.allDayLeavesEveningOpen.includes(e.type);
  const from = date === e.startDate ? minutes(e.start ?? '00:00') : 0;
  if (from >= minutes(ev.end)) return false;
  if (!e.end) return from >= minutes(ev.unknownFinishBlocksFrom);
  return (date === e.endDate ? minutes(e.end) : 24 * 60) > minutes(ev.start);
}

/** What this person's evening is taken up with, if anything: the latest thing to start. */
export const eveningPlan = (entries: Entry[], who: PersonId, date: string): Entry | undefined =>
  theirs(entries, who, date).filter(e => blocksEvening(e, date)).sort((x, y) => (y.start ?? '').localeCompare(x.start ?? ''))[0];

/** Free for both. Says nothing about whether anyone feels like doing anything with it. */
export const eveningOpen = (entries: Entry[], date: string) =>
  !entries.some(e => !e.hidden && covers(e, date) && blocksEvening(e, date));

export function nextCountdown(entries: Entry[], today: string): Entry | null {
  return entries
    .filter(e => e.forward && e.owner === 'both' && !e.hidden && e.startDate >= today)
    .sort((x, y) => (x.startDate + (x.start ?? '')).localeCompare(y.startDate + (y.start ?? '')))[0] ?? null;
}

/** Types from the words in a title, for entries that arrive from someone's own calendar. */
/** English words must stand alone; Chinese is written without spaces, so there it is enough to appear. */
export function guessType(title: string): EntryType {
  const words = ` ${title.toLowerCase().replace(/[^a-z0-9'-]+/g, ' ')} `;
  for (const [type, list] of Object.entries(settings.guessType))
    if (list.some(w => (/^[a-z]/.test(w) ? words.includes(` ${w} `) || words.includes(` ${w}s `) : title.includes(w)))) return type as EntryType;
  return 'other';
}
