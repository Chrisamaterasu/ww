// Everything that slides up from the bottom.
import settings from '../settings.json' with { type: 'json' };
import type { Change, BatteryMode, Couple, DayLevel, Entry, Feeling, Level, Need, PersonId, Snapshot, Suggestion } from '../core/types.ts';
import { addDays, dateZh, dayName, dayNumber, dayShort, longDate, mondayOf, range, relativeDate, shortDate } from '../core/dates.ts';
import { batteryText, charging, dayWord, feelingText, labelsFor, timeText } from '../core/words.ts';
import { covers } from '../core/week.ts';
import { battery, CHARGE, choice, entryRow, find, levelChip, levelKey, onDay, other, ownerTag, toggle, typeIcon } from './bits.ts';
import { html, type Safe } from './html.ts';
import { WEEKS, weekTitle } from './home.ts';
import { pairFile } from './backdrop.ts';
import { icon, inChinese, labels, sticker, theme } from './theme.ts';
import { app, recall } from './state.ts';
import { demo } from './no-demo.ts';

export interface Sheet { title: string; body: Safe; foot?: Safe }
export const languages = (s: Snapshot) => html`<h3>Show me plans in</h3>
      <div class="choices">${([['en', 'English'], ['zh', '中文'], ['asis', 'As written']] as const).map(([v, t]) => choice('reads', v, t, (s.prefs.reads ?? 'asis') === v))}</div>`;
/** Three ways to draw the two of them, and the hair and clothes of the second of them. */
const wardrobe = (s: Snapshot, what: 'hair' | 'wears', word: string) => html`<div class="field across"><span id="${what}">${s.me === 'b' ? 'Your' : `${s.people.b.name}'s`} ${word}</span><div class="choices" role="group" aria-labelledby="${what}">${Object.entries(settings[what]).map(([v, name]) => choice(what, v, name, s.prefs[what] === v))}</div></div>`;
const couple = (s: Snapshot) => html`<h3>The characters</h3>
      <div class="scene-tiles couples">${(Object.entries(settings.couple) as [Couple, string][]).map(([v, name]) => html`<button type="button" class="scene-tile" data-do="couple" data-v="${v}" aria-pressed="${String(s.prefs.couple === v)}"><span class="framed whole"><img class="pair" src="${pairFile({ ...s.prefs, couple: v }, 'day')}" alt=""></span><span><b>${name}</b>${s.prefs.couple === v && html`<small>In use</small>`}</span></button>`)}</div>
      ${wardrobe(s, 'hair', 'hair')}${wardrobe(s, 'wears', 'clothes')}
      <p class="hint">${/iPhone|iPad/.test(navigator.userAgent) ? 'Only changes what you see, here and in the widget.' : 'Only changes what you see.'}</p>`;
export const isMine = (s: Snapshot, e: Entry) => !e.outside && (e.owner === s.me || e.owner === 'both');

export function daySheet(s: Snapshot, date: string): Sheet {
  const you = other(s.me), list = onDay(s, date), mine = s.days[s.me][date];
  const f = date === s.today ? s.feelings[you] : null, power = date === s.today ? s.battery[you] : null;
  const row = (who: PersonId, l?: DayLevel) => l && html`<div class="day-person" data-who="${who}"><b>${who === s.me ? 'You' : s.people[who].name}</b>${levelChip(l, true)}${who === you && power && battery(power)}</div>`;
  return {
    title: relativeDate(date, s.today),
    body: html`${(date === s.today || relativeDate(date, s.today) === 'Tomorrow') && html`<p class="sub">${longDate(date)}</p>`}
      ${f && feelingText(f) && html`<p class="said"><span>${s.people[you].name}</span>${feelingText(f, s.words)}</p>`}
      ${charging(f).length > 0 && html`<p class="chip recharge">${icon('type-recharge')}<span>${charging(f).join(', ')}</span></p>`}
      <div class="day-people">${row(you, s.days[you][date])}${row(s.me, mine)}</div>
      ${list.length ? html`<ul class="entries">${list.map(e => entryRow(s, e, date))}</ul>` : html`<p class="nothing">${mine ? html`${icon('level-free')}Nothing on.` : 'This day is not saved on this phone. It will show once you are back online.'}</p>`}
      ${s.open.includes(date) && html`<p class="open-line">${icon('ui-moon')}Evening: open</p>`}
      ${mine && html`<h3>How busy your day looks</h3><div class="choices">${choice('level', `${date}|`, 'Work it out for me', !mine.set)}${(['free', 'light', 'busy', 'flat'] as Level[]).map(l => choice('level', `${date}|${l}`, settings.levelWords[l], !!mine.set && mine.level === l))}</div><p class="hint">Changes your own square in the week, on both phones.</p>
        <button class="small-button quiet" data-do="busy-days">Do several days at once</button>`}`,
    foot: html`<button class="main-button" data-do="add" data-v="${date}">${icon('ui-plus')}Add to ${date === s.today ? 'today' : dayName(date)}</button>`,
  };
}

/** Several days in one go: a level to paint with, and what has been painted so far. "" is "work it out for me". */
export const busy: { level: Level | ''; days: Record<string, Level | ''> } = { level: 'busy', days: {} };
export function busySheet(s: Snapshot): Sheet {
  const first = mondayOf(s.today), n = Object.keys(busy.days).length;
  return {
    title: 'How busy are your days?',
    body: html`<p class="sub">Pick how a day looks, then tap every day it fits. You can use more than one before you save.</p>
      <div class="choices">${(['free', 'light', 'busy', 'flat'] as Level[]).map(l => choice('busy-level', l, html`${icon(`level-${l}`)}${settings.levelWords[l]}`, busy.level === l, 'with-icon'))}${choice('busy-level', '', 'Work it out for me', busy.level === '')}</div>
      ${Array.from({ length: WEEKS }, (_, i) => {
        const monday = addDays(first, i * 7), dates = range(monday, 7);
        return html`<div class="paint-week"><h3>${weekTitle(i, monday)}</h3>
          <div class="days" aria-hidden="true">${dates.map(d => html`<span class="${d === s.today ? 'today' : ''}">${dayShort(d)}<b>${dayNumber(d)}</b></span>`)}</div>
          <div class="heat">${dates.map(d => {
            const now = s.days[s.me][d], to = busy.days[d], auto = to === '', key = auto ? 'unknown' : to || levelKey(now), word = auto ? 'Auto' : to ? settings.levelWords[to] : now ? dayWord(now) : '?';
            return html`<button type="button" data-do="busy-day" data-v="${d}" data-level="${key}" aria-pressed="${d in busy.days ? 'true' : 'false'}" aria-label="${longDate(d)}: ${auto ? 'worked out for you' : word}">${icon(auto || !(to || now) ? 'ui-refresh' : `level-${key}`)}<span>${word}</span></button>`;
          })}</div></div>`;
      })}
      <p class="hint">Only changes your own squares, on both phones. Tap a day again to leave it as it was.</p>`,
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
  const writing = app.forms.rechargeOpen === '1';
  return {
    title: 'How are you going?',
    body: html`<p class="sub">All optional. ${s.people[other(s.me)].name} sees what you choose here, and it clears at midnight.</p>
      <h3>How's today?</h3>
      <div class="faces">${fs.how.map(h => choice('how', h.id, html`${sticker(h.sticker)}<span>${h.label}</span>`, f.how === h.id, 'face'))}</div>
      <h3>What I need</h3>
      <div class="choices">${fs.needs.map(n => choice('need', n.id, s.words[n.id as Need] ?? n.label, !!f.needs?.includes(n.id as never)))}${choice('im-okay', '', "I'm okay", !!f.imOkay, 'okay')}</div>
      <h3>Recharging with</h3>
      <div class="choices">${[...fs.recharge, ...own].map(r => choice('recharge', r, r, chosen.includes(r)))}${choice('recharge-own', '', 'My own words', writing)}</div>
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
    foot: html`${s.feelings[s.me] && html`<button class="plain-button" data-do="clear-feeling">Clear</button>`}<button class="main-button" data-do="close">Done</button>`,
  };
}

export const funDraft: { sticker?: string; upload?: string; again?: string; problem?: string; working?: boolean } = {};
export function funSheet(s: Snapshot): Sheet {
  const limit = settings.fun.phraseLimit, text = app.forms.phrase ?? '', ours = s.pictures.filter(p => p.keep), recent = s.pictures.filter(p => !p.keep);
  return {
    title: 'How was your day?',
    body: html`${ours.length > 0 && html`<h3>Ours</h3><div class="stickers ours">${ours.map(p => html`<button type="button" class="choice pick" data-do="pick-ours" data-v="${p.id}" aria-label="One of our kept pictures, from ${shortDate(p.date)}" aria-pressed="${funDraft.again === p.id ? 'true' : 'false'}"><span class="picture" data-picture="${p.id}"></span></button>`)}</div>`}
      <div class="stickers">${theme.stickers.map(x => choice('pick-sticker', x.id, html`${sticker(x.id)}<span>${x.label}</span>`, funDraft.sticker === x.id && !funDraft.upload && !funDraft.again, 'pick'))}</div>
      <label class="field"><span>A word or a few</span><input name="phrase" maxlength="${limit}" value="${text}" placeholder="In your own words" enterkeyhint="done" autocomplete="off"></label>
      <div class="choices lines">${s.lines.map(l => choice('pick-line', l, l, text === l))}<button type="button" class="choice quiet" data-do="ours">${icon('ui-pencil')}Change these</button></div>
      <label class="file-button">${icon('ui-picture')}<span>${funDraft.upload ? 'Choose a different picture' : 'Add a picture or GIF'}</span><input type="file" accept="image/*" data-file="fun"></label>
      ${funDraft.working && html`<p class="hint">Getting it ready...</p>`}
      ${funDraft.problem && html`<p class="problem" role="alert">${funDraft.problem}</p>`}
      ${funDraft.upload && html`<div class="preview"><img src="${funDraft.upload}" alt="Your picture"></div>`}
      ${s.pictures.length > 0 && html`<h3>Pictures</h3><p class="hint">These go after ${settings.fun.keepDays} days. Kept ones stay, and you can both use them again like stickers.</p>
        <div class="gallery" data-scroll="gallery">${[...recent, ...ours].map(p => html`<figure data-who="${p.owner}"><span class="picture" data-picture="${p.id}"></span><figcaption>${p.owner === s.me ? 'You' : s.people[p.owner].name}, ${shortDate(p.date)}</figcaption>${choice('keep', `${p.id}|${p.keep ? '' : '1'}`, p.keep ? 'Kept' : 'Keep', p.keep)}</figure>`)}</div>`}`,
    foot: html`${s.fun[s.me] && html`<button class="plain-button" data-do="fun-clear">Take it down</button>`}<button class="main-button" data-do="fun-save">Put it up</button>`,
  };
}

/** The bits that make it theirs: own one-tap lines, and own names for what someone needs. */
export function oursSheet(s: Snapshot): Sheet {
  const lines = app.forms.lines ?? s.lines.join('\n');
  return {
    title: 'Make it yours',
    body: html`<h3>Your one-tap lines</h3>
      <label class="field"><span>One on each line, up to ${settings.fun.linesLimit}</span><textarea name="lines" rows="${settings.fun.linesLimit}" maxlength="${settings.fun.linesLimit * (settings.fun.phraseLimit + 1)}" autocomplete="off">${lines}</textarea></label>
      <p class="hint">Only you see this list. ${s.people[other(s.me)].name} has their own.</p>
      <h3>What the two of you call it</h3>
      <p class="hint">A pet name for "a hug", say. You share these, so a change here shows on both phones.</p>
      ${settings.feelings.needs.map(n => html`<label class="field across"><span>${n.label}</span><input name="word-${n.id}" maxlength="${settings.feelings.wordLimit}" value="${app.forms[`word-${n.id}`] ?? s.words[n.id as Need] ?? ''}" placeholder="${n.says}" enterkeyhint="done" autocomplete="off"></label>`)}`,
    foot: html`<button class="main-button" data-do="ours-save">Save</button>`,
  };
}

export const planner: { items: Suggestion[] | null; changes: Change[]; notRecognised: number; needsChecking: number; open: string; problem?: boolean } = { items: null, changes: [], notRecognised: 0, needsChecking: 0, open: '' };
export function plannerSheet(): Sheet {
  const line = (n: number, one: string, many: string) => n > 0 && html`<span>${n} ${n === 1 ? one : many}</span>`;
  const at = (x: Pick<Entry, 'startDate' | 'endDate' | 'start' | 'end'>) => { const when = x.start ? timeText({ ...x, id: '', type: 'work', owner: 'a', allDay: false }) : ''; return `${x.endDate > x.startDate ? `${shortDate(x.startDate)} to ${shortDate(x.endDate)}` : shortDate(x.startDate)}${when && `, ${when}`}`; };
  const changed = planner.changes.map(({ id, was, now }) => { const { title, under } = labelsFor(was, labels()); return html`<li class="suggestion"><div class="suggestion-head">${typeIcon(was)}<span class="entry-text"><b>${title}</b><span class="under">${under}</span><span class="when">${now ? html`Was ${at(was)}<br>Now ${at(now)}` : html`${at(was)}<br>No longer in your planner`}</span></span></div>
          <div class="suggestion-foot"><button class="small-button quiet" data-do="dismiss" data-v="${id}">Leave it</button><button class="small-button" data-do="approve" data-v="${id}">${now ? 'Update' : 'Remove'}</button></div></li>`; });
  return {
    title: 'From your planner',
    body: planner.problem ? html`<p class="nothing">Couldn't reach the planner. Try again in a bit.</p>` : !planner.items ? html`<p class="nothing">Having a look...</p>` : html`
      <p class="sub">Nothing goes in the calendar until you say so.</p>
      ${changed.length > 0 && html`<h3>Changed in your planner</h3><ul class="entries">${changed}</ul>${planner.items.length > 0 && html`<h3>New</h3>`}`}
      ${planner.items.length ? html`<ul class="entries">${planner.items.map(x => {
        const e: Entry = { ...x, owner: x.owner ?? 'a', allDay: !x.start }, { title, under } = labelsFor(e, labels());
        const open = planner.open === x.id;
        return html`<li class="suggestion"><div class="suggestion-head">${typeIcon(e)}<span class="entry-text"><b>${title}</b><span class="under">${under}</span><span class="when">${at(x)}</span>${x.note && html`<span class="under">${x.note}</span>`}</span></div>
          ${x.ask === 'who' && !open && html`<label class="field"><span>Who with? (optional)</span><input name="who-${x.id}" maxlength="40" value="${app.forms[`who-${x.id}`] ?? ''}" enterkeyhint="done" autocomplete="off"></label>`}
          ${open && html`<label class="field"><span>In your own words (optional)</span><input name="title-${x.id}" maxlength="${settings.add.titleLimit}" value="${app.forms[`title-${x.id}`] ?? ''}"></label><label class="field"><span>Note (optional)</span><input name="note-${x.id}" maxlength="${settings.add.noteLimit}" value="${app.forms[`note-${x.id}`] ?? ''}"></label>`}
          <div class="suggestion-foot"><button class="small-button quiet" data-do="dismiss" data-v="${x.id}">Skip</button>${!open && html`<button class="small-button quiet" data-do="plan-words" data-v="${x.id}">Edit</button>`}<button class="small-button" data-do="approve" data-v="${x.id}">Add it</button></div></li>`;
      })}</ul>` : !changed.length && html`<p class="nothing">${icon('ui-check')}All caught up.</p>`}
      <p class="hint counts">${line(planner.notRecognised, 'line left in your planner', 'lines left in your planner')}${line(planner.needsChecking, 'needs checking', 'need checking')}</p>`,
    ...(planner.items && planner.items.length > 1 && { foot: html`<button class="main-button" data-do="approve" data-v="*">Add all ${planner.items.length}</button>` }),
  };
}

export function settingsSheet(s: Snapshot): Sheet {
  return {
    title: 'Settings',
    body: html`
      ${s.planner && html`<button class="link-row" data-do="planner">${icon('ui-list')}<span>Suggestions from your planner</span>${icon('ui-right')}</button>`}
      <h3>Look</h3>
      <div class="scene-tiles looks">${theme.all.map(t => html`<button type="button" class="scene-tile" data-do="theme" data-v="${t.id}" aria-pressed="${String(theme.id === t.id)}"><picture><source srcset="${t.picture}night.svg" media="(prefers-color-scheme: dark)"><img class="picture" src="${t.picture}day.svg" alt=""></picture><span><b>${t.name}</b>${theme.id === t.id && html`<small>In use</small>`}</span></button>`)}</div>
      <p class="hint">Just for this phone. Light or dark follows your phone's own setting.</p>
      <button class="link-row" data-do="scenes">${icon('ui-picture')}<span>Pictures at the top</span>${icon('ui-right')}</button>
      ${couple(s)}
      <h3>The two of you</h3>
      <button class="link-row" data-do="ours">${icon('ui-pencil')}<span>Your own lines and words</span>${icon('ui-right')}</button>
      ${s.host ? html`<button class="link-row" data-do="opening">${icon('ui-pencil')}<span>${s.opening ? 'Your note for' : 'Write a note for'} ${s.people[other(s.me)].name} to find</span>${icon('ui-right')}</button>`
        : s.opening && html`<button class="link-row" data-do="letter">${icon('ui-star')}<span>The note from ${s.people[other(s.me)].name}</span>${icon('ui-right')}</button>`}
      ${languages(s)}
      <p class="hint">Plans in the other language are translated for you. Open one to see the original or fix the wording. What you type yourself stays as it is.</p>
      <h3>What stays private</h3>
      ${toggle('brief', s.prefs.briefAppointments ? '' : '1', 'Show my appointments without details', s.prefs.briefAppointments, `${s.people[other(s.me)].name} sees "Appointment" and the time, nothing else.${s.sharing ? ' Plans from your iPhone that might be appointments count too.' : ''}`)}
      <p class="hint">To keep a single plan to yourself, open it and choose "Hide this entry".</p>
      ${s.sharing ? html`<button class="link-row" data-do="calendar-stop">${icon('ui-close')}<span>Stop sharing my own calendar</span></button>
        <p class="hint">Your iPhone adds the plans in its own calendar. Stopping takes them all out of WW.</p>`
      : /iPhone|iPad/.test(navigator.userAgent) && html`<p class="hint">Plans in your iPhone's own calendar can show here too, through the widget. It's off unless you want it.</p>`}
      ${/iPhone|iPad/.test(navigator.userAgent) && html`<a class="link-row" href="widget/">${icon('ui-home')}<span>${s.sharing ? 'The iPhone widget' : 'Set up the iPhone widget'}</span>${icon('ui-right')}</a>`}
      ${demo.settings()}
      <h3>This phone</h3>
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
export const needsLetter = (s: Snapshot) => !!s.opening && !s.host && recall<boolean>('noted') !== true;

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
