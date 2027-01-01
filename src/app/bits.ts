// Small pieces shared by several screens.
import settings from '../settings.json' with { type: 'json' };
import type { BatteryView, BatteryWord, DayLevel, Entry, LevelNames, Owner, PersonId, Snapshot } from '../core/types.ts';
import { batteryText, dayWord, dayWords, labelsFor, nthDay, timeText } from '../core/words.ts';
import { daysBetween, isWeekend } from '../core/dates.ts';
import { covers, isFor, pointsFor } from '../core/week.ts';
import { html, type Safe } from './html.ts';
import { icon, inChinese, labels, theme } from './theme.ts';

export const other = (p: PersonId): PersonId => (p === 'a' ? 'b' : 'a');
export const nameOf = (s: Snapshot, o: Owner) => (o === 'both' ? 'Both' : o === s.me ? 'You' : s.people[o].name);

/** Missing when an old saved copy does not reach this far. */
export const levelKey = (d?: DayLevel) => (!d ? 'unknown' : d.kind === 'normal' ? d.level : d.kind);
export const levelChip = (d?: DayLevel, long = false, own?: LevelNames): Safe | false => !!d &&
  html`<span class="chip level" data-level="${levelKey(d)}">${icon(`level-${levelKey(d)}`)}${long ? dayWords(d, own) : dayWord(d, own)}</span>`;

/** Emptiest first, one segment each. */
export const CHARGE = Object.keys(settings.battery.words) as BatteryWord[];
export function battery(b: BatteryView): Safe {
  const bars = CHARGE.indexOf(b.word) + 1;
  return html`<span class="battery" data-word="${b.word}"><span class="cell" aria-hidden="true">${CHARGE.map((_, i) => i + 1).map(n => html`<i class="${n <= bars ? 'on' : ''}"></i>`)}</span><span>${batteryText(b)}</span></span>`;
}

/** A few everyday things have a picture of their own, known by how their name starts. */
const PICTURED: [RegExp, string][] = [[/^brunch\b/i, 'type-brunch'], [/^lunch\b/i, 'type-lunch'], [/^dessert/i, 'type-dessert'], [/^(breakfast|dinner)\b/i, 'type-meal'], [/^pilates\b/i, 'type-pilates'], [/^puzzl/i, 'type-puzzle']];
export const typeId = (e: Entry, date = e.startDate) => (['social', 'exercise', 'recharge'].includes(e.type) && e.title && PICTURED.find(([like]) => like.test(e.title!))?.[1]) || `type-${e.type === 'oncall' && isWeekend(date) ? 'weekend-oncall' : e.type}`;
export const typeIcon = (e: Entry, date = e.startDate): Safe => html`<span class="type-icon">${icon(typeId(e, date))}</span>`;

export function ownerTag(s: Snapshot, o: Owner): Safe {
  return html`<span class="owner" data-who="${o}">${nameOf(s, o)}</span>`;
}

export const find = (s: Snapshot, id: string) => s.entries.find(e => e.id === id) ?? s.later.find(e => e.id === id);

/** Most of the day first, then by the clock. */
export const onDay = (s: Snapshot, date: string, who?: PersonId) => s.entries
  .filter(e => covers(e, date) && (!who || isFor(e, who)))
  .sort((x, y) => Number(y.allDay) - Number(x.allDay) || (x.start ?? '').localeCompare(y.start ?? ''));

export const mainThing = (s: Snapshot, date: string, who: PersonId) =>
  onDay(s, date, who).filter(e => !e.hidden).sort((x, y) => pointsFor(y, date) - pointsFor(x, date))[0];

/** A usual work day, or a later day of something already listed: worth one line in a long list, not three. */
export const routine = (s: Snapshot, e: Entry, date: string): boolean => date !== s.today && e.allDay && !e.note && !e.forward && !e.hidden && (!!e.repeats || e.startDate < date);

export function entryRow(s: Snapshot, e: Entry, date: string, slim = false): Safe {
  const { title, under } = labelsFor(e, labels(), date), when = timeText(e, date, inChinese());
  const nth = e.endDate > e.startDate && e.allDay ? nthDay(daysBetween(e.startDate, date) + 1, daysBetween(e.startDate, e.endDate) + 1, inChinese()) : '';
  return html`<li class="entry${slim && ' slim'}">
    <button class="entry-main" data-do="entry" data-v="${e.id}|${date}">
      ${typeIcon(e, date)}
      <span class="entry-text"><b>${title}</b>${under && !(slim && nth) && html`<span class="under">${under}</span>`}
        ${(when || nth) && html`<span class="when">${when || nth}</span>`}</span>
      <span class="entry-side">${ownerTag(s, e.owner)}
        <span class="marks">${e.forward && icon('ui-star')}${e.repeats && icon('ui-repeat')}${e.hidden && icon('ui-hidden')}</span></span>
    </button>
    ${e.note && html`<p class="note">${e.translated?.note ?? e.note}</p>`}
  </li>`;
}

export function choice(action: string, value: string, label: string | Safe, on: boolean, extra = ''): Safe {
  return html`<button type="button" class="choice ${extra}" data-do="${action}" data-v="${value}" aria-pressed="${on ? 'true' : 'false'}">${label}</button>`;
}
export function toggle(action: string, value: string, label: string, on: boolean, hint = ''): Safe {
  return html`<button type="button" class="toggle" role="switch" data-do="${action}" data-v="${value}" aria-checked="${on ? 'true' : 'false'}">
    <span><b>${label}</b>${hint && html`<small>${hint}</small>`}</span><span class="switch" aria-hidden="true"></span></button>`;
}
