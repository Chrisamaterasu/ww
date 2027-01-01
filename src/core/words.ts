// Turning entries and feelings into words. A theme may override the labels.
import settings from '../settings.json' with { type: 'json' };
import type { BatteryView, DayLevel, Entry, EntryType, Feeling, LevelNames, OwnWords } from './types.ts';
import { addDays, dayNumber, isWeekend, sayTime, shortDate } from './dates.ts';

export const labelsZh: Labels = settings.labelsZh;
export type Labels = Partial<Record<EntryType, { title?: string; under?: string; short?: string }>>;

const kindOn = (e: Entry, date: string): EntryType => (e.type === 'oncall' && isWeekend(date) ? 'weekend-oncall' : e.type);
/** One or two words for the timetable. Someone's own words win. */
export const shortLabel = (e: Entry, theme: Labels = {}, date = e.startDate) =>
  e.translated?.title || e.title || (theme[kindOn(e, date)]?.short ?? settings.labels[kindOn(e, date)].short);

/** What kind of thing it is, in plain words. A meal says which one, unless its name is only that already, and anything else out with a name of its own isn't always with friends. */
function plainly(e: Entry, usual: string): string {
  if (e.type !== 'social' || !e.title) return usual;
  const zh = /\p{Script=Han}/u.test(usual), meal = Object.entries(settings.meals).find(([en]) => new RegExp(`\\b${en}\\b`, 'i').test(e.title!));
  if (!meal) return zh ? usual : settings.labels.social.named;
  const word = zh ? meal[1] : meal[0][0]!.toUpperCase() + meal[0].slice(1); return (e.translated?.title || e.title).trim().toLowerCase() === word.toLowerCase() ? '' : word;
}
export function labelsFor(e: Entry, theme: Labels = {}, date = e.startDate): { title: string; under: string } {
  const type = kindOn(e, date);
  const base = settings.labels[type], over = theme[type];
  const plain = plainly(e, over?.under ?? base.under);
  // An entry in someone's own words keeps them; the plain meaning goes underneath.
  const title = e.translated?.title || e.title || (e.brief ? plain : over?.title ?? base.title);
  const under = [e.brief ? '' : plain, e.site].filter(Boolean).join(/\p{Script=Han}/u.test(plain) ? '，' : ', ');
  return { title, under };
}

/** Only ever states times that are known. */
export function timeText(e: Entry, date = e.startDate, zh = false): string {
  if (zh) return timeZh(e, date);
  if (e.allDay || !e.start) return e.type === 'other' || e.type === 'social' ? 'All day' : '';
  const overnight = e.endDate > e.startDate;
  if (overnight && date > e.startDate) return e.end && date === e.endDate ? `until ${sayTime(e.end)}` : 'continues';
  if (!e.end) return `from ${sayTime(e.start)}`;
  return `${sayTime(e.start)} to ${sayTime(e.end)}${e.endDate > addDays(e.startDate, 1) ? ` on ${shortDate(e.endDate)}` : overnight ? ' next day' : ''}`;
}

function clockZh(t: string): string {
  const [h, m] = t.split(':').map(Number) as [number, number], part = h < 6 ? '凌晨' : h < 12 ? '上午' : h === 12 ? '中午' : h < 18 ? '下午' : '晚上';
  return `${part}${h > 12 ? h - 12 : h}${m ? `:${String(m).padStart(2, '0')}` : '点'}`;
}
function timeZh(e: Entry, date: string): string {
  if (e.allDay || !e.start) return e.type === 'other' || e.type === 'social' ? '全天' : '';
  const overnight = e.endDate > e.startDate;
  if (overnight && date > e.startDate) return e.end && date === e.endDate ? `到${clockZh(e.end)}` : '持续中';
  return e.end ? `${clockZh(e.start)}到${e.endDate > addDays(e.startDate, 1) ? `${+e.endDate.slice(5, 7)}月${dayNumber(e.endDate)}日` : overnight ? '第二天' : ''}${clockZh(e.end)}` : `${clockZh(e.start)}开始`;
}
export const nthDay = (n: number, of: number, zh = false) => (zh ? `第${n}天，共${of}天` : `Day ${n} of ${of}`);

const list = (xs: string[]) => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;

/** One or several. A phone or back end from before several were possible may still have it as one line of text. */
export const charging = (f: Feeling | null | undefined): string[] => [(f?.recharge ?? []) as string | string[]].flat();

/** What each of the other pictures says. */
export const PICTURES: Record<string, string> = Object.assign({}, ...Object.values(settings.feelings.pictures));

export function feelingText(f: Feeling | null, own: OwnWords = {}): string {
  if (!f) return '';
  const how = (f.sticker && PICTURES[f.sticker]) || settings.feelings.how.find(h => h.id === f.how)?.says;
  const needs = settings.feelings.needs.filter(n => f.needs?.includes(n.id as never)).map(n => own[n.id as keyof OwnWords] ?? n.says);
  const bits = [how, needs.length ? `need ${list(needs)}` : '', f.imOkay ? "I'm okay" : ''].filter(Boolean) as string[];
  const text = bits.join(', ');
  return text && text[0]!.toUpperCase() + text.slice(1);
}

/** Everything someone put up that day, in order. */
export const picturesOf = (f: { picture?: string; more?: string[] } | null | undefined): string[] => (f?.picture ? [f.picture, ...(f.more ?? [])] : []);
export const feelingSticker = (f: Feeling | null) => f?.sticker ?? settings.feelings.how.find(h => h.id === f?.how)?.sticker;

export function batteryText(b: BatteryView): string {
  const word = settings.battery.words[b.word];
  return b.guess ? `Probably ${word}` : word[0]!.toUpperCase() + word.slice(1);
}

/** own: what this person calls each of them. */
export function dayWord(d: DayLevel, own: LevelNames = {}): string {
  return d.kind === 'normal' ? own[d.level] ?? settings.levelWords[d.level] : settings.levelWords[d.kind];
}

/** "Leave, busy" when there is still something on; plain "Leave" when there is not. */
export function dayWords(d: DayLevel, own: LevelNames = {}): string {
  return d.kind === 'leave' ? `Leave, ${own[d.level] ?? settings.levelWords[d.level].toLowerCase()}` : dayWord(d, own);
}
