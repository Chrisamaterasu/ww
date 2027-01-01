// Looking back: what the two of them put up, a month at a time. Fetched when it is opened and never kept on the phone.
import type { DayNote, PersonId, Reply, Snapshot } from '../core/types.ts';
import { longDate, monthName } from '../core/dates.ts';
import { charging, feelingSticker, feelingText, PICTURES } from '../core/words.ts';
import { battery, other } from './bits.ts';
import { html, type Safe } from './html.ts';
import { funContent } from './home.ts';
import { fills } from './say.ts';
import { icon, sticker } from './theme.ts';
import settings from '../settings.json' with { type: 'json' };
import { onPair } from './state.ts';

const EMPTY = { now: null as NonNullable<Reply['record']> | null, problem: false, sure: '' };
/** sure: the day whose "Remove" has been tapped once. */
export const back = structuredClone(EMPTY);
onPair.push(() => Object.assign(back, structuredClone(EMPTY)));

export function took(r: Reply): void { back.sure = ''; back.problem = !r.record && !back.now; if (r.record) back.now = r.record; }
/** The months either side of this one that have something in them. */
const beside = () => { const all = back.now?.months ?? [], i = all.indexOf(back.now?.month ?? ''); return { newer: all[i - 1], older: all[i + 1] }; };

export const recordRow = html`<button class="link-row" data-do="record">${icon('ui-book')}<span>Looking back</span>${icon('ui-right')}</button>`;

function part(s: Snapshot, who: PersonId, date: string, n: DayNote): Safe {
  const how = feelingSticker(n.feeling ?? null), says = feelingText(n.feeling ?? null, s.words), rest = charging(n.feeling);
  return html`<div class="tile" data-who="${who}"><span class="tile-name">${who === s.me ? 'You' : s.people[who].name}</span>
    ${n.fun && funContent(n.fun, true)}
    ${(says || n.feeling?.vibe) && html`<span class="felt">${how && sticker(how)}<span>${[n.feeling?.vibe, says].filter(Boolean).join('. ')}</span></span>`}
    ${fills(n.why ?? [])}
    ${rest.length > 0 && html`<span class="chip">${icon('type-recharge')}${rest.join(', ')}</span>`}
    ${n.battery && battery({ word: n.battery, percent: 0, guess: false })}
    ${who === s.me && (back.sure === date ? html`<button class="small-button" data-do="forget" data-v="${date}">Remove for good?</button>` : html`<button class="small-button quiet" data-do="forget-ask" data-v="${date}">Remove</button>`)}</div>`;
}

/** The month in a few numbers: how the days felt, and what filled them most. Counted here, from what is already on the page. */
function glance(s: Snapshot, days: NonNullable<Reply['record']>['days'], now: boolean): Safe | false {
  const row = (who: PersonId) => {
    const notes = days.flatMap(d => d[who] ?? []), why = new Map<string, number>(); for (const n of notes) for (const w of new Set(n.why ?? [])) why.set(w, (why.get(w) ?? 0) + 1);
    const felt = [...settings.feelings.how.map(h => ({ ...h, n: notes.filter(d => d.feeling?.how === h.id).length })), ...Object.entries(PICTURES).map(([id, label]) => ({ sticker: id, label, n: notes.filter(d => d.feeling?.sticker === id).length })).sort((x, y) => y.n - x.n).slice(0, 4)].filter(h => h.n), top = [...why].sort((x, y) => y[1] - x[1]).slice(0, 3);
    return (felt.length > 0 || top.length > 0) && html`<div class="glance-row"><h4 data-who="${who}">${who === s.me ? 'You' : s.people[who].name}</h4>${felt.length > 0 && html`<p class="tallies">${felt.map(h => html`<span class="tally">${sticker(h.sticker)}<span><b>${h.n}</b> ${h.label.toLowerCase()}</span></span>`)}</p>`}
      ${top.length > 0 && html`<p>${top.map(([w, n], i) => html`${i ? ', ' : ''}${w}${n > 1 && html` <b>×${n}</b>`}`)}</p>`}</div>`;
  };
  const rows = [row(other(s.me)), row(s.me)]; if (days.length < 3 || !rows.some(Boolean)) return false;
  return html`<section class="glance"><h3>${now ? 'The month so far' : 'The month in short'}</h3>${rows}</section>`;
}

export function recordSheet(s: Snapshot): { title: string; body: Safe } {
  const { now, problem } = back, { newer, older } = beside(), you = other(s.me);
  const page = (v: string | undefined, name: string, sign: string) => html`<button class="round" data-do="record-month" data-v="${v ?? ''}" aria-label="${name}" ${v ? '' : 'disabled'}>${icon(sign)}</button>`;
  return {
    title: 'Looking back',
    body: problem ? html`<p class="nothing">Couldn't fetch it. Try again when you're online.</p>` : !now ? html`<p class="nothing going">${icon('ui-refresh')}<span>Finding it...</span></p>` : html`
      <div class="pager months">${page(older, 'The month before', 'ui-left')}<h3 aria-live="polite">${monthName(now.month)}</h3>${page(newer, 'The month after', 'ui-right')}</div>
      ${glance(s, now.days, s.today.startsWith(now.month))}
      ${now.days.length ? now.days.map(d => html`<section class="past"><h4>${d.date === s.today ? 'Today' : longDate(d.date)}</h4><div class="fun-tiles">${([you, s.me] as const).map(who => d[who] && part(s, who, d.date, d[who]))}</div></section>`)
        : html`<p class="nothing">Nothing here yet. Whatever either of you puts up from now on stays here.</p>`}
      <p class="hint">You both see this. Taps on "Keen for something tonight" are never kept. Anything over two years old goes by itself.</p>`,
  };
}
