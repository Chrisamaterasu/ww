// Swiping the picture at the top, left for the next one and right for the one before. The picture follows the finger, with its neighbour coming in beside it.
// It changes this phone only, and only for a while (see onNow): after that the pictures go back to taking turns.
import type { Snapshot } from '../core/types.ts';
import { beside, ring, TRIPS } from '../core/scene.ts';
import { box, build, onNow, onTop, take, type Made } from './backdrop.ts';
import { picture } from './pictures.ts';
import { app, current, onPair, recall, save } from './state.ts';
import { lookName, theme } from './theme.ts';

const START = 10, FLICK = 0.3, calm = matchMedia('(prefers-reduced-motion: reduce)');
interface Drag { finger: number; x: number; y: number; dx: number; trail: [x: number, at: number][]; s?: Snapshot; from?: HTMLElement; side?: Made & { by: 1 | -1 } }
let drag: Drag | null = null, ending: (() => void) | null = null, moved = -1000, missing = () => {};

const around = (s: Snapshot, by: number): string => { const now = onNow(s); return beside(ring(s.scenes, theme.scenes.map(x => x.id), now.time, theme.id), now.id, by); };
/** The ones on either side, fetched before they are asked for. */
function ahead(): void {
  const s = current(); if (!s || !navigator.onLine || app.offline) return;
  for (const by of [1, -1, 2]) { const id = around(s, by); if (s.scenes.photos.some(p => p.id === id)) void picture(id, true); }
}
let soon = 0;
/** Called whenever a picture has gone up. */
export const settled = (): void => { clearTimeout(soon); soon = window.setTimeout(ahead, 1500); };

/** Says which picture this is, for a moment, since a swipe can lead to another theme's. */
function name(s: Snapshot): void {
  const { photo, id } = onNow(s), when = { dawn: 'at dawn', day: 'by day', dusk: 'at dusk', night: 'at night' }, say = document.createElement('p');
  say.className = 'which'; say.dataset.kept = ''; say.setAttribute('role', 'status');
  say.textContent = !photo ? theme.scenes.find(x => x.id === id)?.name ?? '' : photo.set ? `${lookName(photo.set.look).name}, ${when[photo.set.light]}` : lookName(TRIPS).name;
  document.querySelector('.which')?.remove(); box.parentElement?.append(say); setTimeout(() => say.remove(), 2200);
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
  if (!go || !side) return;
  const before = recall('swiped');
  save('swiped', { id: side.id, theme: theme.id, turn: onNow(s).turn, at: Date.now() }); take(side); app.repaint(); name(s); settled();
  if (!calm.matches) box.parentElement?.querySelector('.saying')?.animate([{ opacity: 0 }, { opacity: 1 }], 500);
  // Never seen on this phone, and there's no connection to fetch it: back to the one before.
  void side.ready.then(ok => { if (!ok && recall<{ id: string }>('swiped')?.id === side.id) { save('swiped', before); app.repaint(); missing(); } });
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
