// One kind of day that keeps moving about, put in by tapping the days. What it is called comes from the back end.
import settings from '../settings.json' with { type: 'json' };
import type { Snapshot } from '../core/types.ts';
import { addDays, dayNumber, dayShort, longDate, mondayOf, range } from '../core/dates.ts';
import { isFor, isQuick, covers } from '../core/week.ts';
import { WEEKS, weekTitle } from './home.ts';
import { html, type Safe } from './html.ts';
import { icon } from './theme.ts';
import type { Sheet } from './sheets.ts';

/** want: what has been tapped and not saved yet. weeks: how many are shown. */
export const days: { want: Record<string, boolean>; weeks: number; said: string } = { want: {}, weeks: 0, said: '' };
export function startDays(date?: string): void { days.want = date ? { [date]: true } : {}; days.weeks = WEEKS; days.said = ''; }

const all = (s: Snapshot) => [...s.entries, ...s.later];
const on = (s: Snapshot, date: string) => { const q = s.people[s.me].quick; return q ? all(s).filter(e => isQuick(e, q, s.me, date)) : []; };
const has = (s: Snapshot, date: string) => on(s, date).length > 0 || !!s.people[s.me].quick?.ahead?.includes(date);
/** What saving would change. */
export function toSave(s: Snapshot): { add: string[]; remove: string[] } {
  const changed = Object.keys(days.want).filter(d => days.want[d] !== has(s, d)).sort();
  return { add: changed.filter(d => days.want[d]), remove: changed.filter(d => !days.want[d]) };
}
export function tapDay(s: Snapshot, date: string): void { days.want[date] = !(days.want[date] ?? has(s, date)); }

export const daysRow = (s: Snapshot, date = ''): Safe | false => {
  const q = s.people[s.me].quick, n = q ? all(s).filter(e => e.endDate >= s.today && isQuick(e, q, s.me, e.startDate)).length + (q.ahead?.length ?? 0) : 0;
  return !!q && html`<button class="link-row" data-do="days" data-v="${date}">${icon(`type-${q.type}`)}<span>${q.title} days<small>${n ? `${n} coming up` : 'Tap the days and add them together'}</small></span>${icon('ui-right')}</button>`;
};

export function daysSheet(s: Snapshot): Sheet | null {
  const q = s.people[s.me].quick; if (!q) return null;
  const first = mondayOf(s.today), { add, remove } = toSave(s), kinds = s.people[s.me].workKinds ?? [], n = (list: string[]) => `${list.length} ${list.length === 1 ? 'day' : 'days'}`;
  return {
    title: `${q.title} days`,
    body: html`<p class="sub">Tap every day you have one, then save. Tap one again to take it out.</p>
      ${Array.from({ length: days.weeks }, (_, i) => {
        const monday = addDays(first, i * 7), dates = range(monday, 7);
        return html`<div class="paint-week"><h3>${weekTitle(i, monday)}</h3>
          <div class="days" aria-hidden="true">${dates.map(d => html`<span class="${d === s.today ? 'today' : ''}">${dayShort(d)}<b>${dayNumber(d)}</b></span>`)}</div>
          <div class="heat tap">${dates.map(d => {
            const there = on(s, d), yes = days.want[d] ?? has(s, d), fixed = there.length > 0 && !there.some(e => e.owner === s.me && e.startDate === e.endDate);
            const work = all(s).find(e => kinds.includes(e.type) && !there.includes(e) && isFor(e, s.me) && covers(e, d)), under = work && settings.labels[work.type].short;
            return html`<button type="button" data-do="tap-day" data-v="${d}" aria-pressed="${yes ? 'true' : 'false'}" ${fixed ? 'disabled' : ''} aria-label="${longDate(d)}${work ? `, ${under}` : ''}">${icon(yes ? 'ui-check' : work ? `type-${work.type}` : 'ui-plus')}${yes ? html`<span>${q.title}</span>` : work && html`<span>${under}</span>`}</button>`;
          })}</div></div>`;
      })}
      ${days.weeks < 53 && html`<button class="small-button quiet" data-do="more-days">Show more weeks</button>`}`,
    foot: html`<button class="main-button" data-do="days-save" ${(add.length || remove.length) && !days.said ? '' : 'disabled'}>${days.said || (add.length ? remove.length ? `Add ${n(add)}, take out ${remove.length}` : `Add ${n(add)}` : remove.length ? `Take out ${n(remove)}` : 'Tap the days it fits')}</button>`,
  };
}
