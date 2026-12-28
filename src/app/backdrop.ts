// The picture behind the countdown. It lives outside the normal redrawing, so it never flickers when something else changes.
import type { Light, Prefs, ScenePhoto, Snapshot } from '../core/types.ts';
import { melbourne } from '../core/dates.ts';
import { choose, moment, outfit } from '../core/scene.ts';
import { html, type Safe } from './html.ts';
import { picture } from './pictures.ts';
import { shadeWords } from './shade.ts';
import { follow, seenTone } from './tone.ts';
import { at, justPicked, mixing, theme } from './theme.ts';

/** For photos: a paper hill in the photo's own colour, for the two of them to stand on. */
export const hill = (colour: string): Safe => html`<svg class="hill" viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true"><path fill="${colour}" opacity=".55" d="M0 74C160 34 330 92 520 66S830 8 1000 46V200H0Z"/><path fill="${colour}" d="M0 112C190 76 350 128 560 104S850 52 1000 84V200H0Z"/></svg>`;
type Now = { light: Light; pair: string };
/** The two of them, drawn the way this person has chosen. */
export const pairFile = ({ couple, hair, wears }: Prefs, pose: Light | 'party') => at(`pair/${couple}-${hair}-${wears}-${pose}.svg`);
export const sceneFile = (id: string, light: Light) => at(`scenes/${id}-${light}.svg`);
const pale = (light: Light) => light === 'dusk' || light === 'night';

const box = document.createElement('div'); box.className = 'backdrop'; box.dataset.kept = ''; box.setAttribute('aria-hidden', 'true');
let wanted = '', showing = '', ink = 'dark', sky = '', retry = 0;

async function put(key: string, src: string, { light, pair: them }: Now, photo?: ScenePhoto): Promise<void> {
  const layer = document.createElement('div'); layer.className = 'layer';
  layer.innerHTML = html`<img class="view" alt="" draggable="false"><canvas class="shade" width="1" height="1"></canvas>${photo && !photo.solo && hill(photo.ground)}${!photo?.solo && html`<img class="pair" src="${them}" alt="" draggable="false">`}`.text;
  const view = layer.querySelector<HTMLImageElement>('.view'), pair = layer.querySelector<HTMLImageElement>('.pair'); if (view) view.src = src;
  await Promise.all([view?.decode(), pair?.decode()].filter(Boolean)).catch(() => {});
  if (key !== wanted && showing) return; // something newer is already on its way
  const old = [...box.children]; showing = key;
  ink = layer.dataset.ink = photo ? photo.ink : pale(light) ? 'light' : 'dark'; sky = photo ? photo.sky : theme.skies[light];
  if (old.length) layer.classList.add('fresh');
  shadeWords(box, layer); box.append(layer); tint();
  if (view?.naturalWidth && !(key.endsWith(' waiting') && seenTone())) follow(view); // a stand-in shown for a moment doesn't change the colours
  setTimeout(() => { for (const o of old) o.remove(); }, 900);
}

function tint(): void {
  if (box.parentElement) box.parentElement.dataset.ink = ink;
  if (sky) for (const m of document.querySelectorAll('meta[name="theme-color"]')) m.setAttribute('content', sky);
}

/** A new title, a turned phone or a letter style that has just arrived all move the words. */
const reshade = () => { const top = box.lastElementChild as HTMLElement | null; if (top) shadeWords(box, top); };
addEventListener('resize', reshade); void document.fonts?.ready.then(reshade);

/** What is on now, on this phone: a photo from the shared list, or a drawn one by its name. */
export function onNow(s: Snapshot): { id: string; light: Light; turn: number; pose: Light; photo?: ScenePhoto } {
  const now = moment(Date.now()), id = choose(s.scenes, theme.scenes.map(x => x.id), now, theme.id, mixing() && !justPicked());
  return { ...now, id, photo: s.scenes.photos.find(p => p.id === id) };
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
  tint(); ahead(s.prefs);
  const plain = onNow(s), { id, photo } = plain, now = { ...plain, pair: pairFile(s.prefs, outfit(plain.pose, s.countdown?.date, melbourne(Date.now()).date)) }, drawn = theme.scenes.map(x => x.id);
  const key = [theme.id, id, now.light, photo?.solo ? 'solo' : now.pair].join(' '), spare = drawn[now.turn % drawn.length]!;
  if (key === wanted && !(retry && Date.now() > retry)) { reshade(); return; }
  wanted = key; retry = 0;
  if (!photo) { void put(key, sceneFile(id, now.light), now); return; }
  void picture(id, true).then(data => {
    if (key !== wanted) return;
    if (data) return put(key, data, now, photo);
    retry = Date.now() + 60_000; // offline and never seen: a drawn one stands in, and it tries again later
    return put(key, sceneFile(spare, now.light), now);
  });
  if (!showing) void put(`${key} waiting`, sceneFile(spare, now.light), now);
}

/** Tapping the picture makes the two of them hop. No reason. */
export function hop(calm: boolean): void {
  if (!calm) box.querySelector('.layer:last-child .pair')?.animate([{ translate: '0 0' }, { translate: '0 -14%', rotate: '-2deg' }, { translate: '0 0' }, { translate: '0 -6%', rotate: '1.5deg' }, { translate: '0 0' }], { duration: 620, easing: 'ease-out' });
}
