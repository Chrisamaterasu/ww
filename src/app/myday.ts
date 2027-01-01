// One page for someone's own day: how it is going, how charged they are, their pictures and words, and the rest folded away underneath. Everything saves as it is tapped.
import settings from '../settings.json' with { type: 'json' };
import type { BatteryMode, Feeling, FunDraft, Need, Snapshot } from '../core/types.ts';
import { shortDate } from '../core/dates.ts';
import { batteryText, charging, picturesOf } from '../core/words.ts';
import { CHARGE, choice, other, toggle } from './bits.ts';
import { html, type Safe } from './html.ts';
import { vibes } from './say.ts';
import type { Sheet } from './sheets.ts';
import { moodPictures, moreTile, needSign, sign } from './signs.ts';
import { know } from './pictures.ts';
import { app } from './state.ts';
import { icon, sticker, theme } from './theme.ts';

/** What is on the page for "How was your day?". dirty: something on it has not been saved yet. day: the day it is for. after: what to say once the pictures are up. sent: a new picture on its way, and the ones that were up before it, in case the answer never comes. */
export const fun: { sticker?: string; pictures: string[]; dirty: boolean; day: string; problem?: string; working?: boolean; section?: string; sending?: string; after?: string; sent?: { fresh: string; had: string[] } } = { pictures: [], dirty: false, day: '' };
export const isNew = (x: string): boolean => x.startsWith('data:');

/** Brings the page up to date with what is saved, unless something on it is still to be saved. Nothing is carried over midnight. */
export function sync(s: Snapshot): void {
  if (fun.sending || fun.working) return;
  if (fun.day !== s.today) Object.assign(fun, { day: s.today, dirty: false, problem: undefined, sent: undefined });
  arrived(s);
  if (fun.dirty) return;
  const f = s.fun[s.me]; fun.sticker = f?.sticker; fun.pictures = picturesOf(f); app.forms.phrase = f?.phrase ?? '';
}
/** A new picture can get there even when the answer is lost. Then the one that turns up is this one, not another to take down or put up twice. */
function arrived(s: Snapshot): void {
  const { fresh, had } = fun.sent ?? {}, id = had && picturesOf(s.fun[s.me]).find(x => !had.includes(x)); if (!id) return;
  if (fun.pictures.includes(fresh!)) { know(id, fresh!); fun.pictures = fun.pictures.map(x => (x === fresh ? id : x)); }
  fun.sent = undefined;
}
export function begin(s: Snapshot): void {
  for (const k of Object.keys(app.forms)) if (/^(own|more-vibes|moods|fold-.*)$/.test(k)) delete app.forms[k];
  sync(s); if (!fun.sending) { fun.problem = undefined; fun.section = theme.stickers.find(x => x.id === fun.sticker)?.in ?? ''; }
}
/** What is about to happen to them, in words. */
export const warning = (n: number): string => (fun.sticker ? `The sticker takes the place of your ${n > 1 ? 'pictures' : 'picture'} when you leave this page.` : `${n > 1 ? 'Those pictures come' : 'That picture comes'} down when you leave this page.`);
/** Pictures that saving the page as it stands would delete for good. A tap by mistake must not do that, so those wait until the page is left. */
export function losing(s: Snapshot): string[] {
  const stay = fun.sticker ? [] : fun.pictures;
  return picturesOf(s.fun[s.me]).filter(id => !stay.includes(id) && !s.pictures.some(p => p.id === id && p.keep));
}
/** Puts them back on the page. */
export function keepThem(s: Snapshot): void { fun.sticker = undefined; fun.pictures = [...new Set([...picturesOf(s.fun[s.me]), ...fun.pictures])].slice(0, settings.fun.picturesMost); }
/** What to send next: everything that is there, with no more than one new picture at a time. Null takes the day down. */
export function toSend(): { fun: FunDraft | null; at: number } {
  const phrase = app.forms.phrase?.trim(), at = fun.sticker ? -1 : fun.pictures.findIndex(isNew), pictures = fun.sticker ? [] : fun.pictures.filter((x, i) => i === at || !isNew(x));
  return { at, fun: fun.sticker || pictures.length || phrase ? { ...(phrase && { phrase }), ...(fun.sticker ? { sticker: fun.sticker } : pictures.length && { pictures }) } : null };
}

/** A part that is used less often. Closed, it says in a few words what has been picked in it. */
function fold(id: string, name: string, now: string, inside: () => Safe): Safe {
  const open = app.forms[`fold-${id}`] === '1';
  return html`<button type="button" class="section fold" data-do="fold" data-v="${id}" aria-expanded="${open ? 'true' : 'false'}"><span>${name}${now && html`<small>${now}</small>`}</span>${icon('ui-down')}</button>${open && html`<div class="fold-open">${inside()}</div>`}`;
}
const MODES: [BatteryMode, string][] = [['auto', 'Automatic'], ['manual', 'Only if I set it'], ['hidden', 'Hidden']];

export function mySheet(s: Snapshot): Sheet {
  sync(s);
  const f: Feeling = s.feelings[s.me] ?? {}, b = s.battery[s.me], mode = s.prefs.battery, fs = settings.feelings, you = s.people[other(s.me)].name;
  const chosen = charging(f), own = chosen.filter(r => !fs.recharge.includes(r)), writing = app.forms.rechargeOpen === '1', moods = app.forms.moods;
  const needs = [...fs.needs.filter(n => f.needs?.includes(n.id as never)).map(n => s.words[n.id as Need] ?? n.label), ...(f.imOkay ? ["I'm okay"] : []), ...chosen];
  return {
    title: 'My day',
    body: html`<p class="sub">All optional. It saves as you tap, and ${you} sees it. It clears at midnight and stays in Looking back.</p>
      <h3>How's today?</h3>
      <div class="faces">${fs.how.map(h => choice('how', h.id, html`${sticker(h.sticker)}<span>${h.label}</span>`, !f.sticker && f.how === h.id, 'face'))}${moreTile('mood-open', f.sticker, moods !== undefined)}</div>
      ${moods !== undefined && moodPictures(f.sticker, moods)}
      ${mode !== 'hidden' && html`<h3>Tiredness battery</h3><div class="big-battery" data-word="${b?.word ?? ''}" role="group" aria-label="How charged are you?">${CHARGE.map((w, i) =>
          html`<button type="button" class="${b && i <= CHARGE.indexOf(b.word) ? 'on' : ''} ${b?.guess ? 'guessed' : ''}" data-do="battery" data-v="${w}" aria-label="${batteryText({ word: w, percent: 0, guess: false })}" aria-pressed="${b && !b.guess && b.word === w ? 'true' : 'false'}"></button>`)}</div>
        <p class="battery-words"><small>Very tired</small><b>${b ? batteryText(b) : ''}</b><small>Charged</small></p>
        <p class="hint">${b?.guess ? `A guess from your last seven days. ${you} sees it too. Tap the battery to correct it, or hide it further down.` : b ? 'Just for today. Tap the same spot to take it back.' : 'Tap the battery if you want to show it.'}</p>`}
      ${pictures(s)}
      <div class="sections folds">
        ${fold('line', 'A line for my mood', f.vibe ?? '', () => vibes(s, true))}
        ${fold('need', 'What I need, and recharging', needs.join(', '), () => html`<h3>What I need</h3>
          <div class="signs">${fs.needs.map(n => sign('need', n.id, s.words[n.id as Need] ?? n.label, !!f.needs?.includes(n.id as never), needSign(n.id)))}${sign('im-okay', '', "I'm okay", !!f.imOkay, needSign('okay'))}</div>
          <h3>Recharging with</h3>
          <div class="signs">${[...fs.recharge, ...own].map(r => sign('recharge', r, r, chosen.includes(r)))}</div>
          <div class="extras"><button type="button" class="extra" data-do="recharge-own" aria-expanded="${writing ? 'true' : 'false'}">${icon('ui-pencil')}My own words</button></div>
          ${writing && html`<div class="inline-form"><input id="own-recharge" name="recharge" maxlength="${fs.rechargeLimit}" placeholder="Long bath, loud music" aria-label="Recharging with, in your own words" value="${app.forms.recharge ?? ''}" enterkeyhint="done"><button class="small-button" data-do="recharge-save">Save</button></div>`}`)}
        ${s.pictures.length > 0 && fold('earlier', 'Earlier pictures', '', () => earlier(s))}
        ${fold('battery', 'How the battery works', MODES.find(([m]) => m === mode)![1], () => html`<div class="segments" role="group" aria-label="Battery shows">${MODES.map(([m, l]) => choice('battery-mode', m, l, mode === m, 'segment'))}</div>`)}
      </div>
      <h3>Tonight</h3>
      ${s.keen.match ? html`<p class="both-keen">${icon('ui-star')}You're both keen tonight!</p>`
        : toggle('keen', s.keen.mine ? '' : '1', 'Keen for something tonight', s.keen.mine, `Stays private. It only shows if ${you} taps it too.`)}
      <button class="link-row" data-do="day" data-v="${s.today}"><span>See today's plans</span>${icon('ui-right')}</button>
      ${(s.feelings[s.me] || s.fun[s.me]) && html`<div class="clears">${s.feelings[s.me] && html`<button class="plain-button" data-do="clear-feeling">Clear how I'm going</button>`}${s.fun[s.me] && html`<button class="plain-button" data-do="fun-clear" ${fun.sending ? 'disabled' : ''}>Take down my ${picturesOf(s.fun[s.me]).length ? 'pictures' : 'sticker'} and words</button>`}</div>`}`,
    foot: html`<button class="main-button" data-do="done">Done</button>`,
  };
}

/** Pictures first, then words, then a sticker instead. */
function pictures(s: Snapshot): Safe {
  const text = app.forms.phrase ?? '', ours = s.pictures.filter(p => p.keep), up = fun.sticker ? [] : fun.pictures, most = settings.fun.picturesMost, lost = fun.dirty ? losing(s).length : 0;
  const [[, first], ...rest] = settings.fun.sections as [[string, string], ...[string, string][]], set = (id: string) => theme.stickers.filter(x => (x.in ?? '') === id);
  const grid = (list: typeof theme.stickers, few = '') => html`<div class="stickers ${few}">${list.map(x => choice('pick-sticker', x.id, html`${sticker(x.id)}<span>${x.label}</span>`, fun.sticker === x.id, 'pick'))}</div>`;
  return html`<h3 id="at-pictures">Pictures</h3>
      ${up.length > 0 && html`<div class="preview ${up.length > 1 ? 'several' : ''}">${up.map((x, i) => html`<span class="shot">${isNew(x) ? html`<img src="${x}" alt="Your picture">` : html`<span class="picture" data-picture="${x}"></span>`}<button type="button" class="round" data-do="drop-picture" data-v="${i}" aria-label="Take ${up.length > 1 ? `picture ${i + 1}` : 'this picture'} out">${icon('ui-close')}</button></span>`)}</div>`}
      ${lost > 0 && !fun.sending && html`<div class="held"><p>${warning(lost)}</p><button class="small-button quiet" data-do="keep-them">Keep my ${lost > 1 ? 'pictures' : 'picture'}</button></div>`}
      ${fun.sending ? html`<p class="hint" role="status">${fun.sending}</p>` : fun.working ? html`<p class="hint" role="status">Getting it ready...</p>`
        : up.length < most ? html`<label class="file-button">${icon('ui-picture')}<span>${up.length ? `Add another (${up.length} of ${most})` : 'Add a picture or GIF'}</span><input type="file" accept="image/*" multiple data-file="fun"></label>${!up.length && html`<p class="hint">One is plenty. Up to three fit.</p>`}` : html`<p class="hint">That's all three. Take one out to swap it.</p>`}
      ${fun.problem && html`<p class="problem" role="alert">${fun.problem}</p>`}
      <label class="field"><span>A word or a few</span><input name="phrase" maxlength="${settings.fun.phraseLimit}" value="${text}" placeholder="In your own words" enterkeyhint="done" autocomplete="off"></label>
      <div class="choices row lines" role="group" aria-label="Ready-made words" data-scroll="lines">${s.lines.map(l => choice('pick-line', l, l, text === l))}<button type="button" class="choice quiet" data-do="ours">${icon('ui-pencil')}Change these</button></div>
      ${ours.length > 0 && html`<h3>Ours</h3><div class="stickers ours">${ours.map(p => html`<button type="button" class="choice pick" data-do="pick-ours" data-v="${p.id}" aria-label="One of our kept pictures, from ${shortDate(p.date)}" aria-pressed="${up.includes(p.id) ? 'true' : 'false'}"><span class="picture" data-picture="${p.id}"></span></button>`)}</div>`}
      <h3>${first}</h3>${grid(set(''), 'few')}
      <h3>More kinds of day</h3>
      <div class="sections">${rest.filter(([id]) => set(id).length).map(([id, name]) => html`<button type="button" class="section" data-do="sticker-section" data-v="${id}" aria-expanded="${fun.section === id ? 'true' : 'false'}">${sticker(set(id)[0]!.id)}<span>${name}</span>${icon('ui-down')}</button>${fun.section === id && html`<div class="section-open">${grid(set(id))}</div>`}`)}</div>`;
}
const earlier = (s: Snapshot): Safe => html`<p class="hint">Every picture stays in Looking back. Make one a sticker and you can both use it again.</p>
  <div class="gallery" data-scroll="gallery">${[...s.pictures.filter(p => !p.keep), ...s.pictures.filter(p => p.keep)].map(p => html`<figure data-who="${p.owner}"><span class="picture" data-picture="${p.id}"></span><figcaption>${p.owner === s.me ? 'You' : s.people[p.owner].name}, ${shortDate(p.date)}</figcaption>${choice('keep', `${p.id}|${p.keep ? '' : '1'}`, p.keep ? 'A sticker' : 'Make a sticker', p.keep)}</figure>`)}</div>`;
