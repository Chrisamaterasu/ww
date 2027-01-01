// The month at the top of Plans: which days it shows and what is marked on them.
import settings from '../settings.json' with { type: 'json' };
import type { Entry, PersonId, Snapshot } from './types.ts';
import { addDays, daysBetween, mondayOf, range } from './dates.ts';
import { covers, isFor } from './week.ts';

/** How many weeks arrive in full, and how many one-off plans after that. */
export const WEEKS = 5, FURTHER = 80;
/** Which month is showing and which day is tapped. Empty is this month and today. */
export const month: { at: string; pick: string } = { at: '', pick: '' };
export const thisMonth = (): void => { month.at = month.pick = ''; };

export const monthOf = (d: string) => d.slice(0, 7);
const turned = (m: string, n: number) => { const all = +m.slice(0, 4) * 12 + +m.slice(5) - 1 + n; return `${Math.floor(all / 12)}-${String(all % 12 + 1).padStart(2, '0')}`; };
export const lastMonth = (s: Snapshot) => monthOf(addDays(s.today, settings.add.daysAhead));
export const showing = (s: Snapshot) => ({ at: month.at || monthOf(s.today), pick: month.pick && month.pick >= s.today ? month.pick : s.today });

export function pickDay(s: Snapshot, date: string): void { if (date >= s.today) { month.pick = date; month.at = monthOf(date); } }
export function turnMonth(s: Snapshot, n: number): void {
  const to = turned(showing(s).at, n); if (to < monthOf(s.today) || to > lastMonth(s)) return;
  month.at = to; month.pick = to === monthOf(s.today) ? s.today : `${to}-01`;
}

/** Six rows only when the month needs them. */
export function monthDays(m: string): string[] {
  const first = mondayOf(`${m}-01`), end = addDays(`${turned(m, 1)}-01`, -1);
  return range(first, 7 * Math.ceil((daysBetween(first, end) + 1) / 7));
}
export const plansOn = (s: Snapshot, date: string): Entry[] => [...s.entries, ...s.later].filter((e, i, all) => covers(e, date) && all.findIndex(x => x.id === e.id) === i)
  .sort((x, y) => Number(y.allDay) - Number(x.allDay) || (x.start ?? '').localeCompare(y.start ?? ''));
export const tapped = (s: Snapshot, date: string) => { const q = s.people[s.me].quick; return q?.ahead?.includes(date) ? q : null; };
/** Who has something on, and whether it is something to look forward to. */
export function marks(s: Snapshot, date: string): { who: PersonId[]; star: boolean } {
  const list = plansOn(s, date).filter(e => !e.hidden);
  return { star: list.some(e => e.forward), who: [s.me === 'a' ? 'b' as const : 'a' as const, s.me].filter(who => list.some(e => isFor(e, who)) || (s.why?.[who]?.[date] ?? []).length > 0 || (who === s.me && !!tapped(s, date))) };
}
