// The small timetable on the home screen: one list in the order of the clock, each plan in the colour of whoever it belongs to.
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

/** One plan on a line of its own: whose it is at the end, so nobody has to remember which side is whose. */
function slot(s: Snapshot, x: Slot, date: string): Safe {
  const [what, ...more] = words(x, date), { owner } = x.entry;
  return html`<button type="button" class="slot ${x.done ? 'done' : ''}" data-who="${owner}" data-do="entry" data-v="${x.entry.id}|${date}">${typeIcon(x.entry, date)}<span class="slot-text"><b>${what}</b>${more.map(m => html` <small>${m}</small>`)}</span>${x.entry.hidden && icon('ui-hidden')}<span class="whose">${owner === 'both' ? 'Together' : nameOf(s, owner)}</span></button>`;
}

export function timetablePanel(s: Snapshot): Safe {
  const { date, rows: all, now: started, more, idle, evening } = read(s), order = [other(s.me), s.me];
  // A row that was only there to say "Nothing on" isn't needed in one list: that has a line of its own at the end.
  const rows = all.filter(r => r.a.length || r.b.length || r.both.length), said = order.filter(who => saidOf(s, who, date).length), now = started < 0 ? started : Math.max(0, started - (all.length - rows.length)), free = idle.filter(who => !said.includes(who));
  const title = peek.ahead === 0 ? 'Today' : peek.ahead === 1 ? 'Tomorrow' : longDate(date), known = s.days[s.me][date];
  const line = now >= 0 && rows.some(r => r.at) && html`<span class="now-line"><i></i></span>`;

  const at = (r: { at: string }) => (r.at ? shortTime(r.at, inChinese()) : inChinese() ? '全天' : 'All day'); // whatever describes a plan is in the reader's language

  // Read aloud as two short lists, one person at a time.
  const list = (who: PersonId) => [...saidOf(s, who, date), ...rows.flatMap(r => [...r[who], ...r.both].map(x => [r.at && at(r), ...words(x, date)].filter(Boolean).join(' ')))].join('; ') || 'nothing on';
  const spoken = known ? `${title}. ${order.map(who => `${nameOf(s, who)}: ${list(who)}`).join('. ')}.${evening ? ' The evening is open for both of you.' : ''}` : `${title}. Needs a connection.`;

  const own = (who: PersonId) => html`<span class="slot filled" data-who="${who}">${sticker(signFor(saidOf(s, who, date)[0]!))}<span class="slot-text"><b>${saidOf(s, who, date).join(', ')}</b></span><span class="whose">${nameOf(s, who)}</span></span>`;
  const grid = html`${said.length > 0 && html`<span class="at"></span><span class="slots">${said.map(own)}</span>`}
    ${rows.map((r, i) => html`${i === now && line}<span class="at">${at(r)}</span><span class="slots">${[...r.both, ...order.flatMap(who => r[who])].map(x => slot(s, x, date))}</span>`)}
    ${now >= rows.length && line}
    ${evening && html`<span class="at">Evening</span><span class="slots"><span class="slot open-slot">${icon('ui-moon')}<span class="slot-text"><b>Free for both of you</b></span></span></span>`}
    ${free.length === 1 && html`<span></span><span class="nothing">${free[0] === s.me ? 'You have nothing on' : `${nameOf(s, free[0]!)} has nothing on`}</span>`}
    ${more > 0 && html`<span></span><span class="nothing">and ${more} more</span>`}`;

  return html`<section class="panel day-plan" aria-label="Timetable">
    <div class="panel-top"><h2>${title}</h2><span class="pager">
      <button class="round" data-do="peek" data-v="-1" aria-label="Day before"${peek.ahead <= 0 && html` disabled`}>${icon('ui-left')}</button>
      <button class="round" data-do="peek" data-v="1" aria-label="Day after"${peek.ahead >= settings.today.daysAhead && html` disabled`}>${icon('ui-right')}</button></span></div>
    <div class="timetable ${known && (rows.length || said.length) ? '' : 'plain'}"><button type="button" class="whole-day" data-do="day" data-v="${date}" aria-label="${spoken}"></button>${!known ? html`<span class="nothing">Needs a connection</span>`
      : rows.length || said.length ? grid : html`<span class="nothing">Nothing on for either of you</span>`}</div>
  </section>`;
}
