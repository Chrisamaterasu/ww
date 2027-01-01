// Starts the app and connects every tap to what it does.
import type { Failure, Feeling, How, Level, Need, Owner, Reply, Request, Scope, Snapshot, EntryType } from '../core/types.ts';
import { addDays, agoText, dayName, isDate, mondayOf } from '../core/dates.ts';
import { charging, picturesOf } from '../core/words.ts';
import { introSheet } from './intro.ts';
import settings from '../settings.json' with { type: 'json' };
import { readPairingCode, type Link } from './api.ts';
import { app, current, onPair, pair, pending, recall, save, send } from './state.ts';
import { html, paint, type Safe } from './html.ts';
import { icon, loadTheme, theme } from './theme.ts';
import { pick as pickTone } from './tone.ts';
import { closer, closeSheet, goTo, leaveFor, onMove, openSheet, place, startAtHome } from './nav.ts';
import { away, home, plans, thisPage, WEEKS } from './home.ts';
import { pickDay, thisMonth, turnMonth } from '../core/month.ts';
import { peek, timetableMark } from './timetable.ts';
import { entryRow, find, onDay, routine } from './bits.ts';
import * as sheets from './sheets.ts';
import * as my from './myday.ts';
import * as add from './add.ts';
import { back, recordSheet, took } from './record.ts';
import { faceOf, oursSheet, toggled, typedSay, weekSheet } from './say.ts';
import { days, daysSheet, startDays, tapDay, toSave } from './days.ts';
import { heard, named, planner, plannerSheet, startPlanner, untouched } from './planner.ts';
import { prepare, still } from './image.ts';
import { keepOnly, know, picture } from './pictures.ts';
import { dress, hop, onNow, whenUp } from './backdrop.ts';
import { gallery, gallerySheet } from './gallery.ts';
import { love, onlyLoved, setOnly } from './loved.ts';
import { calm, motion, setMotion, tidy, touch, type Motion } from './living/living.ts';
import { freshenBar, putUp, settled, showBar, startSwiping, tapBar } from './swipe.ts';
import * as pool from './pool.ts';
import { justUpdated, look as lookForNew, lookNowAndThen, restart, updates, watch } from './updates.ts';
import { demo } from './no-demo.ts';

const $ = <T extends Element = HTMLElement>(q: string) => document.querySelector<T>(q)!;
const root = $('#app'), dialog = $<HTMLDialogElement>('#sheet'), sheetRoot = $('#sheet-root'), toastBox = $('#toast');

// ---- drawing

// Kept here so that a redraw (coming back from copying the code, say) loses neither the text nor the message.
let problem = '';
function pairing(): Safe {
  return html`<main class="pairing scene"><div class="panel">
    <h1>WW</h1><p>Paste your pairing code to open the app on this phone.</p>
    <label class="field"><span>Pairing code</span><textarea name="code" rows="3" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="WW1...">${app.forms.code ?? ''}</textarea></label>
    ${problem && html`<p class="problem" role="alert">${problem}</p>`}
    <button class="main-button" data-do="pair">Open</button>${demo.pairing()}</div></main>`;
}

let mark = '', scene = '';
function draw(): void {
  if (!theme.id) return; // the phone can ask for a redraw before the look has arrived
  const s = current(), at = place();
  if (!app.link) { paint(root, pairing(), 'pairing'); if (dialog.open) dialog.close(); document.body.append(toastBox); return; }
  if (!s) { paint(root, html`<main class="waiting scene"><p>${app.offline ? "Can't reach it just now. Try again in a moment." : 'Opening...'}</p>${app.offline && html`<button class="small-button" data-do="refresh">Try again</button>`}</main>`, 'waiting'); return; }
  paint(root, html`${at.view === 'home' ? home(s) : plans(s, (e, d) => entryRow(s, e, d, routine(s, e, d)), onDay)}
    <nav class="bar" aria-label="Main"><button data-do="go" data-v="home" aria-current="${at.view === 'home' ? 'page' : 'false'}">${icon('ui-home')}<span>Home</span></button>
      <button class="add" data-do="add" data-v=""><span class="plus">${icon('ui-plus')}</span><span>Add</span></button>
      <button data-do="go" data-v="plans" aria-current="${at.view === 'plans' ? 'page' : 'false'}">${icon('ui-list')}<span>Plans</span></button></nav>`, at.view);
  drawSheet(s);
  ago(); weekName(); void pictures(); dress(s); scene = onNow(s).id;
  mark = timetableMark(s);
}

function sheetFor(s: Snapshot): sheets.Sheet | null {
  const { sheet, p = {} } = place();
  switch (sheet) {
    case 'day': return sheets.daySheet(s, p.date!, !!p.card);
    case 'see': return sheets.seeSheet(s, p.id!, p.from);
    case 'busy': return sheets.busySheet(s);
    case 'days': return daysSheet(s);
    case 'entry': return sheets.entrySheet(s, p.id!, p.date!);
    case 'delete': return sheets.deleteSheet(p.id!);
    case 'me': return my.mySheet(s);
    case 'record': return recordSheet(s);
    case 'ours': return oursSheet(s);
    case 'say-week': return weekSheet(s, p.date!);
    case 'add': return add.addSheet(s);
    case 'settings': return sheets.settingsSheet(s);
    case 'planner': return s.planner ? plannerSheet() : null;
    case 'gallery': return gallerySheet(s);
    case 'scenes': return pool.poolSheet(s);
    case 'scene': return pool.sceneSheet(s, p.id!);
    case 'photos': return pool.adding.files.length ? pool.addingSheet(s) : pool.poolSheet(s);
    case 'welcome': return introSheet(s, p.step);
    case 'letter': return sheets.letterSheet(s);
    case 'opening': return sheets.openingSheet(s);
    default: return null;
  }
}

let shown = '';
function drawSheet(s: Snapshot): void {
  const it = sheetFor(s), name = JSON.stringify([place().sheet, place().p]);
  if (!it) { if (dialog.open) dialog.close(); seat(); shown = dayShown = ''; delete sheetRoot.dataset.screen; return; }
  paint(sheetRoot, html`<div class="sheet-in"><div class="sheet-top"><h2 id="sheet-title" tabindex="-1">${it.title}</h2><button class="round" data-do="close" aria-label="Close">${icon('ui-close')}</button></div>
    <div class="sheet-body" data-scroll="sheet">${it.body}</div>${it.foot && html`<div class="sheet-foot">${it.foot}</div>`}</div>`, name);
  if (!dialog.open) { dialog.showModal(); toastBox.classList.remove('up'); } // a message from before would cover part of the panel
  seat();
  if (name !== shown) { $('.sheet-body').scrollTop = 0; $('#sheet-title').focus({ preventScroll: true }); const at = place().p?.at; if (at) document.querySelector(`#at-${at}`)?.scrollIntoView({ block: 'start' }); }
  shown = name; dayInView();
}
/** The chosen day may be off to the right. Only when it changes, so that looking along the row is left alone. */
let dayShown = '';
function dayInView(): void {
  const row = document.querySelector<HTMLElement>('[data-scroll=add-days]'), on = row?.querySelector('[aria-pressed=true], .on');
  if (!row || !on) { dayShown = ''; return; }
  if (dayShown === add.draft.date) return;
  dayShown = add.draft.date; const box = row.getBoundingClientRect(), it = on.getBoundingClientRect();
  if (it.left < box.left || it.right > box.right) row.scrollLeft += it.left - box.left - (box.width - it.width) / 2;
}

/** The round arrow at the top turns while something is on its way, and shows a tick when a tap on it is done. What it says is for screen readers: only "Offline" is ever on the picture. */
let ticked = 0;
function ago(): void {
  const e = document.querySelector('#ago'), b = e?.closest('button'); if (!e || !b || !app.last) return;
  const when = `Updated ${agoText(app.last.at, Date.now())}`;
  e.textContent = pending() ? 'Saving...' : app.offline ? `Offline. ${when}` : updates.ready ? 'A new version of WW is ready. Tap to update.' : updates.getting ? 'Getting the new version...' : when;
  b.dataset.now = pending() ? 'busy' : app.offline ? 'offline' : updates.ready ? 'new' : updates.getting ? 'busy' : ticked ? 'done' : '';
}
async function again(): Promise<void> {
  if (updates.ready) return startAgain();
  const newer = lookForNew(); await refresh(); if (!app.last) return;
  if (!app.offline && await newer && !place().sheet) return startAgain();
  if (app.offline) { toast(`You're offline. Updated ${agoText(app.last.at, Date.now())}.`); return; }
  clearTimeout(ticked); ticked = window.setTimeout(() => { ticked = 0; ago(); }, 1500); ago();
}

// ---- new versions of WW itself

/** Has anything been tapped since the app was opened, or come back to? Until then it may start itself again without getting in the way. */
let touched = false;
for (const what of ['pointerdown', 'keydown']) addEventListener(what, () => { touched = true; }, true);
const idle = () => !touched && !place().sheet && !pending() && !my.fun.dirty && !my.fun.working;
/** Closing My day may still have something to save, so that comes first. */
function startAgain(): void { if (!place().sheet && !saving) { restart(); return; } closeSheet(); setTimeout(() => void Promise.resolve(saving).then(() => restart()), 80); }
function news(): void {
  if (updates.ready && idle() && restart(true)) return;
  draw();
  if (updates.ready && !place().sheet && app.last) toast('There is a new version of WW.', undefined, html`<button data-do="update">Update</button>`);
}
async function latest(): Promise<void> {
  if (updates.ready) return startAgain();
  toast('Looking...'); const got = await lookForNew();
  if (got) startAgain(); else toast(got === null ? "Couldn't check just now. Try again when you're online." : 'You have the latest version.');
}

/** Days that already have today's page in front, so that a redraw never pulls anyone back from the week they swiped to. */
const begun = new WeakMap<Element, string>();
function weekName(): void {
  const box = document.querySelector<HTMLElement>('.weeks'); if (!box) return;
  const s = current(); if (s && begun.get(box) !== s.today && box.clientWidth) { begun.set(box, s.today); box.scrollLeft = thisPage(s) * box.clientWidth; }
  const i = Math.round(box.scrollLeft / box.clientWidth), page = box.children[i] as HTMLElement | undefined;
  if (page) $('#week-title').textContent = page.dataset.title!;
  const [back, on] = document.querySelectorAll<HTMLButtonElement>('.week .pager button');
  back!.disabled = i <= 0; on!.disabled = i >= box.children.length - 1;
}

const stills = new Map<string, string>();
/** A few at once: a full pool is a lot of pictures to wait for one by one. */
async function pictures(): Promise<void> {
  const boxes = [...document.querySelectorAll<HTMLElement>('[data-picture]')];
  await Promise.all([0, 1, 2].map(k => fillIn(boxes.filter((_, i) => i % 3 === k))));
}
async function fillIn(boxes: HTMLElement[]): Promise<void> {
  for (const box of boxes) {
    const id = box.dataset.picture!;
    if (box.firstChild) continue;
    let data = stills.get(id) ?? await picture(id, !!box.dataset.keep);
    if (!data) continue;
    if (calm.matches && data.startsWith('data:image/gif')) { data = await still(data); stills.set(id, data); }
    for (const b of document.querySelectorAll<HTMLElement>(`[data-picture="${CSS.escape(id)}"]`))
      if (!b.firstChild) { const i = new Image(); i.src = data; i.alt = 'Shared picture'; i.dataset.kept = ''; b.append(i); }
  }
}

const FULL = 'Three pictures is the most for one day.';
const ABSENT = "That one isn't on this phone yet. Try again when you're online.";
let toastTimer = 0; toastBox.dataset.kept = '';
/** A message sits inside the open sheet when there is one, since nothing outside it can be tapped, and never on top of its buttons. */
function seat(): void {
  const to = dialog.open ? dialog.querySelector('.sheet-foot') ?? dialog : document.body;
  if (toastBox.parentElement !== to) to.append(toastBox);
}
function toast(text: string, undo?: string, more?: Safe): void {
  clearTimeout(toastTimer);
  seat();
  toastBox.innerHTML = html`<span>${text}</span>${undo && html`<button data-do="undo" data-v="${undo}">Undo</button>`}${more}`.text;
  toastBox.classList.add('up');
  toastTimer = window.setTimeout(() => toastBox.classList.remove('up'), undo ? 9000 : more ? 6000 : 3200);
}

// ---- doing

const PROBLEMS: Record<Failure, string> = {
  offline: "That may not have saved. Check the connection, then try again.", busy: 'Busy for a second. Try that again.', refused: "That one isn't yours to change.",
  gone: "That isn't there any more.", invalid: "Something didn't look right there.", key: 'This phone needs pairing again.',
  pattern: "That one repeats in its own way, so it can only be changed in Google Calendar.",
  'too-big': 'That picture is a bit big.', full: "That's all the photos that fit. Take one out first.", 'not-image': "That file doesn't look like a picture.",
};
const act = async (request: Request, said = ''): Promise<Reply> => tell(await send(request), said);
function tell(r: Reply, said = ''): Reply {
  if (r.error === 'key') { pair(null); toast(PROBLEMS.key); } else if (!r.ok) toast(PROBLEMS[r.error ?? 'busy']); else if (said) toast(said, r.undo);
  if (r.error === 'gone' || r.error === 'refused') void refresh(); // this phone's copy is behind
  draw();
  return r;
}
let refreshing: Promise<void> | null = null;
const refresh = (): Promise<void> => refreshing ??= look().finally(() => { refreshing = null; });
async function look(): Promise<void> {
  if (!app.link) return;
  root.classList.add('loading');
  const r = await send({ action: 'state' });
  root.classList.remove('loading');
  if (r.error === 'key') pair(null);
  draw();
  if (r.state) void keepOnly([...r.state.scenes.photos.map(p => p.id), ...(r.state.opening?.picture ? [r.state.opening.picture] : [])]);
}

/** Adds one, or takes it away when it is tapped again. */
function recharge(v: string, again = false): unknown {
  const now = charging(current()?.feelings[current()!.me]), most = settings.feelings.rechargeMost, has = now.includes(v);
  delete app.forms.rechargeOpen;
  if (!has && now.length >= most) { draw(); return toast(`${most} is the most. Take one off first.`); }
  const next = !has ? [...now, v] : again ? now.filter(x => x !== v) : now;
  return feeling(f => { if (next.length) f.recharge = next; else delete f.recharge; });
}
const feeling = (change: (f: Feeling) => void) => {
  const f: Feeling = structuredClone(current()?.feelings[current()!.me] ?? {});
  change(f);
  return act({ action: 'feeling', feeling: f });
};
/** Picking a line picks its face too, if there isn't one yet. typed: never takes it away again. */
const vibe = (v: string, typed = false) => feeling(f => { if (f.vibe === v && !typed) delete f.vibe; else { f.vibe = v; const face = faceOf(v); if (face && !f.sticker) f.how ??= face; } });
const enough = () => `${settings.say.whyMost} is the most. Take one off first.`;
function dayWhy(date: string, v: string): unknown {
  const s = current()!, next = toggled(s.why?.[s.me]?.[date] ?? [], v); if (!next) { draw(); return toast(enough()); }
  return act({ action: 'levels', levels: {}, why: { [date]: next } });
}
/** What is in the open "My own words" box, tidied up. */
const typedOwn = () => app.forms['own-text']?.replace(/\s+/g, ' ').trim() ?? '';
/** Words typed onto one day are all it takes: no kind, no time. They go back in the box if they didn't get there. */
async function dayOwn(date: string, text: string): Promise<void> {
  const s = current()!, now = s.why?.[s.me]?.[date] ?? [], reopen = () => { if (stillOn('day') && !app.forms.own) { Object.assign(app.forms, { own: `why ${date}`, 'own-text': text }); draw(); } };
  if (!now.includes(text) && now.length >= settings.say.whyMost) { reopen(); toast(enough()); return; }
  app.forms.said = `${date}|${text}`;
  if (now.includes(text)) draw();
  else if (!(await act({ action: 'levels', levels: {}, why: { [date]: [...now, text] } }, `Added to ${date === s.today ? 'today' : dayName(date)}`)).ok) reopen();
}
/** On the page for several days, words still in the box count as picked. False when there is no room for them. */
function busyOwn(): boolean {
  const text = typedOwn(), { why } = sheets.busy; if (app.forms.own !== 'why' || !text) return true;
  const next = why.includes(text) ? why : toggled(why, text); if (!next) { toast(enough()); return false; }
  sheets.busy.why = next; delete app.forms.own; return true;
}
async function weekIs(monday: string, says: string): Promise<void> { const done = closer(); if ((await act({ action: 'week', monday, says: says || null }, says ? 'Saved' : 'Taken away')).ok) done(); }
async function connect(link: Link): Promise<void> {
  pair(link); draw();
  const r = await send({ action: 'state' });
  if (!r.ok) { pair(null); problem = r.error === 'key' ? "That code wasn't accepted. Check you copied all of it." : "Couldn't reach it. Check the connection and try again."; draw(); return; }
  problem = ''; delete app.forms.code;
  void navigator.storage?.persist?.().catch(() => {}); // asks the phone not to clear the pairing when space is short
  startAtHome(); draw();
  greet(); glance();
}
/** The first time: the other person's note if there is one, then how things work. */
function greet(): void { const s = current(); if (s && !place().sheet) { if (sheets.needsLetter(s)) openSheet('letter'); else if (sheets.needsWelcome()) openSheet('welcome'); } }

async function savePlan(d: add.Draft, el: HTMLElement): Promise<void> {
  const s = current()!, done = closer(); if (!add.ready(d)) return;
  (el as HTMLButtonElement).disabled = true; el.textContent = 'Saving...';
  const entry = add.toEntry(s, d), far = entry.startDate >= addDays(mondayOf(s.today), WEEKS * 7);
  const put = () => send(d.id ? { action: 'edit', id: d.once, entryId: d.id, entry, was: d.was, scope: d.scope } : { action: 'add', id: d.once, entry });
  let r = await put();
  if (r.error === 'gone' && d.was) {
    await refresh(); const now = current(), again = now && add.findAgain(now, d.was, d.known!);
    if (again) { d.id = again.id; r = await put(); }
  }
  if (r.error === 'gone' && d.id) {
    const open = stillOn('add') && add.draft === d; if (open) add.asNew(current()!);
    toast(open ? 'That plan was deleted in the meantime. Save again to put it back.' : 'That plan was deleted in the meantime, so the change went with it.'); draw(); return;
  }
  tell(r, far ? 'Saved. Turn to its month in Plans to see it.' : 'Saved');
  if (r.ok) { if (!d.id) add.countUse(entry.type); if (!find(s, d.id ?? '')?.hidden) add.keepName(entry.type, entry.title ?? ''); done(); }
}

/** A tap on the day's pictures, words or stickers. It saves itself, except when that would delete a picture for good: that waits until the page is left. */
function onDayPage(change: (d: typeof my.fun) => void): unknown {
  const s = current()!; if (my.fun.sending) { toast('One moment. Your picture is still going up.'); return; }
  my.sync(s); change(my.fun); my.fun.dirty = true;
  const lost = my.losing(s).length;
  if (lost) { sure = false; draw(); if (my.fun.sticker) toast(my.warning(lost), undefined, html`<button data-do="keep-them">Keep ${lost > 1 ? 'them' : 'it'}</button>`); return; }
  return saveDay();
}
let saving: Promise<void> | null = null, sure = false;
/** go: even if a picture comes down with it. That holds for what is on the page at that moment, not for anything tapped afterwards. */
function saveDay(go = false): Promise<void> { sure ||= go; return saving ??= sendDay().finally(() => { saving = null; sure = false; draw(); }); }
async function sendDay(): Promise<void> {
  const d = my.fun; let most = 0, told: string | undefined;
  // Once more for anything tapped meanwhile. New pictures go one at a time: three at once could take longer than a slow connection is given, and any that got there stay there.
  while (d.dirty) {
    const s = current(); if (!s) return;
    my.sync(s); if (!d.dirty) return; // it was for a day that is over
    if (!sure && my.losing(s).length) { // a picture is waiting to come down, but the words need not wait with it
      const up = s.fun[s.me], phrase = app.forms.phrase?.trim() ?? ''; if (phrase === (up?.phrase ?? '') || phrase === told) return;
      told = phrase; const r = await send({ action: 'fun', fun: { ...(phrase && { phrase }), pictures: picturesOf(up) } }); if (!r.ok) { tell(r); return; }
      continue;
    }
    sure = false;
    const { fun, at } = my.toSend(), left = d.sticker ? 0 : d.pictures.filter(my.isNew).length; if (!fun && !s.fun[s.me]) { d.dirty = false; return; }
    most = Math.max(most, left); d.dirty = false; if (left) { d.sending = most > 1 ? `Putting up ${most - left + 1} of ${most}...` : 'Putting it up...'; draw(); }
    if (left) d.sent = { fresh: d.pictures[at]!, had: picturesOf(s.fun[s.me]) };
    const r = await send({ action: 'fun', fun }), ids = r.ok && r.state ? picturesOf(r.state.fun[r.state.me]) : []; d.sending = undefined; if (r.ok) d.sent = undefined;
    if (at >= 0 && r.ok && ids.length === fun!.pictures!.length) { const fresh = d.pictures[at]!, id = ids[fun!.pictures!.indexOf(fresh)]!; know(id, fresh); d.pictures = d.pictures.map(x => (x === fresh ? id : x)); if (left > 1) d.dirty = true; else { tell(r, d.after ?? "It's up"); d.after = undefined; } }
    else if (!r.ok) { d.dirty = r.error !== 'gone' && r.error !== 'key'; tell(r); return; } // what is on the page stays there, to try again
  }
}

/** Something on My day that didn't get through is tried again when the app is next looked at or back online. Never in the middle of typing. */
function saveLeft(): void { const open = stillOn('me'); if (my.fun.dirty && !my.fun.working && current() && !(open && document.activeElement?.tagName === 'INPUT')) void saveDay(!open); }

const doing: Record<string, (v: string, el: HTMLElement) => unknown> = {
  pair: () => { const l = readPairingCode(app.forms.code ?? ''); if (l) return connect(l); problem = "That doesn't look like a whole pairing code. It starts with WW1."; draw(); },
  unpair: () => { if (confirm('Unpair this phone? You will need your pairing code to come back.')) { closeSheet(); pair(null); setTimeout(draw, 50); } },
  // Used only by the made-up-data demo, which offers its codes as buttons.
  'pair-with': v => { const l = readPairingCode(v); if (l) return connect(l); },
  refresh: () => { tidy(); return again(); }, motion: v => { setMotion(v as Motion); draw(); }, update: latest, close: closeSheet, go: v => goTo(v as 'home' | 'plans'),
  welcomed: () => { save('welcomed', true); closeSheet(); },
  intro: () => openSheet('welcome'),
  'intro-step': v => openSheet('welcome', { step: v }),
  letter: () => openSheet('letter'),
  'letter-read': () => { save('noted', sheets.noteKey(current()!)); if (sheets.needsWelcome()) openSheet('welcome'); else closeSheet(); },
  // What has been typed is kept on this phone until it is saved, so a stray tap or a phone call loses nothing.
  opening: () => { const s = current()!; Object.assign(sheets.openingDraft, { upload: undefined, keep: true, problem: undefined, working: false, look: false }); app.forms.opening = recall<string>('note-draft') ?? s.opening?.note ?? ''; openSheet('opening'); },
  'opening-look': () => { sheets.openingDraft.look = !sheets.openingDraft.look; draw(); $('.sheet-body').scrollTop = 0; },
  'opening-bare': () => { Object.assign(sheets.openingDraft, { upload: undefined, keep: false }); draw(); },
  'opening-save': async () => {
    const d = sheets.openingDraft, note = app.forms.opening ?? '', done = closer();
    if ((await act({ action: 'opening', opening: { note, ...(d.upload ? { upload: d.upload } : d.keep && { keep: true }) } })).ok) { save('note-draft', null); done(); setTimeout(() => toast('Saved. It will be there when WW is opened.'), 60); }
  },
  'opening-clear': async () => { const done = closer(); if (confirm('Delete your note and its photo?') && (await act({ action: 'opening', opening: null })).ok) { save('note-draft', null); done(); setTimeout(() => toast('Deleted'), 60); } },
  settings: () => { openSheet('settings'); void lookForNew().then(() => { if (stillOn('settings')) draw(); }); }, me: () => { my.begin(current()!); openSheet('me'); },
  fold: v => { const k = `fold-${v}`; if (app.forms[k]) delete app.forms[k]; else app.forms[k] = '1'; draw(); },
  list: () => { if (app.forms.list) delete app.forms.list; else app.forms.list = '1'; draw(); },
  'mood-more': () => { doing.me!('', document.body); app.forms.moods = ''; draw(); },
  'mood-open': () => { if (app.forms.moods === undefined) app.forms.moods = ''; else delete app.forms.moods; draw(); },
  'mood-set': v => { app.forms.moods = v; draw(); },
  'mood-picture': v => feeling(f => { if (f.sticker === v) delete f.sticker; else { f.sticker = v; delete f.how; } }),
  day: v => { delete app.forms.own; delete app.forms.said; openSheet('day', { date: v }); },
  // The other person's card: their day, with the note to them at the top.
  them: () => { delete app.forms.own; delete app.forms.said; openSheet('day', { date: current()!.today, card: '1' }); },
  see: v => openSheet('see', { id: v, from: place().sheet ?? '' }),
  entry: v => { const [id, date] = v.split('|'); openSheet('entry', { id: id!, date: date! }); },
  week: v => { const b = $('.weeks'); b.scrollBy({ left: +v * b.clientWidth, behavior: calm.matches ? 'instant' : 'smooth' }); },
  peek: v => { peek.ahead = Math.min(settings.today.daysAhead, Math.max(0, peek.ahead + +v)); draw(); },
  month: v => { turnMonth(current()!, +v); draw(); },
  'month-day': v => { pickDay(current()!, v); draw(); },
  'home-show': v => { const gone = away(); save('away', gone.includes(v) ? gone.filter(x => x !== v) : [...gone, v]); draw(); },
  theme: async v => { const only = onlyLoved(); setOnly(false); await loadTheme(v); draw(); if (only) toast("The theme's own pictures are showing now. Your favourites are still kept."); }, // someone picking a theme wants to see it
  gallery: () => { gallery.group = ''; openSheet('gallery'); },
  'gallery-show': v => { gallery.group = v; draw(); },
  'pick-scene': async v => { if (await putUp(v)) { closeSheet(); scrollTo({ top: 0 }); showBar(); } else toast(ABSENT); },
  love: v => { if (!gallery.group && place().sheet === 'gallery') gallery.group = document.querySelector<HTMLElement>('.groups [aria-pressed=true]')?.dataset.v ?? ''; const on = love(v); draw(); freshenBar(); if (place().sheet !== 'gallery') toast(on ? 'Kept in your favourites.' : 'Taken out of your favourites.'); },
  'only-loved': v => { setOnly(!!v); save('swiped', null); draw(); },
  mix: v => { save('mix', !!v); draw(); },
  tone: v => { pickTone(v); draw(); },

  how: v => feeling(f => { if (f.how === v && !f.sticker) delete f.how; else f.how = v as How; delete f.sticker; }),
  vibe: v => vibe(v),
  'more-vibes': () => { app.forms['more-vibes'] = '1'; draw(); },
  own: v => { app.forms.own = app.forms.own === v ? '' : v; app.forms['own-text'] = ''; draw(); document.querySelector<HTMLElement>('#own-words')?.focus(); },
  // kind: "vibe", "why" for the days being painted, "why 2026-12-28" for one day, or "week 2026-12-28".
  'own-save': kind => {
    const text = typedOwn(), [what, date] = kind.split(' '); if (!text) return document.querySelector<HTMLElement>('#own-words')?.focus();
    if (what === 'why' && !date) { busyOwn(); return draw(); }
    delete app.forms.own;
    if (what === 'vibe') return vibe(text, true);
    if (what === 'week') return weekIs(date!, text);
    return dayOwn(date!, text);
  },
  // Puts in whatever is still in a typing box first, so that nothing typed is lost.
  done: () => {
    const { own, rechargeOpen, recharge: charge } = app.forms, shut = closer();
    if (own && typedOwn()) { if (own.startsWith('week')) return doing['own-save']!(own, document.body); void doing['own-save']!(own, document.body); }
    if (rechargeOpen && charge?.trim() && !recharge(charge.trim())) return; // no room, and it says so
    shut();
  },
  // Words on a day can have a time as well, for whoever wants one.
  'said-plan': v => { const at = v.indexOf('|'); add.startSaid(v.slice(0, at), v.slice(at + 1)); openSheet('add'); },
  'say-week': v => { delete app.forms.own; openSheet('say-week', { date: v }); },
  'week-is': v => { const at = v.indexOf('|'); return weekIs(v.slice(0, at), v.slice(at + 1)); },
  'day-why': v => { const at = v.indexOf('|'); return dayWhy(v.slice(0, at), v.slice(at + 1)); },
  'how-now': async v => {
    if ((await feeling(f => { f.how = v as How; delete f.sticker; })).ok && !dialog.open) toast(settings.feelings.how.find(h => h.id === v)?.after ?? 'Saved', undefined, html`<button data-do="me">Add more</button>`);
  },
  need: v => feeling(f => { const n = v as Need; f.needs = f.needs?.includes(n) ? f.needs.filter(x => x !== n) : [...(f.needs ?? []), n]; }),
  'im-okay': () => feeling(f => { f.imOkay = !f.imOkay; }),
  recharge: v => recharge(v, true),
  'recharge-own': () => {
    app.forms.recharge = '';
    app.forms.rechargeOpen = app.forms.rechargeOpen ? '' : '1'; draw(); document.querySelector<HTMLElement>('#own-recharge')?.focus();
  },
  'recharge-save': () => { delete app.forms.rechargeOpen; const text = app.forms.recharge?.trim(); if (text) return recharge(text); draw(); },
  'clear-feeling': () => act({ action: 'feeling', feeling: null }),
  battery: (v, el) => act({ action: 'battery', word: el.getAttribute('aria-pressed') === 'true' ? null : v as never }),
  'battery-mode': v => act({ action: 'prefs', prefs: { battery: v as never } }),
  keen: v => act({ action: 'keen', keen: !!v }),
  'calendar-stop': () => act({ action: 'calendar-stop' }, 'Taken out of WW'),
  'fix-words': v => { app.forms.fixing = v; delete app.forms.fixed; delete app.forms['fixed-note']; draw(); document.querySelector<HTMLInputElement>('[name=fixed], [name=fixed-note]')?.focus(); },
  'fix-save': v => {
    const typed = (name: string) => document.querySelector<HTMLInputElement>(`[name=${name}]`)?.value.trim(), says = typed('fixed'), note = typed('fixed-note');
    for (const k of ['fixing', 'fixed', 'fixed-note']) delete app.forms[k];
    return act({ action: 'fix-words', entryId: v, ...(says !== undefined && { says }), ...(note !== undefined && { note }) }, 'Got it. It will say that from now on.');
  },
  reads: v => act({ action: 'prefs', prefs: { reads: v as never } }),
  couple: v => act({ action: 'prefs', prefs: { couple: v as never } }),
  hair: v => act({ action: 'prefs', prefs: { hair: v as never } }),
  wears: v => act({ action: 'prefs', prefs: { wears: v as never } }),
  brief: v => act({ action: 'prefs', prefs: { briefAppointments: !!v } }),
  level: v => { const [date, l] = v.split('|'); return act({ action: 'level', date: date!, level: (l || null) as Level | null }); },
  'busy-days': () => { delete app.forms.own; Object.assign(sheets.busy, { days: {}, why: [] }); sheets.busy.level ??= 'busy'; openSheet('busy'); },
  'busy-level': v => { const b = sheets.busy; b.level = b.level === v ? null : v as Level | ''; draw(); },
  'busy-why': v => { const next = toggled(sheets.busy.why, v); if (next) sheets.busy.why = next; else toast(enough()); draw(); },
  'busy-day': v => {
    if (!busyOwn()) return;
    const { level, why, days: painted } = sheets.busy, was = painted[v];
    if (level === null && !why.length) { if (was) delete painted[v]; else toast('Pick how it looks or what fills it first.'); return draw(); }
    if (was && was.level === level && was.why.join('|') === why.join('|')) delete painted[v]; else painted[v] = { level, why };
    draw();
  },
  'busy-save': async () => {
    if (app.forms.own === 'why' && typedOwn()) { if (busyOwn()) toast('Added. Now tap the days it fits.'); return draw(); }
    const done = closer(), painted = sheets.busy.days;
    if ((await act({ action: 'levels', levels: Object.fromEntries(Object.entries(painted).flatMap(([d, x]) => (x.level === null ? [] : [[d, x.level || null]]))), why: Object.fromEntries(Object.entries(painted).flatMap(([d, x]) => (x.why.length ? [[d, x.why]] : []))) }, 'Saved')).ok) { if (sheets.busy.days === painted) sheets.busy.days = {}; done(); }
  },
  days: v => { startDays(v); openSheet('days'); },
  'tap-day': v => { if (!days.said) tapDay(current()!, v); draw(); },
  'more-days': () => { days.weeks = Math.min(53, days.weeks + 4); draw(); },
  // A few at a time, so that a long list can't outlast the wait for an answer.
  'days-save': async () => {
    const { add: put, remove } = toSave(current()!), todo = [...put, ...remove].sort(), done = closer(), few = 8; if (!todo.length || days.said) return;
    let ok = true;
    for (let i = 0; ok && i < todo.length; i += few) {
      days.said = todo.length > few ? `Saving ${Math.min(i + few, todo.length)} of ${todo.length}...` : 'Saving...'; draw();
      const now = todo.slice(i, i + few);
      ok = (await act({ action: 'days', add: now.filter(d => put.includes(d)), remove: now.filter(d => remove.includes(d)) }, i + few >= todo.length ? 'Saved' : '')).ok;
    }
    days.said = ''; if (ok) { days.want = {}; done(); } else draw();
  },
  owner: v => { const [entryId, owner] = v.split('|'); return act({ action: 'owner', entryId: entryId!, owner: owner as Owner }, 'Saved'); },
  hide: v => { const [entryId, on] = v.split('|'); if (on) add.dropName(find(current()!, entryId!)?.title); return act({ action: 'hide', entryId: entryId!, hidden: !!on }, on ? 'Hidden' : 'Showing again'); },

  add: v => { add.startAdd(v || current()!.today, false, !v); openSheet('add'); },
  'add-forward': () => { add.startAdd(current()!.today, true); openSheet('add'); },
  edit: v => { const s = current(), e = s && find(s, v); if (e) { add.startEdit(s, e); openSheet('add'); } },
  'pick-quick': v => { add.pickQuick(v); draw(); $('.sheet-body').scrollTop = 0; },
  'pick-type': v => { if (v) { delete add.draft.quick; add.pickType(v as EntryType); } else add.unpick(); draw(); $('.sheet-body').scrollTop = 0; },
  'pick-day': v => { add.moveTo(v); draw(); },
  'pick-start': v => { delete add.draft.face; add.startAt(v); draw(); },
  'pick-face': v => { const d = add.draft, which = v as 'start' | 'end'; if (d.face === which) delete d.face; else d.face = which; draw(); document.querySelector('.clock')?.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'instant' : 'smooth' }); },
  'pick-hour': v => { const [which, h] = v.split('|'); add.setClock(which as 'start' | 'end', 'hour', h!); draw(); },
  'pick-minute': v => { const [which, m] = v.split('|'); add.setClock(which as 'start' | 'end', 'minute', m!); draw(); },
  scope: v => { add.draft.scope = v as Scope; draw(); },
  'pick-end': v => { delete add.draft.face; if (v) add.draft.end = v; else delete add.draft.end; draw(); },
  'one-day': () => { delete add.draft.until; draw(); },
  who: v => { add.draft.both = !!v; if (!v) add.draft.forward = false; draw(); },
  forward: () => { add.draft.forward = !add.draft.forward; if (add.draft.forward) add.draft.more = true; draw(); },
  repeats: () => { add.draft.repeats = !add.draft.repeats; draw(); },
  more: () => { add.draft.more = true; draw(); },
  'add-named': v => { add.named(v); draw(); },
  'save-entry': (_, el) => savePlan(add.draft, el),
  'line-at': v => { add.line.at = add.line.at === v ? undefined : v; draw(); },
  'line-who': v => { add.line.both = !!v; draw(); },
  'line-change': () => { const d = add.fromLine(current()!); if (!d) return; add.openUp(d); draw(); $('.sheet-body').scrollTop = 0; },
  'line-add': (_, el) => { const d = add.fromLine(current()!); return d && savePlan(add.tryOf(d), el); },
  delete: async v => {
    const [entryId, scope] = v.split('|');
    if (scope === 'ask') { openSheet('delete', { id: entryId! }); return; }
    const done = closer(), s = current()!, e = find(s, entryId!), drop = (id: string) => send({ action: 'delete', entryId: id, scope: scope as Scope | undefined });
    let r = await drop(entryId!);
    if (r.error === 'gone') { await refresh(); const now = current(), again = e && now && add.findAgain(now, e, add.names(s)); if (again) r = await drop(again.id); }
    done();
    setTimeout(() => { draw(); toast(r.ok ? 'Deleted' : PROBLEMS[r.error ?? 'busy'], r.undo); }, 60);
  },
  undo: v => { toastBox.classList.remove('up'); return act({ action: 'undo', token: v }, 'Back again'); },

  // The same page, opened where the pictures are.
  fun: () => { my.begin(current()!); openSheet('me', { at: 'pictures' }); },
  'pick-sticker': v => onDayPage(d => { d.sticker = d.sticker === v ? undefined : v; }),
  'drop-picture': v => onDayPage(d => { d.pictures = d.pictures.filter((_, i) => i !== +v); }),
  'keep-them': () => { toastBox.classList.remove('up'); if (my.losing(current()!).length) return onDayPage(() => my.keepThem(current()!)); },
  'sticker-section': v => { const d = my.fun; d.section = d.section === v ? '' : v; draw(); },
  record: v => { back.sure = ''; back.problem = false; openSheet('record'); return lookBack(v || undefined); },
  'record-month': v => lookBack(v),
  'forget-ask': v => { back.sure = v; draw(); },
  forget: async v => { const r = await act({ action: 'forget', date: v }, 'Removed'); took(r); draw(); },
  'pick-ours': v => onDayPage(d => {
    const aside = !!d.sticker, has = d.pictures.includes(v); d.sticker = undefined;
    if (has && !aside) d.pictures = d.pictures.filter(x => x !== v); else if (!has && d.pictures.length >= settings.fun.picturesMost) toast(FULL); else if (!has) d.pictures = [...d.pictures, v];
  }),
  'pick-line': v => onDayPage(() => { app.forms.phrase = app.forms.phrase === v ? '' : v; }),
  ours: () => { for (const k of Object.keys(app.forms)) if (/^(lines|part)$|^(word|say|level)-/.test(k)) delete app.forms[k]; openSheet('ours'); },
  'ours-part': v => { app.forms.part = v; draw(); },
  'ours-save': async () => {
    const s = current()!, typed = app.forms, done = closer(), words = Object.fromEntries(settings.feelings.needs.map(n => [n.id, (typed[`word-${n.id}`] ?? s.words[n.id as Need] ?? '').trim()]));
    if (typed.lines !== undefined && !(await act({ action: 'lines', lines: typed.lines.split('\n') })).ok) return;
    if (Object.keys(typed).some(k => k.startsWith('word-')) && !(await act({ action: 'words', words })).ok) return;
    const say = typedSay(s); if (say && !(await act({ action: 'say', say })).ok) return;
    done(); setTimeout(() => toast('Saved'), 60);
  },
  'fun-clear': () => { my.fun.dirty = false; return act({ action: 'fun', fun: null }, 'Taken down'); },
  keep: v => { const [pictureId, on] = v.split('|'); return act({ action: 'keep', pictureId: pictureId!, keep: !!on }); },

  scenes: () => { if (pool.adding.sent) return openSheet('photos'); pool.adding.files = []; openSheet('scenes'); }, // while photos are still being saved, this shows how far along they are
  scene: v => { delete app.forms['scene-words']; delete app.forms['scene-means']; openSheet('scene', { id: v }); },
  'scene-words': v => { const p = current()!.scenes.photos.find(x => x.id === v), said = (k: 'words' | 'means') => app.forms[`scene-${k}`] ?? p?.[k] ?? ''; return act({ action: 'scene-words', pictureId: v, words: said('words'), means: said('means') }, 'Saved'); },
  'scene-show': v => { const [scene, on] = v.split('|'); return act({ action: 'scene-show', scene: scene!, on: !!on }); },
  'scene-solo': v => { const [pictureId, on] = v.split('|'); return act({ action: 'scene-solo', pictureId: pictureId!, solo: !!on }); },
  'scene-when': v => { const [pictureId, when] = v.split('|'); return act({ action: 'scene-when', pictureId: pictureId!, when: when as never }); },
  'scene-remove': async v => { if (confirm('Delete this photo from the app? It goes from both phones.') && (await act({ action: 'scene-remove', pictureId: v }, 'Deleted')).ok && stillOn('scene') && place().p?.id === v) openSheet('scenes'); },
  'look-painted': v => { pool.adding.look.painted = !!v; return pool.develop(); },
  'look-part': v => { pool.adding.look.part = v as never; return pool.develop(); },
  'look-when': v => { pool.adding.when = v as never; draw(); },
  'photo-skip': () => nextPhoto(),
  'photo-add': async () => {
    const a = pool.adding; if (a.sent) return;
    a.sent = a.at + 1; draw(); const ok = await addPhoto(); a.sent = 0; if (ok) await nextPhoto(); else draw();
  },
  // The same finish for the rest, with each photo's own guess about day or evening.
  'photo-all': async () => {
    const a = pool.adding; if (a.sent) return;
    for (a.sent = a.at + 1; a.at < a.files.length; a.sent = ++a.at + 1) {
      if (!a.made) await pool.develop(true);
      draw();
      if (a.made && !(await addPhoto(true))) {
        a.sent = 0; if (!stillOn('photos')) toast(`${a.at} of ${a.files.length} photos were added, then it stopped. Try the rest again.`);
        draw(); return;
      }
      a.made = undefined;
    }
    a.sent = 0; a.files = []; if (stillOn('photos')) openSheet('scenes'); toast('All added');
  },

  planner: () => { startPlanner(); openSheet('planner'); return readPlanner(); },
  'plan-words': v => { planner.open = v; draw(); },
  'see-plans': () => { app.forms.list = '1'; return leaveFor('plans'); },
  approve: async v => {
    const change = planner.changes.find(c => c.id === v);
    if (change) return carry([v], { action: 'approve', items: [{ id: v }] }, change.now ? 'Updating...' : 'Removing...', change.now ? 'Updated in your plans' : 'Taken out of your plans', true);
    const items = untouched().filter(x => v === '*' || x.id === v).map(x => ({ id: x.id, title: named(x), note: app.forms[`note-${x.id}`] })), every = v === '*';
    if (every) { planner.all = { at: 0, of: items.length }; for (const x of items) planner.steps[x.id] = { going: 'Waiting its turn' }; }
    // A few at a time, since each one is a separate visit to the calendar.
    for (let i = 0; i < items.length; i += 5) {
      const some = items.slice(i, i + 5), r = await carry(some.map(x => x.id), { action: 'approve', items: some }, 'Adding...', 'Added to your plans', true);
      if (!r.ok) { for (const x of items.slice(i + 5)) delete planner.steps[x.id]; break; }
      if (every) { planner.all = { at: i + some.length, of: items.length }; draw(); }
    }
    if (every) { planner.all = null; draw(); }
  },
  dismiss: v => { const change = planner.changes.some(c => c.id === v); return carry([v], { action: 'dismiss', ids: [v] }, change ? 'Leaving it...' : 'Skipping...', change ? 'Left as it is' : 'Skipped'); },
};
async function addPhoto(quiet = false): Promise<boolean> {
  const photo = pool.upload(); return !!photo && (await act({ action: 'scene-add', ...photo }, quiet ? '' : 'Added')).ok;
}
/** Whoever closed the panel while something was saving doesn't want it back. */
const stillOn = (sheet: string) => place().sheet === sheet;
async function nextPhoto(): Promise<void> {
  if (!stillOn('photos')) { pool.adding.files = []; return; }
  if (++pool.adding.at < pool.adding.files.length) await pool.develop(true); else { pool.adding.files = []; openSheet('scenes'); }
}
/** Every line says what is happening to it from the moment it is tapped. */
async function carry(ids: string[], request: Request, going: string, said: string, added = false): Promise<Reply> {
  const link = app.link; readings++;
  for (const id of ids) planner.steps[id] = { going };
  draw(); if (!sheetRoot.contains(document.activeElement)) document.querySelector<HTMLElement>(`[data-step="${CSS.escape(ids[0]!)}"]`)?.focus({ preventScroll: true });
  const r = await send(request);
  if (app.link !== link) return r;
  for (const id of ids) planner.steps[id] = r.ok ? { said, added } : { failed: true };
  heard(r); return tell(r);
}
let looks = 0;
/** Only the answer to the latest tap counts. */
async function lookBack(month?: string): Promise<void> { const n = ++looks, r = await send({ action: 'record', ...(month && { month }) }); if (n === looks) { took(r); draw(); } }
let readings = 0, lastRead = 0;
/** An answer from before something was added or skipped is out of date, so it is let go. */
async function readPlanner(): Promise<void> { const n = ++readings; lastRead = Date.now(); const r = await send({ action: 'suggestions' }); if (n === readings) { heard(r); draw(); } if (!r.ok) lastRead = 0; }
/** Now and then, so that the number beside the planner is right without opening it. */
function glance(): void { if (current()?.planner && !app.offline && !pending() && !place().sheet && Date.now() - lastRead > 60 * 60_000) void readPlanner(); }

// ---- listening

addEventListener('click', e => {
  const el = (e.target as Element).closest<HTMLElement>('[data-do]');
  if (el) {
    if (el.getAttribute('aria-busy') === 'true') return; // already on its way
    const f = doing[el.dataset.do!] ?? demo.actions[el.dataset.do!], going = f?.(el.dataset.v ?? '', el as never);
    if (going instanceof Promise && el.matches('.main-button, .plain-button, .small-button')) { el.setAttribute('aria-busy', 'true'); void going.finally(() => el.removeAttribute('aria-busy')); }
    return;
  }
  if (e.target === dialog) closeSheet();
  else if ((e.target as Element).closest('.home-top, .page-top')) { hop(calm.matches); touch((e as MouseEvent).clientX, (e as MouseEvent).clientY); tapBar(e.timeStamp, calm.matches || motion() === 'off'); }
});
dialog.addEventListener('cancel', e => { e.preventDefault(); closeSheet(); });
dialog.addEventListener('close', () => closeSheet()); // some browsers close it themselves the second time Escape or Back is used
addEventListener('input', e => {
  const i = e.target as HTMLInputElement;
  if (chosen(i)) return;
  if (i.name === 'add-title') add.draft.title = i.value; else if (i.name === 'add-note') add.draft.note = i.value; else if (i.name) app.forms[i.name] = i.value;
  if (i.name === 'phrase') my.fun.dirty = true; else if (i.name === 'line') draw();
  if (i.name === 'opening') { save('note-draft', i.value); for (const b of document.querySelectorAll<HTMLButtonElement>('.sheet-foot button')) b.disabled = !i.value.trim() && !document.querySelector('.sheet-body .preview'); }
});
document.addEventListener('keydown', e => {
  const i = e.target as HTMLElement;
  if (e.key === 'Enter' && i.tagName === 'INPUT') { e.preventDefault(); const { name } = i as HTMLInputElement; if (name === 'recharge') doing['recharge-save']!('', i); else if (name === 'own-text') void doing['own-save']!(app.forms.own ?? '', i); else i.blur(); }
});
async function picked(i: HTMLInputElement): Promise<void> {
  const files = [...(i.files ?? [])]; if (!files[0]) return;
  i.value = ''; // or choosing the same photo again would go unnoticed
  if (i.dataset.file === 'scenes') {
    if (pool.adding.sent) return openSheet('photos');
    const room = settings.scenes.most - (current()?.scenes.photos.length ?? 0);
    Object.assign(pool.adding, { files: files.slice(0, room), at: 0, look: { painted: true, part: 'middle' }, sent: 0, set: undefined });
    openSheet('photos'); return pool.develop(true);
  }
  if (i.dataset.file === 'opening') {
    const d = sheets.openingDraft; d.working = true; d.problem = undefined; draw();
    const r = await prepare(files[0]); d.working = false; if ('data' in r) d.upload = r.data; else d.problem = r.problem;
    draw(); return;
  }
  const f = my.fun; if (f.sending) return;
  my.sync(current()!); f.working = true; f.problem = undefined; draw();
  const room = settings.fun.picturesMost - f.pictures.length;
  if (room < 1) { f.working = false; f.sticker = undefined; f.dirty = true; toast(FULL); return saveDay(); } // they come back into view, to choose one to take out
  f.after = files.length > room ? `${FULL} The rest were left out.` : undefined;
  let got = 0;
  for (const file of files.slice(0, room)) { const r = await prepare(file); if ('data' in r) { f.pictures = [...f.pictures, r.data]; got++; } else f.problem = r.problem; }
  f.working = false; if (!got) { draw(); return; }
  f.sticker = undefined; f.dirty = true; return saveDay(true);
}
// The screen may be redrawn while the photo picker is open, so this keeps hold of the box that opened it.
let picker: HTMLInputElement | null = null;
addEventListener('click', e => {
  const i = e.target as HTMLInputElement;
  if (i.dataset?.file && i !== picker) { picker = i; i.addEventListener('change', ev => { ev.stopPropagation(); void picked(i); }); }
}, true);
addEventListener('change', e => { const i = e.target as HTMLInputElement; if (i.dataset.file) void picked(i); else if (i.name === 'phrase') void saveDay(); else chosen(i); });
/** A date from the phone's own wheel. Some phones say so at every step, some only at the end, so both are listened for. */
function chosen(i: HTMLInputElement): boolean {
  const d = add.draft; if (!/^add-(date|until)$/.test(i.name)) return false;
  if (i.name === 'add-date' && isDate(i.value)) {
    if (i.value >= i.min && i.value <= i.max) add.moveTo(i.value);
    else if (i.value > '2000') toast(i.value < i.min ? 'WW starts from this week.' : 'That is over a year away, which is further than WW keeps.'); // a year being typed passes through 0002 and 0020 first
  } else if (i.name === 'add-until' && isDate(i.value)) { if (i.value > d.date && i.value <= i.max) d.until = i.value; else if (i.value <= d.date) delete d.until; else toast('Three months is the longest a plan can be.'); }
  draw(); return true;
}
let settle = 0;
addEventListener('scroll', e => { if ((e.target as Element).classList?.contains('weeks')) { clearTimeout(settle); settle = window.setTimeout(weekName, 60); } }, true);
/** My day, left open since yesterday. */
const oldDay = () => stillOn('me') && my.fun.day !== current()?.today;
document.addEventListener('visibilitychange', () => { touched = false; if (document.hidden) { peek.ahead = 0; thisMonth(); if (!place().sheet) delete app.forms.list; else if (stillOn('me') && my.fun.dirty) void saveDay(); } else if (updates.ready && idle() && restart(true)) return; else { lookNowAndThen(); if (current() && (!place().sheet || oldDay())) draw(); void refresh().then(greet).then(glance).then(saveLeft); } });
addEventListener('online', () => void refresh().then(saveLeft));
addEventListener('offline', () => { app.offline = true; draw(); });
setInterval(() => {
  ago();
  const s = current(); // the "now" line moves on by itself, but never while someone is in the middle of something
  if (s && !document.hidden && !place().sheet) { if (timetableMark(s) !== mark || onNow(s).id !== scene) draw(); else dress(s); }
  else if (s && !document.hidden && oldDay()) draw();
}, 20_000);
setInterval(() => { if (!document.hidden) { void refresh().then(saveLeft); lookNowAndThen(); } }, 5 * 60_000);

onPair.push(() => { save('note-draft', null); lastRead = 0; });
app.repaint = draw;
let before: string | undefined; // however "how it works" is closed, it has been seen
startAtHome(); onMove(() => { const now = place().sheet; if (before === 'welcome' && now !== before) save('welcomed', true); const left = before === 'me' && now !== before; before = now; draw(); if (!left) return; if (toastBox.querySelector('[data-do=keep-them]')) toastBox.classList.remove('up'); if (my.fun.dirty) void saveDay(true); });
watch(news); whenUp(settled); startSwiping(() => toast(ABSENT));
await loadTheme();
draw();
if (justUpdated()) toast('WW is now the newest version.');
void refresh().then(greet).then(glance).then(lookNowAndThen);
