// Calendar-day arithmetic plus the one place that knows about Melbourne time.
// A phone or Google account set to another time zone makes no difference.
import { melbourne } from './wall.ts';
export { melbourne };
const DAY = 86_400_000;

const utc = (d: string) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10));
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export const isDate = (s: unknown): s is string =>
  typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && !Number.isNaN(utc(s)) && iso(utc(s)) === s;
export const isTime = (s: unknown): s is string => typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);

export const addDays = (d: string, n: number) => iso(utc(d) + n * DAY);
export const daysBetween = (from: string, to: string) => Math.round((utc(to) - utc(from)) / DAY);
/** 0 = Monday ... 6 = Sunday */
export const weekday = (d: string) => (new Date(utc(d)).getUTCDay() + 6) % 7;
export const isWeekend = (d: string) => weekday(d) > 4;
export const mondayOf = (d: string) => addDays(d, -weekday(d));
export const range = (from: string, count: number) => Array.from({ length: count }, (_, i) => addDays(from, i));

export const minutes = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3, 5);
export const clock = (mins: number) =>
  `${String(Math.floor(mins / 60) % 24).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;

/** The instant a Melbourne wall clock shows this date and time. In the skipped spring hour, moves forward. */
export function instant(date: string, time: string): number {
  const wanted = utc(date) + minutes(time) * 60_000;
  const wallAt = (ms: number) => { const m = melbourne(ms); return utc(m.date) + minutes(m.time) * 60_000; };
  const first = wanted - (wallAt(wanted) - wanted);
  const second = wanted - (wallAt(first) - first);
  return wallAt(second) === wanted ? second : Math.max(first, second);
}

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const dayName = (d: string) => DAYS[weekday(d)]!;
export const dayShort = (d: string) => dayName(d).slice(0, 3);
export const dayNumber = (d: string) => +d.slice(8, 10);
export const monthName = (m: string) => `${new Intl.DateTimeFormat('en-AU', { month: 'long', timeZone: 'UTC' }).format(new Date(`${m}-01T00:00:00Z`))} ${m.slice(0, 4)}`;
export const longDate = (d: string) => `${dayName(d)} ${dayNumber(d)} ${MONTHS[+d.slice(5, 7) - 1]}`;
export const shortDate = (d: string) => `${dayShort(d)} ${dayNumber(d)} ${MONTHS[+d.slice(5, 7) - 1]!.slice(0, 3)}`;
/** Beside a plan read in Chinese: "12月29日 周二". */
export const dateZh = (d: string) => `${+d.slice(5, 7)}月${dayNumber(d)}日 周${'一二三四五六日'[weekday(d)]}`;

export function relativeDate(d: string, today: string): string {
  const n = daysBetween(today, d);
  return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : longDate(d);
}

export function sayTime(t: string): string {
  const m = minutes(t), h = Math.floor(m / 60), mm = m % 60;
  return `${h % 12 || 12}${mm ? ':' + String(mm).padStart(2, '0') : ''} ${h < 12 ? 'am' : 'pm'}`;
}

/** For the timetable: "9am", "1:15pm", or "21:15" beside plans read in Chinese. */
export const shortTime = (t: string, zh = false) => (zh ? t.replace(/^0/, '') : sayTime(t).replace(' ', ''));

export function agoText(from: number, now: number): string {
  const min = Math.max(0, Math.floor((now - from) / 60_000));
  if (min < 1) return 'just now';
  if (min < 60) return `${min} min ago`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} hour${h > 1 ? 's' : ''} ago`;
  const d = Math.floor(h / 24);
  return `${d} day${d > 1 ? 's' : ''} ago`;
}
