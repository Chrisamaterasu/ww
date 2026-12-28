// The small timetable on the home screen: one column each, one short line per plan, shared plans across both.
import settings from '../settings.json' with { type: 'json' };
import type { PersonId, Snapshot } from '../core/types.ts';
import { addDays, longDate, melbourne, shortTime } from '../core/dates.ts';
import { timetable, type Slot } from '../core/today.ts';
import { shortLabel } from '../core/words.ts';
import { other, typeIcon } from './bits.ts';
import { html, type Safe } from './html.ts';
import { saidOf } from './say.ts';
import { signFor } from './signs.ts';
import { icon, inChinese, labels, sticker } from './theme.ts';

/** Which day is showing: 0 is today. Goes back to today whenever the app is put away. */
export const peek = { ahead: 0 };

function read(s: Snapshot) {
  const date = addDays(s.today, peek.ahead), clock = peek.ahead ? null : melbourne(Date.now()).time;
  return { date, ...timetable(s.entries, date, clock, inChinese()), evening: s.open.includes(date) && !(clock && clock >= settings.evening.end) };
}
/** Changes only when the timetable would look different, so the screen isn't redrawn for nothing. */
export function timetableMark(s: Snapshot): string {
  const t = read(s);
  return [t.date, t.now, t.evening, t.rows.flatMap(r => [...r.a, ...r.b, ...r.both]).filter(x => x.done).length].join();
}

const nameOf = (s: Snapshot, who: PersonId) => (who === s.me ? 'You' : s.people[who].name);
const words = (x: Slot, date: string) => [shortLabel(x.entry, labels(), date), x.entry.site, x.tail].filter(Boolean) as string[];

function slot(x: Slot, date: string): Safe {
  const [what, ...more] = words(x, date);
  return html`<span class="slot ${x.done ? 'done' : ''}" data-who="${x.entry.owner}">${typeIcon(x.entry, date)}<span class="slot-text"><b>${what}</b>${more.map(m => html` <small>${m}</small>`)}</span>${x.entry.hidden && icon('ui-hidden')}</span>`;
}

export function timetablePanel(s: Snapshot): Safe {
  const { date, rows: all, now: started, more, idle, evening } = read(s), order = [other(s.me), s.me];
  // What each has put on the day in their own words comes first. A row that was only there to say "Nothing on" isn't needed as well.
  const said = order.some(who => saidOf(s, who, date).length), rows = said ? all.filter(r => r.a.length || r.b.length || r.both.length) : all, now = started < 0 ? started : started - (all.length - rows.length);
  const title = peek.ahead === 0 ? 'Today' : peek.ahead === 1 ? 'Tomorrow' : longDate(date), known = s.days[s.me][date];
  const nothing = html`<span class="nothing">Nothing on</span>`, quiet = said ? -1 : rows.findIndex(r => !r.at && !r.both.length), line = now >= 0 && rows.some(r => r.at) && html`<span class="now-line"><i></i></span>`;
  const open = html`<span class="open-mark">${icon('ui-moon')}Open for both of you</span>`;

  const at = (r: { at: string }) => (r.at ? shortTime(r.at, inChinese()) : inChinese() ? '全天' : 'All day'); // whatever describes a plan is in the reader's language

  // Read aloud as two short lists, one person at a time.
  const list = (who: PersonId) => [...saidOf(s, who, date), ...rows.flatMap(r => [...r[who], ...r.both].map(x => [r.at && at(r), ...words(x, date)].filter(Boolean).join(' ')))].join('; ') || 'nothing on';
  const spoken = known ? `${title}. ${order.map(who => `${nameOf(s, who)}: ${list(who)}`).join('. ')}.${evening ? ' The evening is open for both of you.' : ''}` : `${title}. Needs a connection.`;

  const grid = html`<span></span>${order.map(who => html`<span class="col-name" data-who="${who}">${nameOf(s, who)}</span>`)}
    ${said && html`<span class="at"></span>${order.map(who => { const own = saidOf(s, who, date); return html`<span class="slots">${own.length ? html`<span class="slot filled" data-who="${who}">${sticker(signFor(own[0]!))}<span class="slot-text"><b>${own.join(', ')}</b></span></span>` : idle.includes(who) && nothing}</span>`; })}`}
    ${rows.map((r, i) => html`${i === now && line}<span class="at">${at(r)}</span>${r.both.length
      ? html`<span class="slots wide">${r.both.map(x => slot(x, date))}</span>`
      : order.map(who => html`<span class="slots">${r[who].map(x => slot(x, date))}${i === quiet && idle.includes(who) && nothing}</span>`)}`)}
    ${now >= rows.length && line}
    ${evening && html`<span class="at">Evening</span><span class="slots wide">${open}</span>`}
    ${more > 0 && html`<span></span><span class="slots wide nothing">and ${more} more</span>`}`;

  return html`<section class="panel day-plan" aria-label="Timetable">
    <div class="panel-top"><h2>${title}</h2><span class="pager">
      <button class="round" data-do="peek" data-v="-1" aria-label="Day before"${peek.ahead <= 0 && html` disabled`}>${icon('ui-left')}</button>
      <button class="round" data-do="peek" data-v="1" aria-label="Day after"${peek.ahead >= settings.today.daysAhead && html` disabled`}>${icon('ui-right')}</button></span></div>
    <button class="timetable ${known && (rows.length || said) ? '' : 'plain'}" data-do="day" data-v="${date}" aria-label="${spoken}">${!known ? html`<span class="nothing">Needs a connection</span>`
      : rows.length || said ? grid : html`<span class="nothing">Nothing on for either of you</span>`}</button>
  </section>`;
}
