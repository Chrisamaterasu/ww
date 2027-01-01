// The picture behind the countdown. It lives outside the normal redrawing, so it never flickers when something else changes.
import type { Light, Prefs, ScenePhoto, Snapshot } from '../core/types.ts';
import { melbourne } from '../core/dates.ts';
import { choose, chooseLoved, moment, outfit } from '../core/scene.ts';
import { aim, crop, shift } from './crop.ts';
import { html, type Safe } from './html.ts';
import settings from '../settings.json' with { type: 'json' };
import { DRAWN } from './living/drawn.ts';
import { calm, doze, enliven, startLiving, wake, type Moving } from './living/living.ts';
import { loved, onlyLoved } from './loved.ts';
import { picture } from './pictures.ts';
import { shadeWords } from './shade.ts';
import { recall } from './state.ts';
import { follow, seenTone } from './tone.ts';
import { at, justPicked, mixing, theme } from './theme.ts';

/** For photos: a paper hill in the photo's own colour, for the two of them to stand on. */
export const hill = (colour: string): Safe => html`<svg class="hill" viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true"><path fill="${colour}" opacity=".55" d="M0 74C160 34 330 92 520 66S830 8 1000 46V200H0Z"/><path fill="${colour}" d="M0 112C190 76 350 128 560 104S850 52 1000 84V200H0Z"/></svg>`;
type Now = { light: Light; pair: string; photo?: ScenePhoto };
/** The two of them, drawn the way this person has chosen. */
export const pairFile = ({ couple, hair, wears }: Prefs, pose: Light | 'party') => at(`pair/${couple}-${hair}-${wears}-${pose}.svg`);
export const sceneFile = (id: string, light: Light) => at(`scenes/${id}-${light}.svg`);
const pale = (light: Light) => light === 'dusk' || light === 'night';

export const box = document.createElement('div'); box.className = 'backdrop'; box.dataset.kept = ''; box.setAttribute('aria-hidden', 'true');
startLiving(box);
let wanted = '', showing = '', ink = 'dark', sky = '', retry = 0, top: HTMLElement | null = null, settled = () => {};
/** The picture that is up now, or the one coming in when it is being changed. */
export const onTop = () => top;
/** f: called whenever a different picture has gone up. */
export const whenUp = (f: () => void): void => { settled = f; };

function make({ light, pair: them }: Now, photo?: ScenePhoto): HTMLElement {
  const layer = document.createElement('div'); layer.className = 'layer';
  layer.innerHTML = html`<img class="view" alt="" draggable="false"><canvas class="shade" width="1" height="1"></canvas>${photo && !photo.solo && hill(photo.ground)}${!photo?.solo && html`<img class="pair" src="${them}" alt="" draggable="false">`}`.text;
  layer.dataset.ink = photo ? photo.ink : pale(light) ? 'light' : 'dark'; layer.dataset.sky = photo ? photo.sky : theme.skies[light];
  const { mid, high } = aim(photo); layer.dataset.mid = String(mid); layer.dataset.high = String(high); frame(layer); return layer;
}

/** The picture at its full height, and how little of that is left when the page is scrolled: a strip with the buttons on it. */
const size = { wide: 0, full: 0, strip: 0 };
function measure(): void {
  const head = box.parentElement, line = head?.querySelector<HTMLElement>('.top-line'); if (!head) return;
  Object.assign(size, { wide: box.clientWidth, full: box.clientHeight, strip: line && head.matches('.home-top') ? Math.min(box.clientHeight, line.offsetTop * 2 + line.offsetHeight - (parseFloat(getComputedStyle(head).getPropertyValue('--safe-top')) || 0)) : box.clientHeight });
}
/** Shows the right part of one picture, for how far down the page is. */
function frame(layer: HTMLElement): void {
  const { wide, full, strip } = size; if (!wide || !full) return;
  const mid = +layer.dataset.mid!, up = Math.max(0, Math.min(scrollY, full - strip)), { k, x: left, y: top } = crop(wide, full, mid), { width, height } = settings.scenes;
  Object.assign(viewOf(layer).style, { left: `${left}px`, top: `${top}px`, width: `${width * k}px`, height: `${height * k}px` }); // all of it is there, past the edges too, for when it zooms out
  if (!up) { layer.style.transform = ''; return; }
  const { x, y, scale } = shift(wide, full, full - up, mid, +layer.dataset.high!); layer.style.transform = calm.matches ? `translateY(${-up / 2}px)` : `translate(${x}px, ${y}px) scale(${scale})`;
}
/** The picture draws in as the page is scrolled, and is there in full again at the top. Nothing on the page moves for it: the top is only covered up. */
export function shrink(): void {
  const head = box.parentElement; if (!head) return;
  const up = Math.max(0, Math.min(scrollY, size.full - size.strip)), gone = size.full > size.strip ? up / (size.full - size.strip) : 0;
  head.style.setProperty('--up', `${up}px`); head.style.setProperty('--gone', String(Math.round(gone * 1000) / 1000)); head.classList.toggle('drawn-in', gone > 0.45);
  for (const layer of box.children) frame(layer as HTMLElement); doze(gone > 0.8);
}
let drawing = 0;
addEventListener('scroll', () => { drawing ||= requestAnimationFrame(() => { drawing = 0; shrink(); }); }, { passive: true });
const viewOf = (layer: HTMLElement) => layer.querySelector<HTMLImageElement>('.view')!;
async function develop(layer: HTMLElement, src: string): Promise<void> {
  const view = viewOf(layer), pair = layer.querySelector<HTMLImageElement>('.pair'); view.src = src;
  await Promise.all([view.decode(), pair?.decode()].filter(Boolean)).catch(() => {});
}
/** Puts the buttons, the words and the phone's own bar in step with this picture. */
function wear(layer: HTMLElement): void { top = layer; ink = layer.dataset.ink!; sky = layer.dataset.sky!; tint(); }

/** What is known about a picture beforehand. In a family photo that nobody has described, only the air moves: a blue shirt could be taken for water. */
const moving = (key: string, id: string, party: boolean, photo?: ScenePhoto): Moving => ({ key, party, live: photo ? photo.live ?? { still: ['water', 'lights'] } : DRAWN[id] ?? {} });

async function put(key: string, src: string, now: Now, what: Moving): Promise<void> {
  const layer = make(now, now.photo), view = viewOf(layer); await develop(layer, src);
  if (key !== wanted && showing) return; // something newer is already on its way
  const old = [...box.children]; showing = key;
  if (old.length) layer.classList.add('fresh');
  box.append(layer); frame(layer); shadeWords(box, layer); wear(layer); enliven(layer, what); settled();
  if (view.naturalWidth && !(key.endsWith(' waiting') && seenTone())) follow(view); // a stand-in shown for a moment doesn't change the colours
  setTimeout(() => { for (const o of old) o.remove(); }, 900);
}

function tint(): void {
  if (box.parentElement) box.parentElement.dataset.ink = ink;
  if (sky) for (const m of document.querySelectorAll('meta[name="theme-color"]')) m.setAttribute('content', sky);
}

/** A new title, a turned phone or a letter style that has just arrived all move the words. */
const reshade = () => { measure(); shrink(); if (top && !scrollY) shadeWords(box, top); wake(); };
addEventListener('resize', reshade); void document.fonts?.ready.then(reshade);

const HOLD = 2 * 60 * 60_000;
/** One this person has swiped to. It stays until the pictures would have changed anyway, and for two hours at least. */
function swiped(s: Snapshot, turn: number): string | undefined {
  const h = recall<{ id: string; theme: string; turn: number; at: number }>('swiped');
  if (!h || h.theme !== theme.id || (h.turn !== turn && Date.now() - h.at > HOLD) || s.scenes.off.includes(h.id)) return undefined;
  return s.scenes.photos.some(p => p.id === h.id) || drawings(s).includes(h.id) ? h.id : undefined;
}
/** The simple drawings, for when there is nothing painted to show. */
export const drawings = (s: Snapshot): string[] => (s.scenes.photos.some(p => !s.scenes.off.includes(p.id)) ? [] : theme.scenes.map(x => x.id));
/** What would be on by itself, without any swiping. */
export const due = (s: Snapshot): string => { const drawn = drawings(s), now = moment(Date.now()); return (onlyLoved() && chooseLoved(s.scenes, drawn, loved(), now)) || choose(s.scenes, drawn, now, theme.id, mixing() && !justPicked()); };
/** What is on now, on this phone: a photo from the shared list, or a drawn one by its name. light goes with the picture, time with the sky outside. */
export function onNow(s: Snapshot, asked?: string): { id: string; light: Light; time: Light; turn: number; pose: Light; photo?: ScenePhoto } {
  const now = moment(Date.now()), hand = asked ?? swiped(s, now.turn), id = hand ?? due(s), photo = s.scenes.photos.find(p => p.id === id);
  return { ...now, time: now.light, light: ((hand || onlyLoved()) && photo?.set?.light) || now.light, id, photo };
}
type On = ReturnType<typeof onNow>;
const dressed = (s: Snapshot, on: On) => { const pose = outfit(on.pose, s.countdown?.date, melbourne(Date.now()).date), pair = pairFile(s.prefs, pose), party = pose === 'party'; return { ...on, pair, party, key: [theme.id, on.id, on.light, on.photo?.solo ? 'solo' : pair].join(' ') }; };

/** A picture made ready beside the one that is up, for a swipe. ready: false if it couldn't be fetched. */
export interface Made { id: string; key: string; layer: HTMLElement; ready: Promise<boolean>; what: Moving }
export function build(s: Snapshot, id: string): Made {
  const on = dressed(s, onNow(s, id)), { photo, key } = on, layer = make(on, photo), at = Date.now(); layer.style.backgroundColor = layer.dataset.sky!;
  const ready = (photo ? picture(id, true) : Promise.resolve(sceneFile(id, on.light))).then(async data => { if (!data) return false; if (Date.now() - at > 60) viewOf(layer).classList.add('fresh'); await develop(layer, data); return true; });
  return { id, key, layer, ready, what: moving(key, id, on.party, photo) };
}
/** Makes it the one that is up. The colours follow once it has arrived. */
export function take({ key, layer, ready, what }: Made): void {
  wanted = showing = key; retry = 0; wear(layer);
  void ready.then(ok => { if (ok && top === layer) { shadeWords(box, layer); enliven(layer, what); if (viewOf(layer).naturalWidth) follow(viewOf(layer)); } });
}

let ready = '';
/** The rest of the day's drawings of the two of them, fetched ahead so they are there offline. */
function ahead(p: Prefs): void {
  const key = `${p.couple} ${p.hair} ${p.wears}`; if (key === ready || !navigator.onLine) return;
  ready = key; setTimeout(() => { for (const pose of ['dawn', 'day', 'dusk', 'night', 'party'] as const) new Image().src = pairFile(p, pose); }, 2500);
}

/** Called after every redraw and a few times a minute. Does nothing unless the picture should change. */
export function dress(s: Snapshot): void {
  const head = document.querySelector<HTMLElement>('.home-top, .page-top'); if (!head) return;
  if (box.parentElement !== head) head.prepend(box);
  tint(); ahead(s.prefs); measure(); shrink();
  const now = dressed(s, onNow(s)), { id, photo, key, party } = now, drawn = theme.scenes.map(x => x.id), spare = drawn[now.turn % drawn.length]!;
  if (key === wanted && !(retry && Date.now() > retry)) { reshade(); return; }
  wanted = key; retry = 0;
  if (!photo) { void put(key, sceneFile(id, now.light), now, moving(key, id, party)); return; }
  void picture(id, true).then(data => {
    if (key !== wanted) return;
    if (data) return put(key, data, now, moving(key, id, party, photo));
    retry = Date.now() + 60_000; // offline and never seen: a drawn one stands in, and it tries again later
    return put(key, sceneFile(spare, now.light), { ...now, photo: undefined }, moving(`${key} spare`, spare, party));
  });
  // A slow first visit: the drawn one fills in only when the picture is taking its time.
  if (!showing) setTimeout(() => { if (!showing && key === wanted) void put(`${key} waiting`, sceneFile(spare, now.light), { ...now, photo: undefined }, moving(`${key} spare`, spare, party)); }, 1500);
}

/** Tapping the picture makes the two of them hop. No reason. */
export function hop(calm: boolean): void {
  if (!calm) top?.querySelector('.pair')?.animate([{ translate: '0 0' }, { translate: '0 -14%', rotate: '-2deg' }, { translate: '0 0' }, { translate: '0 -6%', rotate: '1.5deg' }, { translate: '0 0' }], { duration: 620, easing: 'ease-out' });
}
