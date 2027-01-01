// The month at the top of Plans: a dot for whoever has something on, a star for something to look forward to, and the tapped day under it.
import type { Entry, PersonId, Snapshot } from '../core/types.ts';
import { addDays, dayName, dayNumber, longDate, mondayOf, monthName } from '../core/dates.ts';
import { FURTHER, lastMonth, marks, monthDays, monthOf, plansOn, showing, tapped, WEEKS } from '../core/month.ts';
import { other } from './bits.ts';
import { html, type Safe } from './html.ts';
import { saidRows } from './say.ts';
import { icon } from './theme.ts';

const dot = (who: PersonId) => html`<i class="dot" data-who="${who}"></i>`;
export function monthPanel(s: Snapshot, row: (e: Entry, d: string) => Safe): Safe {
  const { at, pick } = showing(s), days = monthDays(at), known = addDays(mondayOf(s.today), WEEKS * 7 - 1), last = days.at(-1)!, name = (who: PersonId) => (who === s.me ? 'You' : s.people[who].name);
  const full = s.later.length >= FURTHER ? s.later[FURTHER - 1]!.startDate : '', weekly = last > known && [...s.entries, ...s.later].some(e => e.repeats);
  const cell = (d: string) => {
    const gone = d < s.today, { who, star } = gone ? { who: [], star: false } : marks(s, d), says = [...who.map(name), star && 'something to look forward to'].filter(Boolean).join(', ');
    return html`<button type="button" class="${d === s.today && 'today'} ${monthOf(d) !== at && 'beside'}" data-do="month-day" data-v="${d}" aria-pressed="${d === pick ? 'true' : 'false'}" aria-label="${longDate(d)}${gone ? '' : `: ${says || 'nothing on'}`}" ${gone && 'disabled'}><b>${dayNumber(d)}</b><span class="day-dots">${star ? icon('ui-star') : who.map(dot)}</span></button>`;
  };
  const list = plansOn(s, pick), words = saidRows(s, pick), quick = tapped(s, pick), near = pick <= known, heading = pick === s.today ? 'Today' : longDate(pick);
  return html`<section class="panel month" aria-label="Month">
      <div class="panel-top"><h2 aria-live="polite">${monthName(at)}</h2><span class="pager">
        <button class="round" data-do="month" data-v="-1" aria-label="Month before"${at <= monthOf(s.today) && html` disabled`}>${icon('ui-left')}</button>
        <button class="round" data-do="month" data-v="1" aria-label="Month after"${at >= lastMonth(s) && html` disabled`}>${icon('ui-right')}</button></span></div>
      <div class="month-names" aria-hidden="true">${days.slice(0, 7).map(d => html`<span>${dayName(d).slice(0, 3)}</span>`)}</div>
      <div class="month-days">${days.map(cell)}</div>
      <p class="month-key" aria-hidden="true">${[other(s.me), s.me].map(who => html`<span>${dot(who)}${name(who)}</span>`)}<span>${icon('ui-star')}Looking forward to</span></p>
      ${full && last > full ? html`<p class="hint">Plans after ${longDate(full)} aren't all here yet.</p>` : weekly && html`<p class="hint">Weekly plans show up to ${longDate(known)}. Single plans show further ahead.</p>`}
    </section>
    <section class="plan-day month-day" aria-label="${heading}">
      <h3>${near ? html`<button data-do="day" data-v="${pick}">${heading}${s.open.includes(pick) && html`<span class="open-mark">${icon('ui-moon')}open</span>`}</button>` : heading}</h3>
      ${list.length || words.length || quick ? html`<ul>${words}${quick && html`<li class="entry"><div class="entry-main"><span class="type-icon">${icon(`type-${quick.type}`)}</span><span class="entry-text"><b>${quick.title}</b></span></div></li>`}${list.map(e => row(e, pick))}</ul>` : html`<p class="nothing">Nothing on.</p>`}
      <button class="main-button" data-do="add" data-v="${pick}">${icon('ui-plus')}Add to ${pick === s.today ? 'today' : `${dayName(pick)} ${dayNumber(pick)}`}</button>
    </section>`;
}
