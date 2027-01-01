// Suggestions read from the planner, for the one person who has one. A line that has been tapped stays where it is and says what became of it.
import settings from '../settings.json' with { type: 'json' };
import type { Change, Entry, Reply, Snapshot, Suggestion } from '../core/types.ts';
import { shortDate } from '../core/dates.ts';
import { labelsFor, timeText } from '../core/words.ts';
import { typeIcon } from './bits.ts';
import { html, type Safe } from './html.ts';
import { icon, labels } from './theme.ts';
import { app, onPair, recall, save } from './state.ts';

/** going: on its way. said: what became of it. failed: it didn't get there, so its buttons are back. */
interface Step { going?: string; said?: string; added?: boolean; failed?: boolean }
const EMPTY = { items: null as Suggestion[] | null, changes: [] as Change[], notRecognised: 0, needsChecking: 0, open: '', problem: false, steps: {} as Record<string, Step>, all: null as { at: number; of: number } | null };
export const planner = structuredClone(EMPTY);
onPair.push(() => { Object.assign(planner, structuredClone(EMPTY)); save('planner-count', null); });

const untold = (x: { id: string }) => !planner.steps[x.id]?.said;
/** Not tapped yet, or tapped and didn't get there. */
export const untouched = () => (planner.items ?? []).filter(x => untold(x) && !planner.steps[x.id]?.going);
/** How many are waiting. The phone keeps only this number, so that it shows before the planner has been read again. */
export const waiting = (): number => (planner.items ? [...planner.items, ...planner.changes].filter(untold).length : recall<number>('planner-count') ?? 0);

/** Takes in an answer. Lines already dealt with keep their place, though the answer no longer has them. */
export function heard(r: Reply): void {
  const keep = <X extends { id: string }>(old: X[], now: X[], day: (x: X) => string) =>
    [...old.filter(x => planner.steps[x.id] && !now.some(n => n.id === x.id)), ...now].sort((x, y) => day(x).localeCompare(day(y)));
  if (r.suggestions) {
    planner.items = keep(planner.items ?? [], r.suggestions, x => x.startDate); planner.changes = keep(planner.changes, r.changes ?? [], x => x.was.startDate);
    planner.notRecognised = r.notRecognised ?? 0; planner.needsChecking = r.needsChecking ?? 0;
  } else if (!planner.items) planner.problem = true;
  if (planner.items) save('planner-count', waiting());
}
/** Opened afresh: what was dealt with last time has had its moment. Anything still on its way stays. */
export function startPlanner(): void {
  planner.problem = false; planner.open = '';
  if (Object.values(planner.steps).some(s => s.going)) return;
  planner.items = planner.items?.filter(untold) ?? null; planner.changes = planner.changes.filter(untold); planner.steps = {};
}

/** What it will be called: their own words, or who it is with. Nothing when the suggestion's own name will do. */
export const named = (x: Suggestion): string | undefined => {
  const who = app.forms[`who-${x.id}`]?.trim(); return app.forms[`title-${x.id}`]?.trim() || (who ? `${x.title} with ${who}` : undefined);
};

const NAME = 'Suggestions from your planner';
export const plannerButton = (s: Snapshot): Safe | false => {
  const n = waiting(); return s.planner && html`<button class="round" data-do="planner" aria-label="${NAME}${n ? `, ${n} waiting` : ''}">${icon('ui-planner')}${n > 0 && html`<b class="badge">${n}</b>`}</button>`;
};
export const plannerRow = (s: Snapshot): Safe | false => {
  const n = waiting(); return s.planner && html`<button class="link-row ${n ? 'fresh' : ''}" data-do="planner">${icon('ui-planner')}<span>${NAME}</span>${n > 0 && html`<b class="badge">${n}</b>`}${icon('ui-right')}</button>`;
};

const on = (words: string) => html`${icon('ui-refresh')}<span>${words}</span>`;
export function plannerSheet(): { title: string; body: Safe; foot?: Safe } {
  const { items, changes, steps, all } = planner;
  const line = (n: number, one: string, many: string) => n > 0 && html`<span>${n} ${n === 1 ? one : many}</span>`;
  const at = (x: Pick<Entry, 'startDate' | 'endDate' | 'start' | 'end'>) => { const when = x.start ? timeText({ ...x, id: '', type: 'work', owner: 'a', allDay: false }) : ''; return `${x.endDate > x.startDate ? `${shortDate(x.startDate)} to ${shortDate(x.endDate)}` : shortDate(x.startDate)}${when && `, ${when}`}`; };
  /** The bottom of a line: its buttons, or what became of it. Both are as tall, so the next line's buttons never move under a finger. */
  const foot = (id: string, buttons: Safe) => {
    const s = steps[id];
    if (s?.going) return html`<p class="step going" data-step="${id}" tabindex="-1">${on(s.going)}</p>`;
    if (s?.said) return html`<p class="step ${s.added ? 'good' : ''}" data-step="${id}" tabindex="-1">${icon(s.added ? 'ui-check' : 'ui-close')}<span>${s.said}</span></p>`;
    return html`${s?.failed && html`<p class="problem">That may not have gone in. Try it again.</p>`}<div class="suggestion-foot">${buttons}</div>`;
  };
  const row = (id: string, e: Entry, when: Safe | string, more: Safe | false, buttons: Safe) => {
    const { title, under } = labelsFor(e, labels());
    return html`<li class="suggestion ${steps[id]?.said ? 'done' : ''}"><div class="suggestion-head">${typeIcon(e)}<span class="entry-text"><b>${title}</b>${under && html`<span class="under">${under}</span>`}<span class="when">${when}</span>${e.note && html`<span class="under">${e.note}</span>`}</span></div>${more}${foot(id, buttons)}</li>`;
  };
  const changed = changes.map(({ id, was, now }) => row(id, { ...was, note: undefined }, now ? html`Was ${at(was)}<br>Now ${at(now)}` : html`${at(was)}<br>No longer in your planner`, false,
    html`<button class="small-button quiet" data-do="dismiss" data-v="${id}">Leave it</button><button class="small-button" data-do="approve" data-v="${id}">${now ? 'Update' : 'Remove'}</button>`));
  const fresh = (items ?? []).map(x => {
    const open = planner.open === x.id, told = steps[x.id], still = told?.going || told?.said ? html` readonly` : '', name = told?.going || told?.said ? named(x) : undefined;
    const e: Entry = { ...x, ...(name && { title: name }), owner: x.owner ?? 'a', allDay: !x.start };
    return row(x.id, e, at(x), html`${x.ask === 'who' && !open && html`<label class="field"><span>Who with? (optional)</span><input name="who-${x.id}" maxlength="40" value="${app.forms[`who-${x.id}`] ?? ''}" enterkeyhint="done" autocomplete="off"${still}></label>`}
      ${open && html`<label class="field"><span>In your own words (optional)</span><input name="title-${x.id}" maxlength="${settings.add.titleLimit}" value="${app.forms[`title-${x.id}`] ?? ''}"${still}></label><label class="field"><span>Note (optional)</span><input name="note-${x.id}" maxlength="${settings.add.noteLimit}" value="${app.forms[`note-${x.id}`] ?? ''}"${still}></label>`}`,
    html`<button class="small-button quiet" data-do="dismiss" data-v="${x.id}">Skip</button>${!open && html`<button class="small-button quiet" data-do="plan-words" data-v="${x.id}">Edit</button>`}<button class="small-button" data-do="approve" data-v="${x.id}">${icon('ui-plus')}Add it</button>`);
  });
  const told = Object.values(steps), added = told.filter(s => s.added).length, going = told.some(s => s.going), n = untouched().length;
  const tally = going ? on('Saving. Google takes a few seconds for each one.')
    : told.length && (added || !waiting()) ? html`${icon('ui-check')}<span>${added > 0 && `${added} added to your plans. `}${!waiting() && 'All caught up.'}</span>` : 'Nothing goes in your plans until you say so.';
  return {
    title: 'From your planner',
    body: planner.problem ? html`<p class="nothing">Couldn't reach the planner. Try again in a bit.</p>` : !items ? html`<p class="nothing going">${on('Reading your planner. It takes a few seconds.')}</p>` : html`
      <p class="sub tally ${going ? 'going' : added ? 'good' : ''}" role="status">${tally}</p>
      ${changed.length > 0 && html`<h3>Changed in your planner</h3><ul class="entries">${changed}</ul>${fresh.length > 0 && html`<h3>New</h3>`}`}
      ${fresh.length ? html`<ul class="entries">${fresh}</ul>` : !changed.length && html`<p class="nothing">${icon('ui-check')}All caught up.</p>`}
      <p class="hint counts">${line(planner.notRecognised, 'line left in your planner', 'lines left in your planner')}${line(planner.needsChecking, 'needs checking', 'need checking')}</p>`,
    ...(all ? { foot: html`<p class="step going">${on(all.at ? `Added ${all.at} of ${all.of}. Keep WW open...` : `Adding ${all.of}. Keep WW open...`)}</p>` }
      : (added > 0 || n > 1) && { foot: html`${added > 0 && html`<button class="${n > 1 ? 'plain-button' : 'main-button'}" data-do="see-plans">See them in Plans</button>`}${n > 1 && html`<button class="main-button" data-do="approve" data-v="*">Add all ${n}</button>`}` }),
  };
}
