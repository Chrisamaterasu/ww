// Swiping the picture at the top, left for the next one and right for the one before. The picture follows the finger, with its neighbour coming in beside it.
// It changes this phone only, and only for a while (see onNow): after that the pictures go back to taking turns.
import type { Snapshot } from '../core/types.ts';
import { beside, freshNow, ring, trail } from '../core/scene.ts';
import { box, build, onNow, onTop, take, type Made } from './backdrop.ts';
import { heart, pictureName } from './gallery.ts';
import { html } from './html.ts';
import { loved, meet, onlyLoved, unmet } from './loved.ts';
import { picture, ready } from './pictures.ts';
import { app, current, onPair, recall, save } from './state.ts';
import { icon, theme } from './theme.ts';

const START = 10, FLICK = 0.3, calm = matchMedia('(prefers-reduced-motion: reduce)');
interface Drag { finger: number; x: number; y: number; dx: number; trail: [x: number, at: number][]; s?: Snapshot; from?: HTMLElement; side?: Made & { by: 1 | -1 } }
let drag: Drag | null = null, ending: (() => void) | null = null, moved = -1000, missing = () => {};

/** The way through the pictures. It is worked out once and kept, since one that has just been new would otherwise move while someone is swiping past it. */
let way = { for: '', ids: [] as string[] };
function around(s: Snapshot, by: number): string {
  const now = onNow(s), only = onlyLoved(), drawn = theme.scenes.map(x => x.id), all = ring(s.scenes, drawn, now.time, theme.id), whole = [...new Set([...all, ...s.scenes.photos.map(p => p.id), ...drawn])].filter(id => !s.scenes.off.includes(id)), hearts = only ? loved().filter(id => whole.includes(id)) : [];
  const key = JSON.stringify([theme.id, now.time, now.turn, hearts, all]);
  if (way.for !== key || !way.ids.includes(now.id)) way = { for: key, ids: only ? trail(hearts, now.id, []) : trail(all, now.id, freshNow(unmet(s), now.time, theme.id)) };
  return beside(way.ids, now.id, by);
}
/** The ones on either side, fetched before they are asked for. */
function ahead(): void {
  const s = current(); if (!s || !navigator.onLine || app.offline) return;
  for (const by of [1, -1, 2]) { const id = around(s, by); if (s.scenes.photos.some(p => p.id === id)) void picture(id, true); }
}
let soon = 0;
/** Called whenever a picture has gone up. */
export const settled = (): void => { clearTimeout(soon); soon = window.setTimeout(ahead, 1500); const s = current(), id = s && onNow(s).id; if (s && id && ready(id)) meet(s, id); };

const bar = document.createElement('div'); bar.className = 'which'; bar.dataset.kept = '';
let going = 0, fresh = '';
/** Says which picture this is, with a heart to keep it and a way to all the others. It comes with a swipe or a tap on the picture, and goes by itself. */
export function showBar(): void {
  const s = current(); if (!s || !box.parentElement) return;
  const { id } = onNow(s), name = pictureName(s, id); if (unmet(s).some(p => p.id === id)) fresh = id;
  const held = bar.querySelector('.heart') === document.activeElement;
  bar.innerHTML = html`<p role="status">${fresh === id && html`<b class="new">New</b>`}<span>${name}</span></p>${heart(id, loved().includes(id), name)}<button type="button" class="round" data-do="gallery" aria-label="Pick a picture">${icon('ui-picture')}</button>`.text;
  if (bar.parentElement !== box.parentElement) box.parentElement.append(bar);
  if (held) bar.querySelector<HTMLElement>('.heart')?.focus({ preventScroll: true });
  bar.classList.remove('going'); clearTimeout(going); going = window.setTimeout(() => { bar.classList.add('going'); going = window.setTimeout(() => bar.remove(), 300); }, 6000);
}
let waiting = 0, tapped = -8001;
/** A tap on the picture. One on its own brings the bar, after a moment. Several are someone playing, so it goes, and stays away: otherwise it would come up right under a finger, and the next tap would open something.
 * at: when, in milliseconds. still: nothing in the picture moves, so there is nothing to wait for. */
export function tapBar(at: number, still: boolean): void {
  const again = at - tapped < 8000; tapped = at; clearTimeout(waiting); if (still) { showBar(); return; }
  if (!again) waiting = window.setTimeout(() => { if (document.querySelector('dialog[open]')) return; showBar(); bar.style.pointerEvents = 'none'; window.setTimeout(() => { bar.style.pointerEvents = ''; }, 350); }, 1100);
  else if (bar.isConnected && !bar.contains(document.activeElement)) { clearTimeout(going); bar.classList.add('going'); going = window.setTimeout(() => bar.remove(), 300); }
}
/** After a heart has been given or taken back somewhere else. */
export const freshenBar = (): void => { if (bar.isConnected) showBar(); };
/** Puts one up by hand. Nothing changes until it is certain that the picture is on this phone. */
export async function putUp(id: string): Promise<boolean> {
  const s = current(); if (!s) return false;
  if (s.scenes.photos.some(p => p.id === id) && !await picture(id, true)) return false;
  if (unmet(s).some(p => p.id === id)) fresh = id;
  save('swiped', { id, theme: theme.id, turn: onNow(s).turn, at: Date.now() }); app.repaint(); return true;
}

/** The words step back while the picture under them moves. */
const words = (clear: number) => { for (const e of box.parentElement?.querySelectorAll<HTMLElement>('.saying, .countdown') ?? []) e.style.opacity = clear < 1 ? String(clear) : ''; };
const place = (el: HTMLElement, x: number) => { el.style.translate = `${x}px`; };
function follow(d: Drag): void {
  const { s, from } = d; if (!s || !from) return;
  const by = d.dx < 0 ? 1 : -1, wide = box.clientWidth;
  if (d.side?.by !== by) { d.side?.layer.remove(); const id = around(s, by); d.side = id === onNow(s).id ? undefined : { ...build(s, id), by }; if (d.side) box.prepend(d.side.layer); }
  const x = d.side ? d.dx : d.dx * 0.2; place(from, x); if (d.side) place(d.side.layer, x + by * wide);
  words(Math.max(0, 1 - Math.abs(x) / wide * 1.8));
}

function letGo(d: Drag, go: boolean): void {
  const { s, from, side } = d; if (!s || !from) return;
  const wide = box.clientWidth, moving = [from, ...(side ? [side.layer] : [])], end = go && side ? -side.by * wide : 0, now = [d.dx, d.dx + (side?.by ?? 0) * wide], to = [end, end + (side?.by ?? 0) * wide];
  const runs = moving.map((el, i) => el.animate([{ translate: `${now[i]}px` }, { translate: `${to[i]}px` }], { duration: calm.matches ? 0 : 280, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', fill: 'forwards' }));
  const done = ending = () => { if (ending !== done) return; ending = null; for (const r of runs) r.cancel(); for (const el of moving) el.style.translate = ''; (go ? from : side?.layer)?.remove(); };
  void Promise.all(runs.map(r => r.finished)).then(done, () => {});
  words(1);
  if (!go || !side) { if (go) showBar(); return; }
  const before = recall('swiped');
  save('swiped', { id: side.id, theme: theme.id, turn: onNow(s).turn, at: Date.now() }); take(side); app.repaint(); showBar(); settled();
  if (!calm.matches) box.parentElement?.querySelector('.saying')?.animate([{ opacity: 0 }, { opacity: 1 }], 500);
  // Never seen on this phone, and there's no connection to fetch it: back to the one before.
  void side.ready.then(ok => { if (ok) meet(s, side.id); else if (recall<{ id: string }>('swiped')?.id === side.id) { save('swiped', before); bar.remove(); app.repaint(); missing(); } });
}

/** Puts everything back when a finger's lifting was never heard of, which can happen past the edge of the screen. */
const giveUp = () => { const d = drag; drag = null; if (d) letGo(d, false); };

/** absent: called when the next picture can't be fetched just now. */
export function startSwiping(absent: () => void): void {
  missing = absent; onPair.push(() => save('swiped', null));
  document.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button || !document.elementFromPoint(e.clientX, e.clientY)?.closest('.home-top, .page-top')) return; // where the finger is: a phone may take a touch just above a button for the button's
    ending?.(); giveUp(); drag = { finger: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, trail: [] };
  });
  document.addEventListener('pointermove', e => {
    const d = drag; if (!d || e.pointerId !== d.finger) return; if (!e.buttons) { giveUp(); return; }
    const x = e.clientX - d.x, y = e.clientY - d.y;
    if (!d.s) {
      if (Math.abs(y) > START && Math.abs(y) >= Math.abs(x)) { drag = null; return; } // scrolling the page
      const s = current(), from = onTop(); if (Math.abs(x) < START || !s || !from) return;
      for (const el of [...box.children]) if (el !== from) el.remove(); // one that was still fading away
      d.s = s; d.from = from; d.x += Math.sign(x) * START;
    }
    if (d.from !== onTop()) { d.side?.layer.remove(); words(1); drag = null; return; } // the picture changed by itself in the meantime
    moved = e.timeStamp; d.dx = e.clientX - d.x; d.trail = [...d.trail.filter(([, at]) => e.timeStamp - at < 100), [e.clientX, e.timeStamp]]; follow(d);
  });
  const up = (e: PointerEvent) => {
    const d = drag; if (!d || e.pointerId !== d.finger) return;
    drag = null; if (!d.s) return; moved = e.timeStamp;
    const [x, at] = d.trail[0] ?? [e.clientX, e.timeStamp], by = d.side?.by ?? 1, speed = -by * (e.clientX - x) / Math.max(16, e.timeStamp - at), far = Math.abs(d.dx) / box.clientWidth;
    letGo(d, e.type === 'pointerup' && speed > -FLICK && (far > 0.25 || (speed > FLICK && far > 0.04)));
  };
  document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
  document.addEventListener('click', e => { giveUp(); if (e.timeStamp - moved < 120) { moved = -1000; e.stopPropagation(); e.preventDefault(); } }, true); // the end of a swipe is not a tap on what is under it
}
