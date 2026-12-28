// A small picture for each thing someone can pick: what they need, what recharges them, a mood, what fills a day.
// Their own words get one too when a word in them is known, and a notepad when none is.
import settings from '../settings.json' with { type: 'json' };
import type { Safe } from './html.ts';
import { html } from './html.ts';
import { sticker, theme } from './theme.ts';

const NEEDS: Record<string, string> = { space: 'planet', quiet: 'headphones', company: 'good-company', chat: 'chat', hug: 'hug', sleep: 'sleepy', food: 'well-fed', air: 'breeze' };
const EXACT: Record<string, string> = {
  'On a roll': 'rocket', 'Main character energy': 'little-win', 'Sunny side up': 'egg', 'Little happy dance': 'giggle', 'Ready for an adventure': 'road-trip', 'Quietly proud': 'trophy', 'Glowing a bit': 'campfire', 'Zoomies': 'whirlwind',
  'Floating along nicely': 'sailing', 'Powered by snacks': 'treat', 'Cosy mode': 'cosy', 'Got the good playlist on': 'headphones', 'Calm seas': 'sailing', 'Warm and fuzzy': 'hot-chocolate', 'Pottering about': 'garden', 'Winning in small ways': 'little-win',
  'Buffering': 'laptop', 'Running on autopilot': 'robot', 'One nap away from great': 'sleepy', 'Bit of everything': 'juggling', 'Head in the clouds': 'cloudy', 'Plodding along': 'slow', 'Half awake, fully trying': 'late', 'Needs a snack': 'well-fed',
  'Low power mode': 'flat-battery', 'Running on fumes': 'burnt', 'Handle with care': 'prickly', 'Brain full, try tomorrow': 'foggy', 'Under a blanket': 'bedtime', 'Cloudy, chance of hugs': 'drizzle', 'Need a soft landing': 'couch', 'Wrung out': 'melted',
  'Early start': 'late', 'Work at home': 'laptop', 'Late finish': 'sleepy',
  'One thing at a time': 'slow', 'Full steam ahead': 'rocket', 'Big week, big snacks': 'treat', 'Nearly there': 'climb', 'Counting down to the weekend': 'sunny',
};
/** The first that fits wins, so the more particular ones come first. */
const KNOWN: [RegExp, string][] = ([
  ['hot chocolate|cocoa|coffee|tea|cuppa', 'hot-chocolate'], ['puzzles?|jigsaw|lego', 'puzzled'], ['gam(e|es|ing)|controller|quest', 'level-up'], ['movies?|films?|show|series|tv|popcorn', 'movie'], ['garden(ing)?|plants?|flowers?', 'garden'],
  ['bikes?|cycling|ride', 'bike'], ['gym|weights?|workout|pilates|yoga|exercise', 'gym'], ['clean(ing)?|tidy(ing)?|laundry|washing', 'bubbles'], ['bath|spa|swim(ming)?|pool', 'bath'], ['bed|early night|lie in|sleep in', 'bedtime'], ['sleep(y|ing)?|nap|tired|moon', 'sleepy'],
  ['done|lists?|jobs|sorted', 'all-done'], ['errands?|shop(s|ping)?|groceries|market', 'basket'], ['house|home|diy', 'house'], ['paper(s|work)?|reports?|forms?|admin|study', 'paperwork'], ['meetings?|chats?|calls?|talk(ing)?', 'chat'], ['driv(e|es|ing)|car|road|taxi|drop(ping)?|pick ?ups?|trip', 'road-trip'],
  ['music|songs?|playlist|loud|quiet', 'headphones'], ['walk(s|ing)?|run(ning)?|steps|feet|ward|clinic', 'on-my-feet'], ['beach|park|outside|air|sea', 'breeze'], ['hikes?|hiking|mountains?|climb(ing)?|uphill', 'climb'], ['photos?|camera', 'snap'], ['cake|treats?|snacks?|dessert|chocolate', 'treat'], ['food|dinner|lunch|dumplings?|noodles?|cook(ing)?|eat(ing)?', 'well-fed'],
  ['friends?|family|company|date|together', 'good-company'], ['hugs?|love|cuddles?', 'hug'], ['read(ing)?|books?', 'paperwork'], ['computer|laptop|screen|work', 'laptop'], ['juggling|busy|bee', 'juggling'], ['couch|sofa|nothing|lazy', 'couch'], ['cosy|blanket|rain', 'cosy'], ['sailing|calm|smooth', 'sailing'], ['sun(ny|shine)?|weekend|holiday', 'sunny'],
] as const).map(([words, id]) => [new RegExp(`\\b(?:${words})\\b`, 'i'), id]);

export const signFor = (words: string): string => EXACT[words] ?? KNOWN.find(([r]) => r.test(words))?.[1] ?? 'jotting';
export const needSign = (id: string): string => NEEDS[id] ?? 'daisy';
/** A choice with its picture in the corner. */
export const sign = (action: string, value: string, label: string, on: boolean, id = signFor(label)): Safe => html`<button type="button" class="choice sign" data-do="${action}" data-v="${value}" aria-pressed="${on ? 'true' : 'false'}">${sticker(id)}<span>${label}</span></button>`;

// ---- any picture for how today is

const SETS = settings.feelings.pictures as Record<string, Record<string, string>>, NAMES = new Map(settings.fun.sections as [string, string][]);
/** Which set a picture is in: good, busy, hard, quiet, or what was done. */
export const setOf = (id?: string): string | undefined => (id ? Object.keys(SETS).find(k => id in SETS[k]!) : undefined);
/** Every picture, a set at a time. */
export function moodPictures(chosen: string | undefined, open: string): Safe {
  const set = open in SETS ? open : setOf(chosen) ?? 'good', name = (id: string) => theme.stickers.find(x => x.id === id)?.label ?? '';
  return html`<div class="mood-box"><div class="mood-sets" role="group" aria-label="Which pictures">${Object.keys(SETS).map(k => html`<button type="button" class="mood-set" data-do="mood-set" data-v="${k}" aria-pressed="${k === set ? 'true' : 'false'}">${sticker(Object.keys(SETS[k]!)[k === 'busy' ? 2 : 1]!)}<span>${NAMES.get(k)}</span></button>`)}</div>
    <div class="stickers">${Object.keys(SETS[set]!).map(id => html`<button type="button" class="choice pick" data-do="mood-picture" data-v="${id}" aria-pressed="${id === chosen ? 'true' : 'false'}">${sticker(id)}<span>${name(id)}</span></button>`)}</div></div>`;
}
/** The last tile beside the four: a peek at the rest, or the one that has been picked. */
export const moreTile = (action: string, chosen?: string, open?: boolean): Safe => html`<button type="button" class="choice face more ${chosen ? '' : 'peeking'}" data-do="${action}" aria-pressed="${chosen ? 'true' : 'false'}" ${open === undefined ? '' : html`aria-expanded="${open ? 'true' : 'false'}"`}>${chosen ? sticker(chosen) : html`<span class="four">${['rocket', 'quicksand', 'cosy', 'treat'].map(id => sticker(id))}</span>`}<span>${chosen ? theme.stickers.find(x => x.id === chosen)?.label : 'More'}</span></button>`;
