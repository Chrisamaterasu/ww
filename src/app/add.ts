// Adding or changing a plan: what, when, who, save.
import settings from '../settings.json' with { type: 'json' };
import type { Entry, EntryDraft, EntryType, Scope, Snapshot } from '../core/types.ts';
import { addDays, clock, dayNumber, dayShort, daysBetween, longDate, minutes, mondayOf, range, relativeDate, sayTime, shortDate } from '../core/dates.ts';
import { randomId } from './api.ts';
import { choice, other, toggle, typeIcon } from './bits.ts';
import { hear, usualStarts } from '../core/heard.ts';
import { timeText } from '../core/words.ts';
import { html, type Safe } from './html.ts';
import { icon, sticker } from './theme.ts';
import { app, onPair, recall, save } from './state.ts';
import type { Sheet } from './sheets.ts';
import { daysRow } from './days.ts';

export interface Draft {
  id?: string; repeating?: boolean; type?: EntryType; both: boolean; date: string; until?: string;
  allDay?: boolean; start?: string; end?: string; title: string; note: string; repeats: boolean; forward: boolean; more: boolean;
  /** Which weeks a change is for. was: the plan as it stood when the panel was opened. once: one name for every try at saving. */
  scope: Scope; was?: EntryDraft; once: string;
  /** Which clock is open. */
  face?: 'start' | 'end';
  /** Every plan there was when the panel was opened. */
  known?: Set<string>;
  /** Which of the quick ones it began as. */
  quick?: string;
  /** Opened from the plus at the bottom, which is for everything and not just a plan. */
  any?: boolean;
  /** The words on a day that this gives a time to. */
  said?: string;
}
export let draft: Draft = blank('');
function blank(date: string): Draft { return { both: false, date, title: '', note: '', repeats: false, forward: false, more: false, scope: 'one', once: randomId() }; }

export function startAdd(date: string, forward = false, any = false): void { draft = { ...blank(date), forward, both: forward, any }; delete app.forms.line; line.both = line.at = line.tried = undefined; }
/** From words already on a day: they are its name, and what kind it is can stay unsaid. */
export function startSaid(date: string, said: string): void { draft = { ...blank(date), type: 'other', title: said.slice(0, settings.add.titleLimit), said, more: true }; }
export function startEdit(s: Snapshot, e: Entry): void {
  draft = { ...blank(e.startDate), id: e.id, repeating: !!e.repeats, type: e.type, both: e.owner === 'both', title: e.title ?? '', note: e.note ?? '',
    allDay: e.allDay, start: e.start, end: e.end, repeats: !!e.repeats, forward: !!e.forward, more: true,
    ...(e.endDate > usualEnd(e) && { until: e.endDate }) };
  draft.was = toEntry(s); draft.known = names(s);
}
/** The plan being changed is gone, so what is on the screen becomes a new one. */
export function asNew(s: Snapshot): void {
  // One week that was deleted comes back as that one day. Starting a whole weekly plan again would double the weeks that are still there.
  const d = draft, left = listed(s).some(e => e.repeats && (e.id.split('@')[0] === d.id?.split('@')[0] || ((e.title ?? '') === d.was?.title && e.type === d.was?.type)));
  draft = { ...d, id: undefined, was: undefined, repeating: false, repeats: d.repeats && !(d.repeating && (d.scope === 'one' || left)), scope: 'one', once: randomId() };
}
const listed = (s: Snapshot) => [...s.entries, ...s.later];
export const names = (s: Snapshot) => new Set(listed(s).map(e => e.id));
/** The weeks of a plan get new names when it is changed on the other phone. Finds the same one again, among those that weren't there before. */
export function findAgain(s: Snapshot, was: Pick<Entry, 'type' | 'title' | 'startDate' | 'start' | 'repeats'>, known: Set<string>): Entry | undefined {
  const all = listed(s).filter(e => !known.has(e.id) && !e.outside && (e.owner === s.me || e.owner === 'both') && !!e.repeats === !!was.repeats);
  const named = (e: Entry) => (e.title ?? '') === (was.title ?? '') && e.type === was.type, day = all.filter(e => e.startDate === was.startDate);
  if (!was.repeats) return day.find(named);
  return day.find(named) ?? day.find(e => (was.title ? e.title === was.title : e.type === was.type) || (e.type === was.type && e.start === was.start)) ?? all.find(e => named(e) && Math.abs(daysBetween(e.startDate, was.startDate)) <= 3);
}

/** The day something finishes unless told otherwise: the same day, or the next when it runs past midnight. */
const usualEnd = (x: { startDate: string; allDay?: boolean; start?: string; end?: string }) => (!x.allDay && x.start && x.end && x.end <= x.start ? addDays(x.startDate, 1) : x.startDate);
/** A trip that moves stays as long as it was, and so does an evening that starts later. */
export function moveTo(date: string): void { if (draft.until) draft.until = addDays(draft.until, daysBetween(draft.date, date)); draft.date = date; }
export function startAt(t: string): void {
  const d = draft;
  if (!t) { d.allDay = true; delete d.start; delete d.end; return; }
  if (d.start && d.end && !d.until) d.end = clock(minutes(d.end) - minutes(d.start) + minutes(t) + 1440);
  d.allDay = false; d.start = t;
}

/** The ones at the top of the list: a tap gives a plan its kind, its name and likely times all at once. */
const QUICK = settings.add.quick, quickOf = (d: Draft) => QUICK.find(q => q.id === d.quick);
export function pickQuick(id: string): void {
  const q = QUICK.find(x => x.id === id); if (!q) return;
  pickType(q.type as EntryType); draft.quick = id; if (!draft.said) draft.title = q.label;
}
/** Each person's own order: what they have used most on this phone, then the order the back end suggests, with the seldom used ones after that. */
export function typeOrder(s: Snapshot): EntryType[] {
  const used = recall<Record<string, number>>('used') ?? {}, all = settings.add.choices.map(c => c.type as EntryType);
  const start = [...new Set([...(s.people[s.me].order ?? []).filter(t => all.includes(t)), ...all])];
  const late = (t: EntryType) => (used[t] ? 0 : t === 'other' ? 2 : settings.add.last.includes(t) ? 1 : 0);
  return start.sort((x, y) => late(x) - late(y)).map((t, i) => [t, i] as const).sort(([x, i], [y, j]) => (used[y] ?? 0) - (used[x] ?? 0) || i - j).map(([t]) => t);
}
export function countUse(type: EntryType): void {
  const used = recall<Record<string, number>>('used') ?? {};
  save('used', { ...used, [type]: (used[type] ?? 0) + 1 });
}

/** Names used before for each kind of plan, newest first, to tap instead of type. Kept on this phone only, and never a hidden plan's. */
const usedNames = (): Record<string, string[]> => recall<Record<string, string[]>>('names') ?? {};
export function keepName(type: EntryType, title: string): void {
  const t = title.trim(), all = usedNames(); if (t && !QUICK.some(q => q.label === t)) save('names', { ...all, [type]: [t, ...(all[type] ?? []).filter(x => x !== t)].slice(0, settings.add.namesKept) });
}
export function dropName(title: string | undefined): void { if (title) save('names', Object.fromEntries(Object.entries(usedNames()).map(([k, list]) => [k, list.filter(x => x !== title.trim())]))); }
export const named = (v: string): void => { draft.title = draft.title === v ? '' : v; };
onPair.push(() => save('names', null));

/** Back to the whole list. A name that only came from a quick one goes with it. */
export function unpick(): void { if (draft.title === quickOf(draft)?.label) draft.title = ''; delete draft.type; delete draft.quick; }
export function pickType(type: EntryType): void {
  draft.type = type;
  if (draft.id) return; // changing what it is leaves its time alone
  if (settings.add.startsAllDay.includes(type)) { draft.allDay = true; delete draft.start; delete draft.end; }
  else if (draft.allDay) { delete draft.allDay; delete draft.until; } // the last day of a trip means nothing to a dinner
}

/** An hour or the minutes, tapped on the open clock. */
export function setClock(which: 'start' | 'end', part: 'hour' | 'minute', v: string): void {
  const now = draft[which] ?? '00:00', t = part === 'hour' ? `${v}:${draft[which] ? now.slice(3) : '00'}` : `${now.slice(0, 2)}:${v}`;
  if (which === 'start') startAt(t); else draft.end = t;
}
/** Every hour of the day with its am or pm, grouped as people think of them. A phone's own clock is easily left on am. */
const PARTS: [string, number][] = [['Morning', 6], ['Afternoon', 12], ['Evening', 18], ['Overnight', 0]], two = (n: number) => String(n).padStart(2, '0');
const face = (which: 'start' | 'end', t?: string): Safe => html`<div class="clock" data-for="${which}" role="group" aria-label="${which === 'start' ? 'Start' : 'Finish'} time">
    ${PARTS.map(([name, from]) => html`<span class="part">${name}</span><div class="hours">${range6(i => two(from + i)).map(h => choice('pick-hour', `${which}|${h}`, sayTime(`${h}:00`), t?.slice(0, 2) === h))}</div>`)}
    ${t && html`<span class="part">Minutes past</span><div class="hours">${[...range6(i => two(i * 5)), ...range6(i => two(30 + i * 5))].map(m => choice('pick-minute', `${which}|${m}`, `:${m}`, t.slice(3) === m))}</div>`}</div>`;
const range6 = <T>(f: (i: number) => T): T[] => [0, 1, 2, 3, 4, 5].map(f);

export const ready = (d = draft) => !!d.type && (d.allDay === true || !!d.start);
export function toEntry(s: Snapshot, d = draft): EntryDraft {
  const allDay = d.allDay === true, usual = usualEnd({ ...d, startDate: d.date }), until = d.until && (allDay || d.end) ? d.until : '';
  return {
    type: d.type!, owner: d.both ? 'both' : s.me, title: d.title, note: d.note, allDay, startDate: d.date,
    endDate: until > usual ? until : usual,
    start: allDay ? undefined : d.start, end: allDay ? undefined : d.end, repeats: d.repeats, forward: d.both && d.forward,
  };
}

const label = (t: EntryType) => settings.add.choices.find(c => c.type === t)?.label ?? settings.labels[t].under;

// ---- one line, typed or said

/** What was tapped on the card under the line, for the things the line didn't say. at: a time, or "day" for all of it. */
export const line: { both?: boolean; at?: string; tried?: Draft } = {};
const hears = (s: Snapshot) => hear(app.forms.line ?? '', { today: s.today, day: draft.date, partner: s.people[other(s.me)].name, kinds: s.people[s.me].workKinds });
/** The plan the line makes. Nothing when it doesn't say what it is, or is for a day WW doesn't keep. */
export function fromLine(s: Snapshot): Draft | null {
  const h = hears(s); if (!h?.type || h.cant) return null;
  const start = h.start ?? (!h.allDay && line.at !== 'day' ? line.at : undefined), allDay = h.allDay || (!start && line.at === 'day');
  return { ...draft, type: h.type, quick: h.quick, title: h.title, date: h.date, until: h.until, both: line.both ?? h.both, repeats: h.repeats, allDay: allDay || (start ? false : undefined), start, end: h.end, more: true };
}
/** One name for every try at the same plan, so that one which did get there isn't added twice. A different plan gets its own, or it would be taken for a change to the first. */
export function tryOf(d: Draft): Draft {
  const was = line.tried, same = !was || was.title === d.title || (was.date === d.date && was.start === d.start);
  return line.tried = { ...d, once: !was ? d.once : same ? was.once : randomId() };
}
/** Opens it up on the usual page, to change anything about it. */
export function openUp(d: Draft): void { draft = line.tried ? tryOf(d) : { ...d }; }
function lineCard(s: Snapshot): Safe {
  const h = hears(s), d = fromLine(s);
  if (!h) return html`<p class="hint">Say it with the microphone on your keyboard, or type it. You see the plan before it's added.</p>`;
  if (h.cant) return html`<p class="hint">${h.cant === 'past' ? 'That day has already been. Which day is it for?' : 'That is over a year away, which is further than WW keeps.'}</p>`;
  if (!d) return html`<p class="hint">What is it? A word is enough, like "dinner".</p>`;
  const e = { ...toEntry(s, d), id: '' }, near = relativeDate(d.date, s.today), year = d.date.slice(0, 4) !== s.today.slice(0, 4) ? ` ${d.date.slice(0, 4)}` : '';
  const when = `${near === longDate(d.date) ? '' : `${near}, `}${longDate(d.date)}${d.until ? ` to ${longDate(d.until)}` : ''}${year}`, name = d.title || label(d.type!);
  return html`<section class="heard" aria-label="The plan so far">
    <div class="entry-main">${typeIcon(e)}<span class="entry-text"><b>${name}</b><span class="under">${when}</span><span class="when">${ready(d) ? (d.allDay ? 'All day' : timeText(e)) : 'What time?'}${d.repeats && ', every week'}</span></span></div>
    ${h.more && html`<p class="hint">One day at a time. Add the other day after this one.</p>`}
    ${!h.start && !h.allDay && html`<div class="choices" role="group" aria-label="What time">${usualStarts(d.type!, d.quick, h.part).map(t => choice('line-at', t, sayTime(t), line.at === t))}${choice('line-at', 'day', 'All day', line.at === 'day')}</div>`}
    <div class="segments">${choice('line-who', '', 'Just me', !d.both, 'segment')}${choice('line-who', 'both', 'Both of us', d.both, 'segment')}</div>
    <div class="heard-foot"><button class="plain-button" data-do="line-change">Change</button><button class="main-button" data-do="line-add" ${ready(d) ? '' : 'disabled'}>${ready(d) ? 'Add it' : 'Pick a time'}</button></div>
  </section>`;
}
const oneLine = (s: Snapshot) => html`<label class="field"><span>Type it or say it</span><input name="line" maxlength="120" value="${app.forms.line ?? ''}" placeholder="Dinner Saturday 7pm" autocomplete="off" enterkeyhint="done"></label><div class="heard-box" aria-live="polite">${lineCard(s)}</div>`;

const tile = (act: string, picture: Safe, name: string) => html`<button class="type-choice tall" data-do="${act}">${picture}<span>${name}</span></button>`;
const myDay = () => html`<h3>My day</h3><div class="my-day">${tile('me', sticker('sunny'), 'How I\'m going')}${tile('fun', icon('ui-picture'), 'Pictures')}${tile('busy-days', icon('level-busy'), 'How busy I am')}</div><h3>A plan</h3>`;
export function addSheet(s: Snapshot): Sheet {
  if (!draft.type) return {
    title: draft.forward ? 'Something to look forward to' : draft.any ? 'Add or update' : 'Add a plan',
    body: html`${!draft.any && !draft.forward && draft.date !== s.today && html`<p class="sub">For ${longDate(draft.date)}</p>`}${!draft.forward && oneLine(s)}${draft.any && myDay()}${!draft.forward && daysRow(s, draft.date === s.today ? '' : draft.date)}<div class="types">${QUICK.map(q => html`<button class="type-choice" data-do="pick-quick" data-v="${q.id}">${icon(q.icon)}<span>${q.label}</span></button>`)}${typeOrder(s).map(t => html`<button class="type-choice" data-do="pick-type" data-v="${t}">${icon(`type-${t}`)}<span>${label(t)}</span></button>`)}</div>${!draft.forward && html`<button class="link-row" data-do="add-forward">${icon('ui-star')}<span>Something to look forward to<small>It gets a countdown at the top of both your phones</small></span>${icon('ui-right')}</button>`}`,
  };
  const d = draft, kinds = s.people[s.me].workKinds ?? [], times = settings.add.startTimes as Record<string, string[]>;
  const starts = quickOf(d)?.times ?? times[d.type!] ?? times.default!, customStart = !!d.start && !starts.includes(d.start);
  const dates = range(s.today, 8), far = !dates.includes(d.date);
  const ends = d.start ? [60, 120, 180].map(n => clock(minutes(d.start!) + n)) : [];
  const customEnd = !!d.end && !ends.includes(d.end), finish = (t: string) => `${sayTime(t)}${!d.until && t <= d.start! ? ' next day' : ''}`;
  const today = (x: string) => (x === s.today ? 'Today' : x === addDays(s.today, 1) ? 'Tomorrow' : html`${dayShort(x)} ${dayNumber(x)}`);
  const otherTime = (which: 'start' | 'end', on: boolean): Safe => html`<button type="button" class="choice ${on ? 'on' : ''}" data-do="pick-face" data-v="${which}" aria-expanded="${d.face === which ? 'true' : 'false'}">${on ? (which === 'end' ? finish(d.end!) : sayTime(d.start!)) : 'Other time'}</button>`;
  const lastDay = html`<h3>Last day</h3><div class="choices">${choice('one-day', '', 'Just the one day', !d.until)}<label class="choice picker ${d.until ? 'on' : ''}"><span>${d.until ? `Until ${shortDate(d.until)}` : 'Several days'}</span><input type="date" name="add-until" min="${d.date}" max="${addDays(d.date, 90)}" value="${d.until ?? d.date}" aria-label="Last day"></label></div>`;
  const before = usedNames()[d.type!]?.slice(0, settings.add.namesShown) ?? [];
  const monday = mondayOf(s.today), weeks: [Scope, string, string][] = [['one', 'This one', 'Save this one'], ['later', 'This and later', 'Save this and later'], ['all', 'All of them', 'Save all of them']];
  return {
    title: d.said && d.type === 'other' ? d.said : quickOf(d)?.label ?? label(d.type!),
    body: html`<button class="back" data-do="pick-type" data-v="">${icon('ui-left')}${d.said ? 'Say what kind it is' : 'Something different'}</button>
      ${d.repeating && html`<h3>Which weeks</h3><div class="segments">${weeks.map(([v, t]) => choice('scope', v, t, d.scope === v, 'segment'))}</div>`}
      ${kinds.includes(d.type!) && html`<div class="choices">${kinds.map(k => choice('pick-type', k, settings.labels[k].under, d.type === k))}</div>`}
      <h3>Day</h3>
      <div class="choices row" data-scroll="add-days">${dates.map(x => choice('pick-day', x, today(x), d.date === x))}
        <label class="choice picker ${far ? 'on' : ''}"><span>${far ? shortDate(d.date) : 'Another day'}</span><input type="date" name="add-date" min="${d.date < monday ? d.date : monday}" max="${addDays(s.today, settings.add.daysAhead)}" value="${d.date}" aria-label="Another day"></label></div>
      <h3>Start</h3>
      <div class="choices">${choice('pick-start', '', 'All day', d.allDay === true)}${starts.map(t => choice('pick-start', t, sayTime(t), !d.allDay && d.start === t))}${otherTime('start', !d.allDay && customStart)}</div>
      ${d.face === 'start' && face('start', d.allDay ? undefined : d.start)}
      ${d.allDay ? lastDay
        : d.start && html`<h3>Finish</h3><div class="choices">${choice('pick-end', '', 'Not sure', !d.end)}${ends.map(t => choice('pick-end', t, finish(t), d.end === t))}${otherTime('end', customEnd)}</div>${d.face === 'end' && face('end', d.end)}${d.until && d.end && lastDay}`}
      ${before.length > 0 && html`<h3>Call it</h3><div class="choices">${before.map(t => choice('add-named', t, t, d.title.trim() === t))}</div>`}
      <h3>Who</h3>
      <div class="segments">${choice('who', '', 'Just me', !d.both, 'segment')}${choice('who', 'both', 'Both of us', d.both, 'segment')}</div>
      ${d.both && toggle('forward', '', 'Looking forward to this', d.forward, 'The nearest one gets the countdown.')}
      ${d.more ? html`<label class="field"><span>${before.length ? 'Or something else' : 'Call it something'}</span><input name="add-title" maxlength="${settings.add.titleLimit}" value="${d.title}" placeholder="${d.both ? 'Fancy dinner' : settings.labels[d.type!].under}" autocomplete="off" enterkeyhint="done"></label>
        <label class="field"><span>A little note</span><textarea name="add-note" maxlength="${settings.add.noteLimit}" rows="2" placeholder="Leftovers are yours.">${d.note}</textarea></label>
        ${!(d.repeating && d.scope === 'one') && toggle('repeats', '', 'Every week', d.repeats, d.repeats && !d.repeating ? `From ${longDate(d.date)}` : '')}`
        : html`<button class="link-row" data-do="more">${icon('ui-pencil')}<span>Name, note or repeat</span>${icon('ui-right')}</button>`}`,
    foot: html`<button class="main-button" data-do="save-entry" ${ready() ? '' : 'disabled'}>${!ready() ? 'Pick a time, or all day' : d.repeating ? weeks.find(([v]) => v === d.scope)![2] : 'Save'}</button>`,
  };
}
