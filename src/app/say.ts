// Everything people put in their own words: moods, what fills a day, whole weeks, and names for how busy a day is.
import settings from '../settings.json' with { type: 'json' };
import type { DayLevel, EntryType, How, Need, PersonId, Say, Snapshot } from '../core/types.ts';
import { addDays, dayNumber, dayShort, mondayOf, range, sayTime } from '../core/dates.ts';
import { LEVELS } from '../core/week.ts';
import { dayWord, shortLabel } from '../core/words.ts';
import { choice, onDay, other, ownerTag } from './bits.ts';
import { eveningOf, weekTitle, WEEKS } from './home.ts';
import { html, type Safe } from './html.ts';
import { icon, inChinese, labels, sticker } from './theme.ts';
import { app } from './state.ts';
import { setOf, sign, signFor } from './signs.ts';
import type { Sheet } from './sheets.ts';

const lists = (s: Snapshot): Say => s.say ?? { vibes: [], why: settings.say.why, weeks: settings.say.weeks };

/** A button of its own under a list, "My own words", and the box it opens. */
export function ownWords(kind: string, placeholder: string, limit: number): { button: Safe; box: Safe | false } {
  const open = app.forms.own === kind;
  return { button: html`<button type="button" class="extra" data-do="own" data-v="${kind}" aria-expanded="${open ? 'true' : 'false'}">${icon('ui-pencil')}My own words</button>`, box: open && html`<div class="inline-form"><input id="own-words" name="own-text" maxlength="${limit}" placeholder="${placeholder}" aria-label="In your own words" value="${app.forms['own-text'] ?? ''}" enterkeyhint="done" autocomplete="off"><button class="small-button" data-do="own-save" data-v="${kind}">Add</button></div>` };
}

// ---- moods

const VIBES = settings.feelings.vibes as Record<How, string[]>, HOWS = Object.keys(VIBES) as How[];
/** Which face a line belongs with, so that picking the line first picks the face too. */
export const faceOf = (vibe: string): How | undefined => HOWS.find(h => VIBES[h].includes(vibe));
/** A few at a time, different ones each day. "More" shows the lot. */
export function vibes(s: Snapshot, bare = false): Safe {
  const f = s.feelings[s.me], set = setOf(f?.sticker), how = set ? settings.feelings.pictureMood[set as 'good'] as How : f?.how, all = how ? VIBES[how] : HOWS.flatMap(h => VIBES[h]), more = app.forms['more-vibes'] === '1', turn = dayNumber(s.today), step = how ? 1 : 7;
  const some = more ? all : Array.from({ length: 6 }, (_, i) => all[(turn + i * step) % all.length]!), mine = lists(s).vibes, shown = [...new Set([...(f?.vibe ? [f.vibe] : []), ...some, ...mine])];
  const own = ownWords('vibe', 'Hot chocolate and a dream', settings.feelings.vibeLimit);
  return html`${!bare && html`<h3>In a few words</h3>`}<div class="signs wide">${shown.map(v => sign('vibe', v, v, f?.vibe === v))}</div>
    <div class="extras">${!more && html`<button type="button" class="extra" data-do="more-vibes">${icon('ui-down')}More like these</button>`}${own.button}</div>${own.box}`;
}

// ---- what fills a day

const COUNTS = settings.say.counts as EntryType[];
/** Their own words for it. Without any, a day with two or more things to get through is spelt out from the plans. */
export function fillsOf(s: Snapshot, who: PersonId, date: string): string[] {
  const own = s.why?.[who]?.[date]; if (own?.length) return own;
  const due = onDay(s, date, who).filter(e => !e.hidden && COUNTS.includes(e.type)); if (due.length < 2) return [];
  return due.map(e => shortLabel(e, labels(), date) + (e.start && e.startDate === date && !inChinese() ? ` from ${sayTime(e.start)}` : ''));
}
export const fills = (list: string[]): Safe | false => list.length > 0 && html`<span class="fills">${list.map((x, i) => html`${i > 0 && html`${icon('ui-right')}<span class="sr">then</span>`}<span>${x}</span>`)}</span>`;
/** The words someone put on a day, exactly those and nothing worked out. */
export const saidOf = (s: Snapshot, who: PersonId, date: string): string[] => s.why?.[who]?.[date] ?? [];
/** They stand among the day's plans, with whose they are, on both phones. */
export const saidRows = (s: Snapshot, date: string): Safe[] => [other(s.me), s.me].filter(who => saidOf(s, who, date).length).map(who => html`<li class="entry filled"><div class="entry-main">${sticker(signFor(saidOf(s, who, date)[0]!))}<span class="entry-text"><b>${fills(saidOf(s, who, date))}</b></span><span class="entry-side">${ownerTag(s, who)}</span></div></li>`);
/** Under someone's week, from today on: a square only has room for a dot. The squares already say it aloud. */
const WEEK_SAYS = 4;
export function weekFills(s: Snapshot, who: PersonId, dates: string[]): Safe | false {
  const days = dates.filter(d => d >= s.today && saidOf(s, who, d).length), more = days.length - WEEK_SAYS;
  return days.length > 0 && html`<p class="week-fills" data-who="${who}" aria-hidden="true">${days.slice(0, WEEK_SAYS).map(d => html`<span><b>${dayShort(d)}</b> ${saidOf(s, who, d).join(', ')}</span>`)}${more > 0 && html`<span>and ${more} more in Plans</span>`}</p>`;
}
/** Adds one at the end, or takes it out. Null when there is no room for another. */
export const toggled = (list: string[], v: string): string[] | null => (list.includes(v) ? list.filter(x => x !== v) : list.length >= settings.say.whyMost ? null : [...list, v]);
export function fillChoices(s: Snapshot, action: string, chosen: string[], before = ''): Safe {
  const own = ownWords(before ? `why ${before}` : 'why', 'Big clinic, then paperwork', settings.say.whyLimit);
  return html`<div class="signs">${[...new Set([...lists(s).why, ...chosen])].map(w => sign(action, before ? `${before}|${w}` : w, w, chosen.includes(w)))}</div><div class="extras">${own.button}</div>${own.box}`;
}

// ---- a whole week

export function weekSays(s: Snapshot, who: PersonId, monday: string): Safe | false {
  const says = s.weeks?.[who]?.[monday];
  if (who !== s.me) return !!says && html`<span class="week-says">${says}</span>`;
  return html`<button class="week-says ${says ? '' : 'empty'}" data-do="say-week" data-v="${monday}">${says ?? 'Sum up your week'}${icon('ui-pencil')}</button>`;
}
const rank = (l: DayLevel) => (l.kind === 'normal' ? LEVELS.indexOf(l.level) : -1);
/** The week in numbers, to help with putting it into words: "3 busy, 1 light, 3 free. 5 evenings open." */
export function weekCount(s: Snapshot, who: PersonId, monday: string): string {
  const dates = range(monday, 7), days = dates.flatMap(d => s.days[who][d] ?? []), names = new Map<string, number>();
  for (const l of [...days].sort((x, y) => rank(y) - rank(x))) { const own = s.people[who].levels, w = l.kind === 'normal' && own?.[l.level] || dayWord(l).toLowerCase(); names.set(w, (names.get(w) ?? 0) + 1); }
  const open = dates.filter(d => { const e = eveningOf(s, who, d); return e && !e.plan; }).length;
  return names.size ? `${[...names].map(([w, n]) => `${n} ${w}`).join(', ')}.${open ? ` ${open} evening${open === 1 ? '' : 's'} open.` : ''}` : '';
}
export function weekSheet(s: Snapshot, monday: string): Sheet {
  const says = s.weeks?.[s.me]?.[monday], i = Array.from({ length: WEEKS }, (_, n) => addDays(mondayOf(s.today), n * 7)).indexOf(monday), own = ownWords(`week ${monday}`, 'Work, drive, repeat', settings.say.weekLimit);
  return {
    title: `${weekTitle(Math.max(0, i), monday)} in a few words`,
    body: html`<p class="sub">It sits beside your name in the week, on both phones.</p>
      ${weekCount(s, s.me, monday) && html`<p class="count-line">${weekCount(s, s.me, monday)}</p>`}
      <div class="signs wide">${[...new Set([...(says ? [says] : []), ...lists(s).weeks])].map(w => sign('week-is', `${monday}|${w}`, w, says === w))}</div><div class="extras">${own.button}</div>${own.box}
      <p class="hint">Anything you type is here to pick next time.</p>
      <button class="link-row" data-do="busy-days">${icon('level-busy')}<span>Say what fills each day</span>${icon('ui-right')}</button>`,
    ...(says && { foot: html`<button class="plain-button" data-do="week-is" data-v="${monday}|">Take it away</button><button class="main-button" data-do="done">Done</button>` }),
  };
}

// ---- make it yours

const PARTS = { lines: 'One-tap lines', vibes: 'Moods', why: 'What fills a day', weeks: 'Weeks', levels: 'How busy', needs: 'What we need' };
export function oursSheet(s: Snapshot): Sheet {
  const part = (app.forms.part ?? 'lines') as keyof typeof PARTS, you = s.people[other(s.me)].name, s2 = settings.say, say = lists(s);
  const list = (name: string, now: string[], most: number, limit: number, words: string) => html`<label class="field"><span>One on each line, up to ${most}</span><textarea name="${name}" rows="${Math.min(most, 10)}" maxlength="${most * (limit + 1)}" autocomplete="off">${app.forms[name] ?? now.join('\n')}</textarea></label><p class="hint">${words}</p>`;
  const line = (name: string, word: string, limit: number, now: string | undefined, plain: string) => html`<label class="field across"><span>${word}</span><input name="${name}" maxlength="${limit}" value="${app.forms[name] ?? now ?? ''}" placeholder="${plain}" enterkeyhint="done" autocomplete="off"></label>`;
  return {
    title: 'Make it yours',
    body: html`<div class="choices" role="group" aria-label="Which words">${Object.entries(PARTS).map(([k, name]) => choice('ours-part', k, name, part === k))}</div>
      ${part === 'lines' && list('lines', s.lines, settings.fun.linesLimit, settings.fun.phraseLimit, `For "How was your day?". Only you see this list. ${you} has their own.`)}
      ${part === 'vibes' && list('say-vibes', say.vibes, s2.listLimit, settings.feelings.vibeLimit, 'Your own ways to say how you are. They come after the ones WW suggests each day.')}
      ${part === 'why' && list('say-why', say.why, s2.listLimit, s2.whyLimit, `What your days are made of. Tap them onto a day so ${you} can see why it's busy.`)}
      ${part === 'weeks' && list('say-weeks', say.weeks, s2.listLimit, s2.weekLimit, 'Ways to sum up a whole week.')}
      ${part === 'levels' && html`${LEVELS.map(l => line(`level-${l}`, settings.levelWords[l], s2.levelLimit, s.people[s.me].levels?.[l], settings.levelWords[l]))}<p class="hint">Your own names for your squares. ${you} sees them on your row too.</p>`}
      ${part === 'needs' && html`${settings.feelings.needs.map(n => line(`word-${n.id}`, n.label, settings.feelings.wordLimit, s.words[n.id as Need], n.says))}<p class="hint">A pet name for "a hug", say. You share these, so a change here shows on both phones.</p>`}`,
    foot: html`<button class="main-button" data-do="ours-save">Save</button>`,
  };
}
/** What has been typed in it, ready to save. Null when nothing has. */
export function typedSay(s: Snapshot) {
  const f = app.forms, out: Record<string, unknown> = {};
  for (const k of ['vibes', 'why', 'weeks']) if (f[`say-${k}`] !== undefined) out[k] = f[`say-${k}`]!.split('\n');
  if (LEVELS.some(l => f[`level-${l}`] !== undefined)) out.levels = Object.fromEntries(LEVELS.map(l => [l, f[`level-${l}`] ?? s.people[s.me].levels?.[l] ?? '']));
  return Object.keys(out).length ? out : null;
}
