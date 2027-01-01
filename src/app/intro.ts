// A short hello the first time WW is opened: four screens that can be skipped, and seen again from Settings.
import settings from '../settings.json' with { type: 'json' };
import type { Level, Snapshot } from '../core/types.ts';
import { other, toggle } from './bits.ts';
import { html, type Safe } from './html.ts';
import { pairFile } from './backdrop.ts';
import { icon, sticker } from './theme.ts';
import { languages, needsWelcome, onIPhone, type Sheet } from './sheets.ts';

const tip = (picture: string, words: Safe) => html`<li>${icon(picture)}<span>${words}</span></li>`;
/** An ordinary week, only to show the colours. */
const WEEK: [string, Level][] = [['Mon', 'steady'], ['Tue', 'flat'], ['Wed', 'light'], ['Thu', 'free'], ['Fri', 'busy'], ['Sat', 'free'], ['Sun', 'light']];

const screens: ((s: Snapshot) => { title: string; body: Safe })[] = [
  s => ({ title: `Hello, ${s.people[s.me].name}`, body: html`<span class="framed whole"><img class="pair" src="${pairFile(s.prefs, 'day')}" alt=""></span>
    <p>This is a small shared place for the two of you: what's on, how you're both going, and what's coming up.</p>
    <p>Everything in it is optional. It sends no notifications, and nobody is told when you open it.</p>` }),
  s => ({ title: "How you're going", body: html`<div class="faces" aria-hidden="true">${settings.feelings.how.map(h => html`<span class="choice face">${sticker(h.sticker)}<span>${h.label}</span></span>`)}</div>
    <ul class="tips">${tip('ui-pencil', html`On Home, one tap on a face says how today is. Tap the card marked <b>You</b> to say more: a few words, what you need, how tired you are.`)}
      ${tip('ui-moon', html`${s.people[other(s.me)].name} sees it too. It clears at midnight, and stays in Looking back.`)}
      ${tip('ui-star', html`<b>Keen for something tonight</b> stays private unless you both tap it.`)}</ul>` }),
  () => ({ title: "What's on", body: html`<div aria-hidden="true"><div class="days">${WEEK.map(([d]) => html`<span>${d}</span>`)}</div>
      <div class="heat">${WEEK.map(([, l]) => html`<span class="square" data-level="${l}">${icon(`level-${l}`)}<span>${settings.levelWords[l]}</span></span>`)}</div></div>
    <ul class="tips">${tip('ui-plus', html`Tap the <b>plus</b> to add a plan, a picture or how you're going. It shows on both phones.`)}
      ${tip('level-busy', html`The colours show how busy each day looks, worked out from your plans.`)}
      ${tip('ui-list', html`To set them yourself, or say what fills a day, go to <b>Plans</b>, then <b>How busy are your days?</b>`)}</ul>` }),
  s => ({ title: 'Yours to choose', body: html`<ul class="tips">${tip('ui-hidden', html`Any plan of yours can be hidden. Open it and choose <b>Hide this entry</b>.`)}
      ${tip('type-appointment', html`You can show appointments <b>without details</b>. The switch is just below, and in Settings.`)}
      ${onIPhone() && tip('ui-list', html`Plans already in your iPhone's calendar can come in by themselves. It's off until you want it: <b>Plans</b>, then <b>Bring in my iPhone's calendar</b>.`)}
      ${tip('ui-pencil', html`Every line you tap can be in your own words. The look, the characters and what's on Home are yours to pick too, all in <b>Settings</b>.`)}</ul>
    ${toggle('brief', s.prefs.briefAppointments ? '' : '1', 'Show my appointments without details', s.prefs.briefAppointments)}
    ${languages(s)}` }),
];

export function introSheet(s: Snapshot, step = '0'): Sheet {
  const n = Math.min(Math.max(Math.trunc(+step) || 0, 0), screens.length - 1), last = n === screens.length - 1, first = needsWelcome();
  return {
    ...screens[n]!(s),
    foot: html`<p class="dots" role="img" aria-label="Screen ${n + 1} of ${screens.length}">${screens.map((_, i) => html`<i class="${i === n ? 'on' : ''}"></i>`)}</p>
      ${n ? html`<button class="plain-button" data-do="intro-step" data-v="${String(n - 1)}">Back</button>` : html`<button class="plain-button" data-do="welcomed">${first ? 'Skip' : 'Close'}</button>`}
      ${last ? html`<button class="main-button" data-do="welcomed">${first ? "Let's go" : 'Done'}</button>` : html`<button class="main-button" data-do="intro-step" data-v="${String(n + 1)}">Next</button>`}`,
  };
}
