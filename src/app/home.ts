// The home screen: countdown, two cards, today's timetable, the week, the fun corner. Nothing else.
import settings from '../settings.json' with { type: 'json' };
import type { Entry, FunView, PersonId, Snapshot } from '../core/types.ts';
import { addDays, dateZh, dayNumber, dayShort, daysBetween, longDate, melbourne, mondayOf, range, shortDate } from '../core/dates.ts';
import { eveningPlan } from '../core/week.ts';
import { charging, dayWord, dayWords, feelingSticker, feelingText, labelsFor, picturesOf, timeText } from '../core/words.ts';
import { battery, levelChip, levelKey, mainThing, other, typeIcon, typeId } from './bits.ts';
import { plannerButton, plannerRow } from './planner.ts';
import { recordRow } from './record.ts';
import { daysRow } from './days.ts';
import { calendarRow } from './sheets.ts';
import { app, recall } from './state.ts';
import { fills, fillsOf, saidOf, saidRows, weekFills, weekSays } from './say.ts';
import { saying } from './saying.ts';
import { moreTile } from './signs.ts';
import { html, type Safe } from './html.ts';
import { monthPanel } from './month.ts';
import { timetablePanel } from './timetable.ts';
import { icon, inChinese, labels, sticker, theme } from './theme.ts';
import { demo } from './no-demo.ts';

export const WEEKS = 5;
export const weekTitle = (i: number, monday: string) =>
  i === 0 ? 'This week' : i === 1 ? 'Next week' : `Week of ${longDate(monday).replace(/^\w+ /, '')}`;

/** Someone's evening on a day still to come. Time away says it all by itself, so it has none. */
export function eveningOf(s: Snapshot, who: PersonId, date: string): { date: string; plan?: Entry } | null {
  const day = s.days[who][date];
  if (!day || day.kind === 'away' || date < s.today || (date === s.today && melbourne(Date.now()).time >= settings.evening.end)) return null;
  return { date, plan: eveningPlan(s.entries, who, date) };
}
type Evening = ReturnType<typeof eveningOf>;
const eveningIcon = (v: NonNullable<Evening>) => html`<span class="eve ${v.plan ? 'taken' : ''}">${icon(v.plan ? typeId(v.plan, v.date) : 'ui-moon')}</span>`;
const eveningName = (v: NonNullable<Evening>) => (v.plan ? `evening: ${labelsFor(v.plan, labels(), v.date).title}` : 'evening free');
export const eveningChip = (v: Evening, long = false): Safe | false => !!v && html`<span class="evening">${eveningIcon(v)}<span>${!v.plan ? 'Evening free' : long ? labelsFor(v.plan, labels(), v.date).title : 'Evening plans'}</span></span>`;

/** A few gold words that suit the picture, and under them what the two of them are counting down to, if anything. Adding something to look forward to is behind the plus. */
function countdown(s: Snapshot): Safe {
  const c = s.countdown, w = saying(s);
  const gold = html`<p class="saying"><span>${w.words}</span>${w.means && html`<small>${w.means}</small>`}</p>`;
  if (!c) return gold;
  const n = daysBetween(s.today, c.date);
  return html`${gold}<button class="countdown" data-do="entry" data-v="${c.id}|${c.date}">
    <span class="count-words"><span>${n > 1 ? html`<span class="count">${n}</span> days until` : n === 1 ? 'Tomorrow' : 'Today'}</span><b>${c.title}</b><small>${inChinese() ? dateZh(c.date) : shortDate(c.date)}</small></span></button>`;
}

/** One tap to say how today is. It goes once that's said, so the page stays short; the rest is behind your own card. */
const askMood = (s: Snapshot): Safe | false => !s.feelings[s.me]?.how && !s.feelings[s.me]?.sticker && !s.feelings[s.me]?.vibe && html`<section class="ask-mood" aria-labelledby="ask-mood"><h2 id="ask-mood">How's today going?</h2>
  <div class="ask-faces">${settings.feelings.how.map(h => html`<button data-do="how-now" data-v="${h.id}">${sticker(h.sticker)}<span>${h.label}</span></button>`)}${moreTile('mood-more')}</div></section>`;

function card(s: Snapshot, who: PersonId): Safe {
  const mine = who === s.me, f = s.feelings[who], text = feelingText(f, s.words), face = feelingSticker(f);
  const today = s.days[who][s.today], thing = mainThing(s, s.today, who), power = s.battery[who];
  const words = thing && labelsFor(thing, labels(), s.today), made = fills(fillsOf(s, who, s.today)), says = f?.vibe || text;
  return html`<button class="person" data-who="${who}" data-do="${mine ? 'me' : 'them'}">
    <span class="person-top"><span class="person-name">${mine ? 'You' : s.people[who].name}</span>${mine && html`<span class="pencil">${icon('ui-pencil')}<span class="sr">Change how you are going</span></span>`}</span>
    <span class="mood ${says ? 'felt' : ''}">${says
      ? html`${face ? sticker(face) : html`<span class="big-icon">${icon('ui-wave')}</span>`}<span class="feeling">${says}</span>${f?.vibe && text && html`<small>${text}</small>`}${made}`
      : html`<span class="big-icon" data-level="${levelKey(today)}">${thing ? typeIcon(thing, s.today) : icon(today ? 'level-free' : 'ui-refresh')}</span>
        <span class="doing"><b>${words ? words.title : today ? 'A free day' : 'Not saved yet'}</b>${made || html`<small>${words ? [words.under, timeText(thing!, s.today, inChinese())].filter(Boolean).join(inChinese() ? '，' : ', ') : today ? 'Nothing on' : 'Needs a connection'}</small>`}</span>`}</span>
    ${charging(f).length > 0 && html`<span class="chip recharge">${icon('type-recharge')}<span>${charging(f).join(', ')}</span></span>`}
    <span class="person-foot">${levelChip(today, false, s.people[who].levels)}${eveningChip(eveningOf(s, who, s.today))}${power && battery(power)}</span>
  </button>`;
}

/** A swipe's worth of days at a time. Today always comes first; the days already gone this week are one swipe back. */
function pages(s: Snapshot): { title: string; dates: string[] }[] {
  const monday = mondayOf(s.today), last = addDays(monday, WEEKS * 7 - 1), gone = daysBetween(monday, s.today), out: { title: string; dates: string[] }[] = [];
  if (gone) out.push({ title: 'Earlier this week', dates: range(monday, gone) });
  for (let from = s.today; from <= last; from = addDays(from, 7)) out.push({ title: from === s.today ? 'The week ahead' : `From ${shortDate(from)}`, dates: range(from, Math.min(7, daysBetween(from, last) + 1)) });
  return out;
}
/** Which of them starts with today. */
export const thisPage = (s: Snapshot): number => (s.today === mondayOf(s.today) ? 0 : 1);
function week(s: Snapshot): Safe {
  const order = [other(s.me), s.me], all = pages(s);
  return html`<section class="panel week" aria-label="How busy the days ahead are">
    <div class="panel-top"><h2 id="week-title">${all[thisPage(s)]!.title}</h2>
      <span class="pager"><button class="round" data-do="week" data-v="-1" aria-label="Earlier days">${icon('ui-left')}</button><button class="round" data-do="week" data-v="1" aria-label="Later days">${icon('ui-right')}</button></span></div>
    <div class="weeks" data-scroll="weeks" tabindex="-1">${all.map(({ title, dates }) => html`<div class="one-week" data-title="${title}">
        <div class="days" aria-hidden="true">${dates.map(d => html`<span class="${d === s.today ? 'today' : ''}">${d === s.today ? 'Today' : dayShort(d)}<b>${dayNumber(d)}</b></span>`)}</div>
        ${order.map(who => html`<div class="row-top"><h3 class="row-name" data-who="${who}">${who === s.me ? 'You' : s.people[who].name}</h3>${weekSays(s, who, mondayOf(dates[0]!))}</div>
          <div class="heat">${dates.map(d => {
            const l = s.days[who][d], own = s.people[who].levels, made = s.why?.[who]?.[d], lit = s.keen.match && d === s.today, eve = eveningOf(s, who, d);
            return html`<button data-do="day" data-v="${d}" data-level="${levelKey(l)}" class="${lit ? 'lit' : ''}" aria-label="${who === s.me ? 'You' : s.people[who].name}, ${longDate(d)}: ${l ? dayWords(l, own) : 'not saved on this phone'}${made && `, ${made.join(', then ')}`}${eve && `, ${eveningName(eve)}`}" ${made ? 'data-made=""' : ''}>${l ? html`${icon(`level-${levelKey(l)}`)}<span>${dayWord(l, own)}</span>${eve && eveningIcon(eve)}` : html`<span>?</span>`}</button>`;
          })}</div>${weekFills(s, who, dates)}`)}</div>`)}</div>
    <p class="eve-key"><span class="evening"><span class="eve">${icon('ui-moon')}</span>Evening free</span><span class="evening"><span class="eve taken">${icon('type-social')}</span>Evening plans</span></p>
  </section>`;
}

/** see: a tap on the picture opens it at full size. Left out where the whole tile already does something else. */
export function funContent(f: FunView, see = false): Safe {
  const all = picturesOf(f), shown = all.map((id, i) => { const one = html`<span class="picture" data-picture="${id}"></span>`; return see ? html`<button type="button" class="see" data-do="see" data-v="${id}" aria-label="See ${all.length > 1 ? `picture ${i + 1} of ${all.length}` : 'this picture'} bigger">${one}</button>` : one; });
  return html`${all.length > 1 ? html`<span class="shots" data-n="${all.length}">${shown}</span>` : all.length ? shown : f.sticker ? sticker(f.sticker, true) : ''}${f.phrase && html`<span class="phrase">${f.phrase}</span>`}`;
}

function fun(s: Snapshot): Safe {
  const you = other(s.me), theirs = s.fun[you], mine = s.fun[s.me];
  const three = ['sunny', 'juggling', 'little-win'].map(id => sticker(id));
  return html`<section class="panel fun"><h2>How was your day?</h2>
    <div class="fun-tiles">
      ${theirs && html`<div class="tile" data-who="${you}"><span class="tile-name">${s.people[you].name}</span>${funContent(theirs, true)}</div>`}
      <button class="tile ${mine ? '' : 'empty'}" data-who="${s.me}" data-do="fun">${mine
        ? html`<span class="tile-name">You</span>${funContent(mine)}`
        : html`<span class="peek">${three}</span><span class="phrase">A sticker, a word or a picture</span>`}</button>
    </div>${recordRow}</section>`;
}

/** What this phone's owner would rather not have on the home page. Only ever about this phone. */
export const away = (): string[] => { const x = recall<string[]>('away'); return Array.isArray(x) ? x : []; };
/** The round arrow. It turns into words only when something needs saying. */
const again = html`<button class="round again" data-do="refresh">${icon('ui-refresh')}<span class="tick">${icon('ui-check')}</span><span class="sr">Refresh.</span><span class="sr" id="ago"></span><span class="word" aria-hidden="true">Offline</span><span class="word new" aria-hidden="true">Update</span></button>`;
export function home(s: Snapshot): Safe {
  const gone = away(), on = (part: keyof typeof settings.home) => !gone.includes(part);
  return html`<header class="scene home-top"><div class="top-line">
      <span class="top-right">${demo.badge()}${plannerButton(s)}<button class="round" data-do="settings" aria-label="Settings">${icon('ui-gear')}</button>${again}</span></div>
      ${countdown(s)}</header>
    <main class="home">
      ${s.keen.match && html`<p class="both-keen">${icon('ui-star')}You're both keen tonight!</p>`}
      <div class="people">${card(s, other(s.me))}${card(s, s.me)}</div>
      ${on('ask') && askMood(s)}
      ${on('today') && timetablePanel(s)}
      ${on('week') && week(s)}
      ${on('fun') && fun(s)}
    </main>`;
}

export function plans(s: Snapshot, row: (e: Snapshot['entries'][number], d: string) => Safe, onDay: (s: Snapshot, d: string) => Snapshot['entries']): Safe {
  const first = mondayOf(s.today), soon = s.open.filter(d => daysBetween(s.today, d) < 14);
  // Every plan again, in order. The month does most of the work, so this waits to be asked for.
  const weeks = Array.from({ length: WEEKS }, (_, i) => {
    const monday = addDays(first, i * 7);
    const days = range(monday, 7).filter(d => d >= s.today).map(d => [d, onDay(s, d)] as const).filter(([d, l]) => l.length || saidOf(s, s.me, d).length || saidOf(s, other(s.me), d).length);
    return days.length > 0 && html`<section class="plan-week"><h2>${weekTitle(i, monday)}</h2>
      ${days.map(([d, list]) => html`<div class="plan-day"><h3><button data-do="day" data-v="${d}">${d === s.today ? 'Today' : longDate(d)}${s.open.includes(d) && html`<span class="open-mark">${icon('ui-moon')}open</span>`}</button></h3><ul>${saidRows(s, d)}${list.map(e => row(e, d))}</ul></div>`)}</section>`;
  });
  const later = s.later.length > 0 && html`<section class="plan-week"><h2>Later</h2>${s.later.map(e => html`<div class="plan-day"><h3>${longDate(e.startDate)}${e.startDate.slice(0, 4) !== s.today.slice(0, 4) && ` ${e.startDate.slice(0, 4)}`}</h3><ul>${row(e, e.startDate)}</ul></div>`)}</section>`;
  const list = (weeks.some(Boolean) || !!later) && html`${weeks}${later}`, open = app.forms.list === '1';
  return html`<header class="scene page-top"><div class="top-line"><h1>Plans</h1><span class="top-right">${again}<button class="round" data-do="settings" aria-label="Settings">${icon('ui-gear')}</button></span></div></header>
    <main>
      ${monthPanel(s, row)}
      ${plannerRow(s)}
      ${daysRow(s)}
      ${calendarRow(s)}
      <button class="link-row" data-do="busy-days">${icon('level-busy')}<span>How busy are your days?</span>${icon('ui-right')}</button>
      ${soon.length > 0 && html`<section class="open-evenings"><h2>${icon('ui-moon')}Open evenings</h2><p>${soon.map(d => html`<button class="chip open" data-do="day" data-v="${d}">${d === s.today ? 'Tonight' : `${dayShort(d)} ${dayNumber(d)}`}</button>`)}</p></section>`}
      ${list !== false && html`<button class="link-row unfold" data-do="list" aria-expanded="${open ? 'true' : 'false'}">${icon('ui-list')}<span>${open ? 'Hide the list' : 'See everything as a list'}<small>All plans, in order</small></span>${icon('ui-right')}</button>`}
      ${open && list}
    </main>`;
}
