// Adding or changing a plan: what, when, who, save.
import settings from '../settings.json' with { type: 'json' };
import type { Entry, EntryDraft, EntryType, Snapshot } from '../core/types.ts';
import { addDays, clock, dayNumber, dayShort, longDate, minutes, range, sayTime, shortDate } from '../core/dates.ts';
import { choice, toggle } from './bits.ts';
import { html, type Safe } from './html.ts';
import { icon } from './theme.ts';
import { recall, save } from './state.ts';
import type { Sheet } from './sheets.ts';

export interface Draft {
  id?: string; repeating?: boolean; type?: EntryType; both: boolean; date: string; until?: string;
  allDay?: boolean; start?: string; end?: string; title: string; note: string; repeats: boolean; forward: boolean; more: boolean;
}
export let draft: Draft = blank('');
function blank(date: string): Draft { return { both: false, date, title: '', note: '', repeats: false, forward: false, more: false }; }

export function startAdd(date: string, forward = false): void { draft = { ...blank(date), forward, both: forward }; }
export function startEdit(e: Entry): void {
  draft = { id: e.id, repeating: !!e.repeats, type: e.type, both: e.owner === 'both', date: e.startDate, title: e.title ?? '', note: e.note ?? '',
    allDay: e.allDay, start: e.start, end: e.end, repeats: !!e.repeats, forward: !!e.forward, more: true,
    ...(e.allDay && e.endDate > e.startDate && { until: e.endDate }) };
}

/** Each person's own order: what they have used most on this phone, then the order the back end suggests. */
export function typeOrder(s: Snapshot): EntryType[] {
  const used = recall<Record<string, number>>('used') ?? {}, all = settings.add.choices.map(c => c.type as EntryType);
  const start = [...new Set([...(s.people[s.me].order ?? []).filter(t => all.includes(t)), ...all])];
  return start.map((t, i) => [t, i] as const).sort(([x, i], [y, j]) => (used[y] ?? 0) - (used[x] ?? 0) || i - j).map(([t]) => t);
}
export function countUse(type: EntryType): void {
  const used = recall<Record<string, number>>('used') ?? {};
  save('used', { ...used, [type]: (used[type] ?? 0) + 1 });
}

export function pickType(type: EntryType): void {
  draft.type = type;
  if (settings.add.startsAllDay.includes(type)) { draft.allDay = true; delete draft.start; delete draft.end; }
  else if (draft.allDay) delete draft.allDay;
}

export const ready = () => !!draft.type && (draft.allDay === true || !!draft.start);
export function toEntry(s: Snapshot): EntryDraft {
  const allDay = draft.allDay === true;
  return {
    type: draft.type!, owner: draft.both ? 'both' : s.me, title: draft.title, note: draft.note, allDay, startDate: draft.date,
    endDate: allDay && draft.until && draft.until > draft.date ? draft.until : draft.date,
    start: allDay ? undefined : draft.start, end: allDay ? undefined : draft.end, repeats: draft.repeats, forward: draft.both && draft.forward,
  };
}

const label = (t: EntryType) => settings.add.choices.find(c => c.type === t)?.label ?? settings.labels[t].under;

export function addSheet(s: Snapshot): Sheet {
  if (!draft.type) return {
    title: draft.forward ? 'Something to look forward to' : 'What is it?',
    body: html`<div class="types">${typeOrder(s).map(t => html`<button class="type-choice" data-do="pick-type" data-v="${t}">${icon(`type-${t}`)}<span>${label(t)}</span></button>`)}</div>`,
  };
  const d = draft, kinds = s.people[s.me].workKinds ?? [], times = settings.add.startTimes as Record<string, string[]>;
  const starts = [...new Set([...(times[d.type!] ?? times.default!), ...(d.start ? [d.start] : [])])].sort();
  const dates = range(s.today, 8), far = !dates.includes(d.date);
  const ends = d.start ? [60, 120, 180].map(n => clock(minutes(d.start!) + n)) : [];
  const customEnd = d.end && !ends.includes(d.end);
  const today = (x: string) => (x === s.today ? 'Today' : x === addDays(s.today, 1) ? 'Tomorrow' : html`${dayShort(x)} ${dayNumber(x)}`);
  const timeBox = (name: string, value: string | undefined, text: string, on: boolean): Safe =>
    html`<label class="choice picker ${on ? 'on' : ''}"><span>${on && value ? sayTime(value) : text}</span><input type="time" name="${name}" value="${value ?? ''}" aria-label="${text}"></label>`;
  return {
    title: label(d.type!),
    body: html`${!d.id && html`<button class="back" data-do="pick-type" data-v="">${icon('ui-left')}Something different</button>`}
      ${kinds.includes(d.type!) && html`<div class="choices">${kinds.map(k => choice('pick-type', k, settings.labels[k].under, d.type === k))}</div>`}
      <h3>Day</h3>
      <div class="choices row" data-scroll="add-days">${dates.map(x => choice('pick-day', x, today(x), d.date === x))}
        <label class="choice picker ${far ? 'on' : ''}"><span>${far ? shortDate(d.date) : 'Another day'}</span><input type="date" name="add-date" value="${d.date}" aria-label="Another day"></label></div>
      <h3>Start</h3>
      <div class="choices">${choice('pick-start', '', 'All day', d.allDay === true)}${starts.map(t => choice('pick-start', t, sayTime(t), !d.allDay && d.start === t))}${timeBox('add-start', d.start, 'Other time', false)}</div>
      ${d.allDay ? html`<h3>Last day</h3><div class="choices">${choice('one-day', '', 'Just the one day', !d.until)}<label class="choice picker ${d.until ? 'on' : ''}"><span>${d.until ? `Until ${shortDate(d.until)}` : 'Several days'}</span><input type="date" name="add-until" min="${d.date}" value="${d.until ?? d.date}" aria-label="Last day"></label></div>`
        : d.start && html`<h3>Finish</h3><div class="choices">${choice('pick-end', '', 'Not sure', !d.end)}${ends.map(t => choice('pick-end', t, sayTime(t), d.end === t))}${timeBox('add-end', d.end, 'Other time', !!customEnd)}</div>`}
      <h3>Who</h3>
      <div class="segments">${choice('who', '', 'Just me', !d.both, 'segment')}${choice('who', 'both', 'Both of us', d.both, 'segment')}</div>
      ${d.both && toggle('forward', '', 'Looking forward to this', d.forward, 'The nearest one gets the countdown.')}
      ${d.more ? html`<label class="field"><span>Call it something</span><input name="add-title" maxlength="${settings.add.titleLimit}" value="${d.title}" placeholder="${d.both ? 'Fancy dinner' : settings.labels[d.type!].under}" autocomplete="off" enterkeyhint="done"></label>
        <label class="field"><span>A little note</span><textarea name="add-note" maxlength="${settings.add.noteLimit}" rows="2" placeholder="Leftovers are yours.">${d.note}</textarea></label>
        ${toggle('repeats', '', 'Every week', d.repeats, d.repeats ? `From ${longDate(d.date)}` : '')}`
        : html`<button class="link-row" data-do="more">${icon('ui-pencil')}<span>Name, note or repeat</span>${icon('ui-right')}</button>`}`,
    foot: d.repeating
      ? html`<button class="plain-button" data-do="save-entry" data-v="all" ${ready() ? '' : 'disabled'}>Save all of them</button><button class="main-button" data-do="save-entry" data-v="one" ${ready() ? '' : 'disabled'}>Save this one</button>`
      : html`<button class="main-button" data-do="save-entry" data-v="one" ${ready() ? '' : 'disabled'}>${ready() ? 'Save' : 'Pick a time, or all day'}</button>`,
  };
}
