// Settings, Look, "Pictures at the top": the shared pool, one picture up close, and adding photos.
import settings from '../settings.json' with { type: 'json' };
import type { Light, PictureSet, ScenePhoto, Snapshot, When } from '../core/types.ts';
import { belongs, ownLights, TRIPS } from '../core/scene.ts';
import { hill, onNow, pairFile, sceneFile } from './backdrop.ts';
import { choice, other, toggle } from './bits.ts';
import { html, type Safe } from './html.ts';
import { randomId } from './api.ts';
import { frame, open, type Framed, type Look } from './photo.ts';
import { app } from './state.ts';
import { icon, lookName as look, theme } from './theme.ts';
import type { Sheet } from './sheets.ts';

const WHEN: Record<When, string> = { day: 'Daytime', night: 'Evenings', any: 'Any time' };
const LIGHTS: Record<Light, string> = { dawn: 'At dawn', day: 'By day', dusk: 'At dusk', night: 'At night' }, ORDER = Object.keys(LIGHTS) as Light[];
const lookName = (id: string) => look(id).name;
const ourPose = (s: Snapshot, p: { when: When; set?: PictureSet }) => pairFile(s.prefs, p.set?.light ?? (p.when === 'night' ? 'dusk' : 'day'));
export const adding: { files: File[]; at: number; look: Look; when?: When; made?: Framed; set?: PictureSet; img?: HTMLImageElement; working: boolean; sent: number; once: string; problem?: string } =
  { files: [], at: 0, look: { painted: true, part: 'middle' }, working: false, sent: 0, once: '' };

const tile = (id: string, name: string, inside: Safe, off: boolean, now: boolean) =>
  html`<button type="button" class="scene-tile ${off ? 'off' : ''}" data-do="scene" data-v="${id}">${inside}<span><b>${name}</b>${off ? html`<small>Off</small>` : now && html`<small>On now</small>`}</span></button>`;

export function poolSheet(s: Snapshot): Sheet {
  const drawn = theme.scenes, off = new Set(s.scenes.off), on = onNow(s).id, room = settings.scenes.most - s.scenes.photos.length;
  const up = s.scenes.photos.filter(p => !off.has(p.id)), rest = s.scenes.photos.filter(p => off.has(p.id)), own = up.filter(p => !p.set), sets = up.filter(p => p.set).sort((a, b) => ORDER.indexOf(a.set!.light) - ORDER.indexOf(b.set!.light)), rests = ownLights(s.scenes, theme.id).length;
  const tiles = (list: ScenePhoto[], name: (p: ScenePhoto) => string) => html`<div class="scene-tiles">${list.map(p => tile(p.id, name(p), html`<span class="picture" data-picture="${p.id}" data-keep="1"></span>`, off.has(p.id), p.id === on))}</div>`;
  const named = (p: ScenePhoto) => (p.set ? `${lookName(p.set.look)}, ${LIGHTS[p.set.light].toLowerCase()}` : WHEN[p.when]), here = sets.filter(p => p.set!.look === theme.id), elsewhere = sets.filter(p => p.set!.look !== theme.id);
  return {
    title: 'Pictures at the top',
    body: html`<p class="sub">They change five times a day with the light outside, from the theme you've picked. Swipe the picture on Home to see another one, just on your phone. The list below is shared, so a change here shows on both.</p>
      ${room > 0 ? html`<label class="file-button">${icon('ui-picture')}<span>Add your own photos</span><input type="file" accept="image/*" multiple data-file="scenes"></label>`
        : html`<p class="hint">That's ${settings.scenes.most} photos, which is all that fits. Take one out to add another.</p>`}
      ${own.length > 0 && html`<h3>${lookName(TRIPS)}</h3>${tiles(own, p => WHEN[p.when])}`}
      ${here.length > 0 && html`<h3>${lookName(theme.id)}</h3>${tiles(here, p => LIGHTS[p.set!.light])}`}
      <h3>Drawn</h3>${rests > 0 && html`<p class="hint">${rests === 4 ? "These rest while the theme's own pictures are on." : "These rest at the times when the theme has its own picture."}</p>`}<div class="scene-tiles">${drawn.map(d => tile(d.id, d.name, html`<picture><source srcset="${sceneFile(d.id, 'night')}" media="(prefers-color-scheme: dark)"><img class="picture" src="${sceneFile(d.id, 'day')}" alt=""></picture>`, off.has(d.id), d.id === on))}</div>
      ${elsewhere.length > 0 && html`<h3>In the other themes</h3>${tiles(elsewhere, named)}`}
      ${rest.length > 0 && html`<h3>Switched off</h3>${tiles(rest, named)}`}`,
  };
}

export function sceneSheet(s: Snapshot, id: string): Sheet {
  const p = s.scenes.photos.find(x => x.id === id), d = theme.scenes.find(x => x.id === id), on = !s.scenes.off.includes(id);
  const back = html`<button class="back" data-do="scenes">${icon('ui-left')}All pictures</button>`;
  if (!p && !d) return { title: 'Picture', body: html`${back}<p class="nothing">That one isn't there any more.</p>` };
  return {
    title: d ? d.name : p!.set ? `${lookName(p!.set.look)}, ${LIGHTS[p!.set.light].toLowerCase()}` : 'Your photo',
    body: html`${back}
      ${p ? html`<div class="framed"><span class="picture" data-picture="${p.id}" data-keep="1"></span>${!p.solo && html`${hill(p.ground)}<img class="pair" src="${ourPose(s, p)}" alt="">`}</div>`
        : html`<div class="scene-tiles">${(['dawn', 'day', 'dusk', 'night'] as Light[]).map(l => html`<img class="picture" src="${sceneFile(id, l)}" alt="${d!.name}, ${l}">`)}</div>`}
      ${toggle('scene-show', `${id}|${on ? '' : '1'}`, 'Use this one', on)}
      ${p && html`${!p.set && toggle('scene-solo', `${id}|${p.solo ? '' : '1'}`, 'Hide our characters on this picture', !!p.solo)}${p.set ? html`<p class="hint">${LIGHTS[p.set.light]}, and only with the ${lookName(p.set.look)} theme.</p>` : html`<h3>When it shows</h3><div class="choices">${(Object.keys(WHEN) as When[]).map(w => choice('scene-when', `${id}|${w}`, WHEN[w], p.when === w))}</div>`}
        <h3>Words on this picture</h3><label class="field"><span>A few words</span><input name="scene-words" maxlength="${settings.scenes.words}" value="${app.forms['scene-words'] ?? p.words ?? ''}" placeholder="Leave empty and WW picks some" autocomplete="off"></label>
        <label class="field"><span>What they mean, if they're in another language</span><input name="scene-means" maxlength="${settings.scenes.words}" value="${app.forms['scene-means'] ?? p.means ?? ''}" autocomplete="off"></label><button class="small-button" data-do="scene-words" data-v="${id}">Save the words</button>
        ${p.owner !== s.me && html`<p class="hint">${s.people[other(s.me)].name} added this one, so only they can delete it. You can switch it off.</p>`}`}`,
    ...(p?.owner === s.me && { foot: html`<button class="plain-button" data-do="scene-remove" data-v="${id}">${icon('ui-trash')}Delete</button><button class="main-button" data-do="scenes">Done</button>` }),
  };
}

export function addingSheet(s: Snapshot): Sheet {
  const { files, at, look, made, problem, set } = adding, left = files.length - at;
  return {
    title: files.length > 1 ? `Photo ${at + 1} of ${files.length}` : 'Your photo',
    body: html`<div class="framed">${made ? html`<img class="picture" src="${made.data}" alt="How it will look">${hill(made.ground)}<img class="pair" src="${ourPose(s, { when: adding.when ?? made.when, set })}" alt="">` : html`<p class="nothing">${problem ?? 'Getting it ready...'}</p>`}</div>
      ${adding.sent ? html`<p class="hint">You can close this and carry on. They keep saving while WW is open.</p>` : set ? html`<p class="hint">This one goes with the ${lookName(set.look)} theme, ${LIGHTS[set.light].toLowerCase()}. It takes the place of the drawn pictures then.</p>` : html`<h3>Finish</h3><div class="segments">${choice('look-painted', '1', 'Painted', look.painted, 'segment')}${choice('look-painted', '', 'As taken', !look.painted, 'segment')}</div>
      <h3>Which part shows</h3><div class="segments">${(['top', 'middle', 'bottom'] as const).map(p => choice('look-part', p, p[0]!.toUpperCase() + p.slice(1), look.part === p, 'segment'))}</div>
      <h3>When it shows</h3><div class="choices">${(Object.keys(WHEN) as When[]).map(w => choice('look-when', w, WHEN[w], (adding.when ?? made?.when) === w))}</div>`}
      ${!adding.sent && html`<p class="hint">Only you and ${s.people[other(s.me)].name} can see it. Its location and other hidden details are removed first.</p>`}`,
    foot: adding.sent ? html`<button class="main-button" disabled>${files.length > 1 ? `Adding ${adding.sent} of ${files.length}...` : 'Adding...'}</button>`
      : html`${files.length > 1 && html`<button class="plain-button" data-do="photo-skip">Skip</button>`}${left > 1 && html`<button class="plain-button" data-do="photo-all" ${made ? '' : 'disabled'}>Add all ${left}</button>`}<button class="main-button" data-do="photo-add" ${made ? '' : 'disabled'}>Add</button>`,
  };
}

const pause = () => new Promise(f => setTimeout(f, 30)); // lets the screen say what is happening before the heavy part starts
export async function develop(fresh = false): Promise<void> {
  const file = adding.files[adding.at]; if (!file) return;
  if (fresh) {
    adding.img = adding.when = undefined;
    const set = belongs(await file.slice(0, 4096).text(), file.name, theme.all.map(t => t.id)); if (file !== adding.files[adding.at]) return;
    adding.set = set; if (set) adding.when = set.light === 'dawn' || set.light === 'day' ? 'day' : 'night';
  }
  adding.made = undefined; adding.problem = undefined; adding.working = true; adding.once = randomId(); app.repaint(); await pause();
  const img = adding.img ?? await open(file);
  if (file !== adding.files[adding.at]) return;
  adding.working = false;
  if (img) { adding.img = img; adding.made = frame(img, adding.set ? { painted: false, part: 'middle' } : adding.look); } else adding.problem = "That file doesn't look like a picture this phone can open.";
  app.repaint();
}
export const upload = (): Pick<ScenePhoto, 'when' | 'ink' | 'ground' | 'sky' | 'set'> & { id: string; upload: string } | null => {
  const m = adding.made; return m ? { id: adding.once, upload: m.data, when: adding.when ?? m.when, ink: m.ink, ground: m.ground, sky: m.sky, ...(adding.set && { set: adding.set }) } : null;
};
