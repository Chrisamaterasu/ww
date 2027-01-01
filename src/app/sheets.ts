// Everything that slides up from the bottom.
import settings from '../settings.json' with { type: 'json' };
import type { BatteryMode, Couple, DayLevel, Entry, Feeling, Level, Need, PersonId, Snapshot } from '../core/types.ts';
import { addDays, dateZh, dayName, dayNumber, dayShort, longDate, mondayOf, range, relativeDate, shortDate } from '../core/dates.ts';
import { batteryText, charging, dayWord, feelingText, labelsFor, picturesOf, timeText } from '../core/words.ts';
import { covers, LEVELS } from '../core/week.ts';
import { battery, CHARGE, choice, entryRow, find, levelChip, levelKey, onDay, other, ownerTag, toggle, typeIcon } from './bits.ts';
import { html, type Safe } from './html.ts';
import { calm, motion, type Motion } from './living/living.ts';
import { away, eveningOf, eveningChip, WEEKS, weekTitle } from './home.ts';
import { plannerRow } from './planner.ts';
import { back, recordRow } from './record.ts';
import { fillChoices, fills, fillsOf, saidRows, vibes } from './say.ts';
import { moodPictures, moreTile, needSign, sign } from './signs.ts';
import { palette, picked, seenTone, type Tone } from './tone.ts';
import { due, hill, onNow, pairFile, sceneFile } from './backdrop.ts';
import { moment, ownNow, TRIPS, scramble } from '../core/scene.ts';
import { icon, inChinese, labels, lookName, mixing, sticker, theme } from './theme.ts';
import { app, pending, recall, save } from './state.ts';
import { demo } from './no-demo.ts';
import { checkedAt, thisVersion, updates } from './updates.ts';
import { unmet } from './loved.ts';

export interface Sheet { title: string; body: Safe; foot?: Safe }
export const languages = (s: Snapshot) => html`<h3>Show me plans in</h3>
      <div class="choices">${([['en', 'English'], ['zh', '中文'], ['asis', 'As written']] as const).map(([v, t]) => choice('reads', v, t, (s.prefs.reads ?? 'asis') === v))}</div>`;
const MOTIONS: [Motion, string][] = [['magical', 'Magical'], ['little', 'A little'], ['off', 'Keep them still']];
/** How much the pictures at the top move on this phone. */
const moves = () => html`<h3>Moving pictures</h3>
      <div class="choices">${MOTIONS.map(([v, t]) => choice('motion', v, t, motion() === v))}</div>
      <p class="hint">${calm.matches ? 'This phone asks for less movement, so they stay still for now. That is a setting of the phone itself, under Accessibility.' : "Tap the picture to see what happens: try the sky, the water, the ground and the two of you. The round arrow clears what you've planted. Only changes this phone."}</p>`;
/** The ways to draw the two of them, and the hair and clothes of the second of them. */
const wardrobe = (s: Snapshot, what: 'hair' | 'wears', word: string) => html`<div class="field across"><span id="${what}">${s.me === 'b' ? 'Your' : `${s.people.b.name}'s`} ${word}</span><div class="choices" role="group" aria-labelledby="${what}">${Object.entries(settings[what]).map(([v, name]) => choice(what, v, name, s.prefs[what] === v))}</div></div>`;
const couple = (s: Snapshot) => html`<h3>The characters</h3>
      <div class="scene-tiles couples">${(Object.entries(settings.couple) as [Couple, string][]).map(([v, name]) => html`<button type="button" class="scene-tile" data-do="couple" data-v="${v}" aria-pressed="${String(s.prefs.couple === v)}"><span class="framed whole"><img class="pair" src="${pairFile({ ...s.prefs, couple: v }, 'day')}" alt=""></span><span><b>${name}</b>${s.prefs.couple === v && html`<small>In use</small>`}</span></button>`)}</div>
      ${wardrobe(s, 'hair', 'hair')}${wardrobe(s, 'wears', 'clothes')}
      <p class="hint">${/iPhone|iPad/.test(navigator.userAgent) ? 'Only changes what you see, here and in the widget.' : 'Only changes what you see.'}</p>`;
/** Themes with pictures of their own come first, each shown by the one it would put at the top just now. One without any is only offered while there are no pictures at all. */
/** Half the strong colour, half the soft one. */
const dab = (strong: string, pale: string): Safe => html`<svg class="dab" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="20" fill="${pale}"/><path fill="${strong}" d="M34.100 5.900A20 20 0 0 0 5.900 34.100Z"/></svg>`;
function tones(): Safe {
  const on = picked(), of = (t: Tone) => { const p = palette(t, matchMedia('(prefers-color-scheme: dark)').matches); return dab(p.accent!, p['accent-soft']!); };
  const one = (k: string, name: string, look: Safe) => html`<button type="button" class="tone" data-do="tone" data-v="${k}" aria-pressed="${k === on ? 'true' : 'false'}">${look}<span>${name}</span></button>`;
  return html`<h4>Colours</h4><div class="tones">${one('picture', 'From the picture', of(seenTone() ?? { hue: 212, strength: 1 }))}${one('theme', "The theme's own", dab(theme.browserColour.dark, theme.browserColour.light))}${Object.entries(settings.tones).map(([k, t]) => one(k, t.name, of(t)))}</div>
      <p class="hint">${on === 'picture' ? 'The picture at the top colours everything, so it changes through the day.' : on === 'theme' ? 'Plain colours that stay the same all day.' : 'Stays this colour whichever picture is up.'}</p>`;
}
function themes(s: Snapshot): Safe {
  const { light, turn } = moment(Date.now()), own = new Map(theme.all.map(t => { const now = ownNow(s.scenes, t.id, light), list = now.length ? now : s.scenes.photos.filter(p => p.set?.look === t.id && !s.scenes.off.includes(p.id)); return [t.id, list[turn % list.length]] as const; }));
  const seen = theme.all.filter(t => !t.simple), painted = seen.some(t => own.get(t.id)) ? seen.filter(t => own.get(t.id) || t.id === theme.id || t.id === TRIPS) : seen, on = onNow(s, due(s)), now = lookName(theme.id); // a swipe can lead to another theme's, which would sit oddly under this one's name
  const tiles = (list: typeof seen) => html`<div class="scene-tiles looks">${list.map(t => { const p = own.get(t.id), { name } = lookName(t.id); return html`<button type="button" class="scene-tile" data-do="theme" data-v="${t.id}" aria-pressed="${String(theme.id === t.id)}">${p ? html`<span class="picture" data-picture="${p.id}" data-keep="1"></span>` : html`<img class="picture" src="${t.picture}${light}.svg" alt="">`}<span><b>${name}</b>${theme.id === t.id && html`<small>In use</small>`}</span></button>`; })}</div>`;
  return html`<section class="themes"><h3>Theme</h3>
      <div class="look-now"><div class="framed">${on.photo ? html`<span class="picture" data-picture="${on.photo.id}" data-keep="1"></span>` : html`<img class="picture" src="${sceneFile(on.id, on.light)}" alt="">`}${on.photo && !on.photo.solo && hill(on.photo.ground)}${!on.photo?.solo && html`<img class="pair" src="${pairFile(s.prefs, on.pose)}" alt="">`}</div><p class="look-name" role="status"><b>${now.name}</b>${now.about && html` ${now.about}`}</p></div>
      ${tones()}
      <h4>Pictures</h4><p class="hint">Tap one to put its pictures at the top. They change with the time of day. Only this phone changes.</p>
      ${tiles(painted)}
      ${theme.id !== TRIPS && own.get(TRIPS) && toggle('mix', mixing() ? '' : '1', 'Mix in our trips and photos', mixing(), `They take turns with ${now.name}.`)}</section>`;
}
export const isMine = (s: Snapshot, e: Entry) => !e.outside && (e.owner === s.me || e.owner === 'both');

/** The day's pictures as big as the screen allows: the one that was tapped, then any others that went up with it. */
export function seeSheet(s: Snapshot, id: string, from = ''): Sheet {
  const who = ([other(s.me), s.me] as const).find(w => picturesOf(s.fun[w]).includes(id)), f = who ? s.fun[who] : back.now?.days.flatMap(d => [d.a?.fun, d.b?.fun]).find(x => picturesOf(x).includes(id));
  const all = picturesOf(f), at = Math.max(0, all.indexOf(id)), several = all.length > 1 ? 's' : '';
  return { title: !who ? `Picture${several}` : who === s.me ? `Your picture${several}` : `${s.people[who].name}'s picture${several}`, body: html`${(all.length ? [...all.slice(at), ...all.slice(0, at)] : [id]).map(x => html`<span class="picture whole" data-picture="${x}"></span>`)}${f?.phrase && html`<p class="phrase seen">${f.phrase}</p>`}`, foot: html`<button class="main-button" data-do="${from === 'record' ? 'record' : 'close'}" data-v="${from === 'record' ? back.now?.month ?? '' : ''}">${from === 'record' ? 'Back to Looking back' : 'Done'}</button>` };
}
/** card: opened from the other person's card, where the note to them is kept. */
export function daySheet(s: Snapshot, date: string, card = false): Sheet {
  const you = other(s.me), list = onDay(s, date), mine = s.days[s.me][date], made = s.why?.[s.me]?.[date] ?? [], said = made.find(w => app.forms.said === `${date}|${w}`), name = date === s.today ? 'today' : dayName(date);
  const f = date === s.today ? s.feelings[you] : null, power = date === s.today ? s.battery[you] : null;
  const row = (who: PersonId, l?: DayLevel) => l && html`<div class="day-person" data-who="${who}"><b>${who === s.me ? 'You' : s.people[who].name}</b>${levelChip(l, true, s.people[who].levels)}${eveningChip(eveningOf(s, who, date), true)}${who === you && power && battery(power)}</div>`, words = saidRows(s, date);
  return {
    title: relativeDate(date, s.today),
    body: html`${card && s.host && html`<button class="link-row" data-do="opening">${icon('ui-pencil')}<span>${s.opening ? `Your note to ${s.people[you].name}` : `Write ${s.people[you].name} a note`}<small>It's the first thing ${s.people[you].name} sees the next time WW is opened</small></span>${icon('ui-right')}</button>`}${(date === s.today || relativeDate(date, s.today) === 'Tomorrow') && html`<p class="sub">${longDate(date)}</p>`}
      ${f && (f.vibe || feelingText(f)) && html`<p class="said"><span>${s.people[you].name}</span>${f.vibe || feelingText(f, s.words)}${f.vibe && feelingText(f) && html`<small>${feelingText(f, s.words)}</small>`}</p>`}
      ${charging(f).length > 0 && html`<p class="chip recharge">${icon('type-recharge')}<span>${charging(f).join(', ')}</span></p>`}
      <div class="day-people">${row(you, s.days[you][date])}${row(s.me, mine)}</div>
      ${list.length || words.length ? html`<ul class="entries">${words}${list.map(e => entryRow(s, e, date))}</ul>` : html`<p class="nothing">${mine ? html`${icon('level-free')}Nothing on.` : 'This day is not saved on this phone. It will show once you are back online.'}</p>`}
      ${s.open.includes(date) && html`<p class="open-line">${icon('ui-moon')}Evening: open</p>`}
      ${mine && html`<h3>How busy your day looks</h3><div class="choices">${choice('level', `${date}|`, 'Work it out for me', !mine.set)}${LEVELS.map(l => choice('level', `${date}|${l}`, s.people[s.me].levels?.[l] ?? settings.levelWords[l], !!mine.set && mine.level === l))}</div>
        <h3>What fills your day</h3><p class="hint">Tap them in order, up to ${settings.say.whyMost}. They save as you tap.</p>${fillChoices(s, 'day-why', made, date)}
        ${made.length > 0 && html`<p class="step kept ${pending() ? '' : 'good'}" role="status">${pending() ? 'Saving...' : html`${icon('ui-check')}<span>Saved for ${name}. ${s.people[you].name} can see it too.</span>`}</p>`}
        ${said && html`<button class="link-row" data-do="said-plan" data-v="${date}|${said}">${icon('ui-plus')}<span>Give "${said}" a time<small>Only if you want one. It goes into Plans as well.</small></span>${icon('ui-right')}</button>`}
        <button class="small-button quiet" data-do="busy-days">Do several days at once</button>`}`,
    // The big button finishes what is on the page. Only when nothing has been said about the day does it start a plan.
    foot: app.forms.own === `why ${date}` ? html`<button class="main-button" data-do="own-save" data-v="why ${date}">${icon('ui-plus')}Add to ${name}</button>`
      : made.length ? html`<button class="plain-button" data-do="add" data-v="${date}">${icon('ui-plus')}Add a plan</button><button class="main-button" data-do="done">Done</button>`
      : html`<button class="main-button" data-do="add" data-v="${date}">${icon('ui-plus')}Add a plan for ${name}</button>`,
  };
}

/** Several days in one go: what to paint with, and what has been painted so far. "" is "work it out for me", null leaves how busy it is alone. */
interface Paint { level: Level | '' | null; why: string[] }
export const busy: Paint & { days: Record<string, Paint> } = { level: 'busy', why: [], days: {} };
export function busySheet(s: Snapshot): Sheet {
  const first = mondayOf(s.today), n = Object.keys(busy.days).length;
  return {
    title: 'How busy are your days?',
    body: html`<p class="sub">Pick how a day looks and what fills it, then tap every day it fits. Change your picks for the next ones before you save.</p>
      <div class="choices">${LEVELS.map(l => choice('busy-level', l, html`${icon(`level-${l}`)}${s.people[s.me].levels?.[l] ?? settings.levelWords[l]}`, busy.level === l, 'with-icon'))}${choice('busy-level', '', 'Work it out for me', busy.level === '')}</div>
      <h3>What fills it</h3>
      ${fillChoices(s, 'busy-why', busy.why)}
      ${busy.why.length > 1 && html`<p class="made">${fills(busy.why)}</p>`}
      ${Array.from({ length: WEEKS }, (_, i) => {
        const monday = addDays(first, i * 7), dates = range(monday, 7);
        return html`<div class="paint-week"><h3>${weekTitle(i, monday)}</h3>
          <div class="days" aria-hidden="true">${dates.map(d => html`<span class="${d === s.today ? 'today' : ''}">${dayShort(d)}<b>${dayNumber(d)}</b></span>`)}</div>
          <div class="heat">${dates.map(d => {
            const now = s.days[s.me][d], own = s.people[s.me].levels, paint = busy.days[d], to = paint?.level, auto = to === '', key = auto ? 'unknown' : to || levelKey(now), word = auto ? 'Auto' : to ? own?.[to] ?? settings.levelWords[to] : now ? dayWord(now, own) : '?', made = paint?.why.length ? paint.why : s.why?.[s.me]?.[d];
            return html`<button type="button" data-do="busy-day" data-v="${d}" data-level="${key}" aria-pressed="${d in busy.days ? 'true' : 'false'}" aria-label="${longDate(d)}: ${auto ? 'worked out for you' : word}${made && `, ${made.join(', then ')}`}" ${made ? 'data-made=""' : ''}>${icon(auto || !(to || now) ? 'ui-refresh' : `level-${key}`)}<span>${word}</span></button>`;
          })}</div></div>`;
      })}
      <p class="hint">Only changes your own days, on both phones. A dot means a day says what fills it. Tap a day again to leave it as it was.</p>`,
    foot: html`<button class="main-button" data-do="busy-save" ${n ? '' : 'disabled'}>${n ? `Save ${n} ${n === 1 ? 'day' : 'days'}` : 'Tap the days it fits'}</button>`,
  };
}

export function entrySheet(s: Snapshot, id: string, date: string): Sheet {
  const e = find(s, id);
  if (!e) return { title: 'Plan', body: html`<p class="nothing">That plan isn't there any more.</p>` };
  const { title, under } = labelsFor(e, labels(), date), when = timeText(e, date, inChinese()), more = e.repeats ? '|ask' : '';
  const one = covers(e, date) ? date : e.startDate, zh = inChinese(), span = e.endDate > e.startDate && e.allDay ? zh ? `${dateZh(e.startDate)}到${dateZh(e.endDate)}` : `${shortDate(e.startDate)} to ${shortDate(e.endDate)}` : zh ? dateZh(one) : longDate(one);
  return {
    title,
    body: html`<div class="entry-head">${typeIcon(e, date)}<div>${under && html`<p class="under">${under}</p>`}<p>${span}${when && html`<br>${when}`}</p>
        <p class="marks-line">${ownerTag(s, e.owner)}${e.repeats && html`<span class="chip">${icon('ui-repeat')}Repeats</span>`}${e.forward && html`<span class="chip glow">${icon('ui-star')}Looking forward to this</span>`}</p></div></div>
      ${e.note && html`<p class="note">${e.translated?.note ?? e.note}</p>`}
      ${e.translated && html`<p class="hint">Translated. As written: ${e.translated.title && html`<br>${e.title}`}${e.translated.note && html`<br>${e.note}`}</p>
        ${(app.forms.fixing === id
          ? html`${e.translated.title && html`<label class="field"><span>Better words for "${e.title}"</span><input name="fixed" maxlength="${settings.add.titleLimit}" value="${app.forms.fixed ?? e.translated.title}"></label>`}
            ${e.translated.note && html`<label class="field"><span>${e.translated.title ? 'And for the note' : 'Better words for the note'}</span><textarea name="fixed-note" rows="3" maxlength="${settings.add.noteLimit}">${app.forms['fixed-note'] ?? e.translated.note}</textarea></label>`}<button class="small-button" data-do="fix-save" data-v="${id}">Remember this</button>`
          : html`<button class="small-button quiet" data-do="fix-words" data-v="${id}">Fix the translation</button>`)}`}
      ${e.untagged && html`<h3>Whose is this?</h3><div class="choices">${choice('owner', `${id}|${s.me}`, 'Mine', false)}${choice('owner', `${id}|${other(s.me)}`, s.people[other(s.me)].name, false)}${choice('owner', `${id}|both`, 'Both', false)}</div>`}
      ${e.owner === s.me && toggle('hide', `${id}|${e.hidden ? '' : '1'}`, e.repeats ? 'Hide this entry, every week' : 'Hide this entry', !!e.hidden, s.host ? `Only you will see it. It won't count towards how busy you look.` : `Only you will see it in WW, and it won't count towards how busy you look. In the shared Google calendar it just says "Something on".`)}
      ${e.outside && html`<p class="hint">From ${e.owner === s.me ? 'your' : `${s.people[other(s.me)].name}'s`} own calendar, so it can only be changed there.${e.owner === s.me && !e.title && ' Its title stays on your iPhone.'}</p>`}
      ${!e.outside && !isMine(s, e) && html`<p class="hint">Only ${s.people[other(s.me)].name} can change this one.</p>`}`,
    ...(isMine(s, e) && { foot: html`<button class="plain-button" data-do="delete" data-v="${id}${more}">${icon('ui-trash')}Delete</button><button class="main-button" data-do="edit" data-v="${id}">${icon('ui-pencil')}Change</button>` }),
  };
}

export function deleteSheet(id: string): Sheet {
  return { title: 'This one repeats', body: html`<p class="sub">Which would you like to delete?</p>`,
    foot: html`<button class="plain-button" data-do="delete" data-v="${id}|all">All of them</button><button class="plain-button" data-do="delete" data-v="${id}|later">This and later ones</button><button class="main-button" data-do="delete" data-v="${id}|one">Just this one</button>` };
}

export function meSheet(s: Snapshot): Sheet {
  const f: Feeling = s.feelings[s.me] ?? {}, b = s.battery[s.me], mode = s.prefs.battery, fs = settings.feelings;
  const chosen = charging(f), own = chosen.filter(r => !fs.recharge.includes(r));
  const writing = app.forms.rechargeOpen === '1', moods = app.forms.moods;
  return {
    title: 'How are you going?',
    body: html`<p class="sub">All optional. ${s.people[other(s.me)].name} sees what you choose here. It clears at midnight and stays in Looking back.</p>
      <h3>How's today?</h3>
      <div class="faces">${fs.how.map(h => choice('how', h.id, html`${sticker(h.sticker)}<span>${h.label}</span>`, !f.sticker && f.how === h.id, 'face'))}${moreTile('mood-open', f.sticker, moods !== undefined)}</div>
      ${moods !== undefined && moodPictures(f.sticker, moods)}
      ${vibes(s)}
      <h3>What I need</h3>
      <div class="signs">${fs.needs.map(n => sign('need', n.id, s.words[n.id as Need] ?? n.label, !!f.needs?.includes(n.id as never), needSign(n.id)))}${sign('im-okay', '', "I'm okay", !!f.imOkay, needSign('okay'))}</div>
      <h3>Recharging with</h3>
      <div class="signs">${[...fs.recharge, ...own].map(r => sign('recharge', r, r, chosen.includes(r)))}</div>
      <div class="extras"><button type="button" class="extra" data-do="recharge-own" aria-expanded="${writing ? 'true' : 'false'}">${icon('ui-pencil')}My own words</button></div>
      ${writing && html`<div class="inline-form"><input id="own-recharge" name="recharge" maxlength="${fs.rechargeLimit}" placeholder="Long bath, loud music" aria-label="Recharging with, in your own words" value="${app.forms.recharge ?? ''}" enterkeyhint="done"><button class="small-button" data-do="recharge-save">Save</button></div>`}
      <h3>Tiredness battery</h3>
      ${mode !== 'hidden' && html`<div class="big-battery" data-word="${b?.word ?? ''}" role="group" aria-label="How charged are you?">${CHARGE.map((w, i) =>
          html`<button type="button" class="${b && i <= CHARGE.indexOf(b.word) ? 'on' : ''} ${b?.guess ? 'guessed' : ''}" data-do="battery" data-v="${w}" aria-label="${batteryText({ word: w, percent: 0, guess: false })}" aria-pressed="${b && !b.guess && b.word === w ? 'true' : 'false'}"></button>`)}</div>
        <p class="battery-words"><small>Very tired</small><b>${b ? batteryText(b) : ''}</b><small>Charged</small></p>
        <p class="hint">${b?.guess ? `A guess from your last seven days. ${s.people[other(s.me)].name} sees it too. Tap the battery to correct it, or choose Hidden.` : b ? 'Just for today. Tap the same spot to take it back.' : 'Tap the battery if you want to show it.'}</p>`}
      <div class="segments" role="group" aria-label="Battery shows">${([['auto', 'Automatic'], ['manual', 'Only if I set it'], ['hidden', 'Hidden']] as [BatteryMode, string][]).map(([m, l]) => choice('battery-mode', m, l, mode === m, 'segment'))}</div>
      <h3>Tonight</h3>
      ${s.keen.match ? html`<p class="both-keen">${icon('ui-star')}You're both keen tonight!</p>`
        : toggle('keen', s.keen.mine ? '' : '1', 'Keen for something tonight', s.keen.mine, `Stays private. It only shows if ${s.people[other(s.me)].name} taps it too.`)}
      <h3>Your day</h3>
      <button class="link-row" data-do="day" data-v="${s.today}"><span>See today's plans</span>${icon('ui-right')}</button>`,
    foot: html`${s.feelings[s.me] && html`<button class="plain-button" data-do="clear-feeling">Clear</button>`}<button class="main-button" data-do="done">Done</button>`,
  };
}

/** pictures: in order, each a new one or the id of one that is up or kept. A sticker goes up in their place, so picking one only sets them aside. section: which further set of stickers is open. sending: how far along they are. */
export const funDraft: { sticker?: string; pictures: string[]; problem?: string; working?: boolean; section?: string; sending?: string } = { pictures: [] };
export const sectionOf = (id?: string) => theme.stickers.find(x => x.id === id)?.in ?? '';
export function funSheet(s: Snapshot): Sheet {
  const limit = settings.fun.phraseLimit, text = app.forms.phrase ?? '', ours = s.pictures.filter(p => p.keep), recent = s.pictures.filter(p => !p.keep);
  const [[, first], ...rest] = settings.fun.sections as [[string, string], ...[string, string][]], set = (id: string) => theme.stickers.filter(x => (x.in ?? '') === id);
  const grid = (list: typeof theme.stickers, few = '') => html`<div class="stickers ${few}">${list.map(x => choice('pick-sticker', x.id, html`${sticker(x.id)}<span>${x.label}</span>`, funDraft.sticker === x.id, 'pick'))}</div>`;
  const up = funDraft.sticker ? [] : funDraft.pictures, most = settings.fun.picturesMost;
  return {
    title: 'How was your day?',
    body: html`<h3>Pictures</h3>
      ${up.length > 0 && html`<div class="preview ${up.length > 1 ? 'several' : ''}">${up.map((x, i) => html`<span class="shot">${x.startsWith('data:') ? html`<img src="${x}" alt="Your picture">` : html`<span class="picture" data-picture="${x}"></span>`}<button type="button" class="round" data-do="drop-picture" data-v="${i}" aria-label="Take ${up.length > 1 ? `picture ${i + 1}` : 'this picture'} out">${icon('ui-close')}</button></span>`)}</div>`}
      ${up.length < most ? html`<label class="file-button">${icon('ui-picture')}<span>${up.length ? `Add another (${up.length} of ${most})` : 'Add a picture or GIF'}</span><input type="file" accept="image/*" multiple data-file="fun"></label>${!up.length && html`<p class="hint">One is plenty. Up to three fit.</p>`}` : html`<p class="hint">That's all three. Take one out to swap it.</p>`}
      ${funDraft.working && html`<p class="hint">Getting it ready...</p>`}
      ${funDraft.problem && html`<p class="problem" role="alert">${funDraft.problem}</p>`}
      <label class="field"><span>A word or a few</span><input name="phrase" maxlength="${limit}" value="${text}" placeholder="In your own words" enterkeyhint="done" autocomplete="off"></label>
      ${ours.length > 0 && html`<h3>Ours</h3><div class="stickers ours">${ours.map(p => html`<button type="button" class="choice pick" data-do="pick-ours" data-v="${p.id}" aria-label="One of our kept pictures, from ${shortDate(p.date)}" aria-pressed="${up.includes(p.id) ? 'true' : 'false'}"><span class="picture" data-picture="${p.id}"></span></button>`)}</div>`}
      <h3>${first}</h3>${grid(set(''), 'few')}
      <h3>More kinds of day</h3>
      <div class="sections">${rest.filter(([id]) => set(id).length).map(([id, name]) => html`<button type="button" class="section" data-do="sticker-section" data-v="${id}" aria-expanded="${funDraft.section === id ? 'true' : 'false'}">${sticker(set(id)[0]!.id)}<span>${name}</span>${icon('ui-down')}</button>${funDraft.section === id && html`<div class="section-open">${grid(set(id))}</div>`}`)}</div>
      <h3>Ready-made words</h3>
      <div class="choices lines">${s.lines.map(l => choice('pick-line', l, l, text === l))}<button type="button" class="choice quiet" data-do="ours">${icon('ui-pencil')}Change these</button></div>
      ${s.pictures.length > 0 && html`<h3>Earlier pictures</h3><p class="hint">Every picture stays in Looking back. Make one a sticker and you can both use it again.</p>
        <div class="gallery" data-scroll="gallery">${[...recent, ...ours].map(p => html`<figure data-who="${p.owner}"><span class="picture" data-picture="${p.id}"></span><figcaption>${p.owner === s.me ? 'You' : s.people[p.owner].name}, ${shortDate(p.date)}</figcaption>${choice('keep', `${p.id}|${p.keep ? '' : '1'}`, p.keep ? 'A sticker' : 'Make a sticker', p.keep)}</figure>`)}</div>`}`,
    foot: html`${s.fun[s.me] && html`<button class="plain-button" data-do="fun-clear" ${funDraft.sending ? 'disabled' : ''}>Take it down</button>`}<button class="main-button" data-do="fun-save" ${funDraft.sending || funDraft.working ? 'disabled' : ''}>${funDraft.sending || 'Put it up'}</button>`,
  };
}

/** The bits that make it theirs: own one-tap lines, and own names for what someone needs. */
export const onIPhone = () => /iPhone|iPad/.test(navigator.userAgent);
/** The way in to sharing the iPhone's own calendar, on that phone only and only until it is on. */
export const calendarRow = (s: Snapshot): Safe | false => onIPhone() && !s.sharing && html`<a class="link-row" href="widget/">${icon('ui-list')}<span>Bring in my iPhone's calendar<small>And put a widget on your home screen</small></span>${icon('ui-right')}</a>`;
function ownCalendar(s: Snapshot): Safe | false {
  const from = (who: PersonId) => [...s.entries, ...s.later].filter(e => e.outside && e.owner === who).length, n = from(s.me), you = s.people[other(s.me)].name;
  if (s.sharing) return html`<h3>Your iPhone's calendar</h3><p>${n ? `On. ${n} ${n === 1 ? 'plan' : 'plans'} from it ${n === 1 ? 'is' : 'are'} in WW.` : 'On. Nothing in it for the next few weeks.'}</p><button class="link-row" data-do="calendar-stop">${icon('ui-close')}<span>Stop sharing it<small>Takes its plans out of WW</small></span></button>${onIPhone() && html`<a class="link-row" href="widget/">${icon('ui-home')}<span>The iPhone widget</span>${icon('ui-right')}</a>`}`;
  if (onIPhone()) return html`<h3>Your iPhone's calendar</h3>${calendarRow(s)}<p class="hint">It's off unless you want it, and you see what would be shared first.</p>`;
  return s.host && !from(other(s.me)) && html`<h3>${you}'s calendar</h3><p class="hint">Plans from ${you}'s iPhone can show here by themselves. It's switched on from ${you}'s phone: open WW there, then Settings, then "Bring in my iPhone's calendar".</p>`;
}

/** At the top once there is one, otherwise with the rest about this phone. */
const latest = (top: boolean): Safe | false => {
  if (updates.ready !== top) return false;
  const at = checkedAt(), from = thisVersion() && `This one is from ${thisVersion()}.`;
  const [name, says] = top ? ['Update WW now', 'A new version is ready. It takes a second.'] : at ? ['You have the latest version', `Checked at ${at}. ${from}`] : ['Get the latest version', from || 'Checks for a newer WW and opens it.'];
  return html`<button class="link-row" data-do="update">${icon(at && !top ? 'ui-check' : 'ui-refresh')}<span>${name}<small>${says}</small></span>${icon('ui-right')}</button>`;
};
/** How many there are, and whether any are waiting to be seen: new ones come by themselves, without a new version of WW. */
const howMany = (s: Snapshot): string => { const off = new Set(s.scenes.off), n = s.scenes.photos.filter(p => !off.has(p.id)).length, fresh = unmet(s).length; return n ? `${n} ${n === 1 ? 'picture' : 'pictures'}${fresh ? `, ${fresh} new to this phone` : ''}` : 'And give your favourites a heart'; };
export function settingsSheet(s: Snapshot): Sheet {
  return {
    title: 'Settings',
    body: html`
      ${latest(true)}
      ${plannerRow(s)}
      ${recordRow}
      ${themes(s)}
      <button class="link-row" data-do="gallery">${icon('ui-heart')}<span>Pick a picture<small>${howMany(s)}</small></span>${icon('ui-right')}</button>
      <button class="link-row" data-do="scenes">${icon('ui-picture')}<span>Pictures at the top<small>Add photos, or switch some off for both of you</small></span>${icon('ui-right')}</button>
      ${moves()}
      ${couple(s)}
      <h3>On your home page</h3>
      ${Object.entries(settings.home).map(([k, name]) => toggle('home-show', k, name, !away().includes(k)))}
      <p class="hint">Only changes this phone.</p>
      <h3>The two of you</h3>
      <button class="link-row" data-do="ours">${icon('ui-pencil')}<span>Your own lines and words</span>${icon('ui-right')}</button>
      ${s.host ? html`<button class="link-row" data-do="opening">${icon('ui-pencil')}<span>${s.opening ? 'Your note for' : 'Write a note for'} ${s.people[other(s.me)].name} to find</span>${icon('ui-right')}</button>`
        : s.opening && html`<button class="link-row" data-do="letter">${icon('ui-star')}<span>The note from ${s.people[other(s.me)].name}</span>${icon('ui-right')}</button>`}
      ${languages(s)}
      <p class="hint">Plans in the other language are translated for you. Open one to see the original or fix the wording. What you type yourself stays as it is.</p>
      <h3>What stays private</h3>
      ${toggle('brief', s.prefs.briefAppointments ? '' : '1', 'Show my appointments without details', s.prefs.briefAppointments, `${s.people[other(s.me)].name} sees "Appointment" and the time, nothing else.${s.sharing ? ' Plans from your iPhone that might be appointments count too.' : ''}`)}
      <p class="hint">To keep a single plan to yourself, open it and choose "Hide this entry".</p>
      ${ownCalendar(s)}
      ${demo.settings()}
      <h3>This phone</h3>
      ${latest(false)}
      <button class="link-row" data-do="intro">${icon('ui-star')}<span>See the intro again</span>${icon('ui-right')}</button>
      <button class="link-row" data-do="unpair">${icon('ui-close')}<span>Unpair this phone</span></button>`,
  };
}

/** As it looks to the person it's for. The words are shown as they were typed, never translated. */
const letter = (o: { note?: string; picture?: string; upload?: string }) => html`<article class="letter">${o.upload ? html`<div class="picture"><img src="${o.upload}" alt="Your photo"></div>`
  : o.picture && html`<div class="picture" data-picture="${o.picture}" data-keep="1"></div>`}${o.note && html`<p>${o.note}</p>`}</article>`;
export function letterSheet(s: Snapshot): Sheet | null {
  return s.opening && !s.host ? { title: `From ${s.people[other(s.me)].name}`, body: letter(s.opening),
    foot: html`<button class="main-button" data-do="letter-read">${needsWelcome() ? 'Come on in' : 'Close'}</button>` } : null;
}
/** Shown until the button under it is tapped. That is remembered on this phone only, so nobody is told it was read. */
export const noteKey = (s: Snapshot): string => String(scramble(`${s.opening?.note ?? ''}|${s.opening?.picture ?? ''}`));
/** A new note is shown even to someone who has read an earlier one. Before 2 January 2027 only "read one" was remembered: that counts for the note that is there now. */
export function needsLetter(s: Snapshot): boolean {
  if (!s.opening || s.host) return false;
  const read = recall<string | boolean>('noted'); if (read === true) { save('noted', noteKey(s)); return false; }
  return read !== noteKey(s);
}

export const openingDraft: { upload?: string; keep?: boolean; problem?: string; working?: boolean; look?: boolean } = {};
export function openingSheet(s: Snapshot): Sheet | null {
  if (!s.host) return null;
  const you = s.people[other(s.me)].name, d = openingDraft, note = app.forms.opening ?? '', picture = d.keep ? s.opening?.picture : undefined, any = !!(note.trim() || d.upload || picture);
  const save = html`<button class="main-button" data-do="opening-save"${any ? '' : html` disabled`}>Save</button>`;
  if (d.look && any) return { title: `What ${you} will see`, body: letter({ note, picture, ...(d.upload && { upload: d.upload }) }), foot: html`<button class="plain-button" data-do="opening-look">Back to writing</button>${save}` };
  return {
    title: `A note for ${you}`,
    body: html`<p class="hint">It's the first thing ${you} sees the next time WW is opened on ${you}'s phone. It waits there until "Come on in" is tapped. After that it's in Settings, to read again. Nothing is sent to ${you} when you save it.</p>
      <label class="field"><span>Your words</span><textarea name="opening" rows="7" maxlength="${settings.opening.limit}" placeholder="In your own words">${note}</textarea></label>
      <label class="file-button">${icon('ui-picture')}<span>${d.upload || picture ? 'Choose a different photo' : 'Add a photo'}</span><input type="file" accept="image/*" data-file="opening"></label>
      ${d.working && html`<p class="hint">Getting it ready...</p>`}
      ${d.problem && html`<p class="problem" role="alert">${d.problem}</p>`}
      ${(d.upload || picture) && html`<div class="preview">${d.upload ? html`<img src="${d.upload}" alt="Your photo">` : html`<div class="picture" data-picture="${picture!}" data-keep="1"></div>`}</div><button class="small-button quiet" data-do="opening-bare">Take the photo out</button>`}
      ${s.opening && html`<button class="link-row" data-do="opening-clear">${icon('ui-close')}<span>Delete the whole note</span></button>`}`,
    foot: html`<button class="plain-button" data-do="opening-look"${any ? '' : html` disabled`}>See how it looks</button>${save}`,
  };
}

export const needsWelcome = () => recall<boolean>('welcomed') !== true;
