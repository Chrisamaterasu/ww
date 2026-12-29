// "Pick a picture": every picture in small, a group at a time, to put one up with a tap or give it a heart. Only ever about this phone.
import type { Light, ScenePhoto, Snapshot } from '../core/types.ts';
import { TRIPS } from '../core/scene.ts';
import { onNow, sceneFile } from './backdrop.ts';
import { choice, toggle } from './bits.ts';
import { html, type Safe } from './html.ts';
import { loved, onlyLoved, unmet } from './loved.ts';
import type { Sheet } from './sheets.ts';
import { icon, lookName, theme } from './theme.ts';

const WHEN: Record<Light, string> = { dawn: 'at dawn', day: 'by day', dusk: 'at dusk', night: 'at night' }, ORDER = Object.keys(WHEN) as Light[];
/** What a picture is called, wherever one is named: "Zelda, at dusk". */
export const pictureName = (s: Snapshot, id: string): string => {
  const p = s.scenes.photos.find(x => x.id === id);
  return !p ? theme.scenes.find(x => x.id === id)?.name ?? '' : p.set ? `${lookName(p.set.look).name}, ${WHEN[p.set.light]}` : lookName(TRIPS).name;
};
export const heart = (id: string, on: boolean, name: string): Safe =>
  html`<button type="button" class="round heart" data-do="love" data-v="${id}" aria-pressed="${on ? 'true' : 'false'}" aria-label="Favourite: ${name}">${icon(on ? 'ui-heart-on' : 'ui-heart')}</button>`;

/** The group that is showing. Empty until one is picked: then it starts with whatever is most use. */
export const gallery = { group: '' };
interface Group { id: string; name: string; list: string[] }
function groups(s: Snapshot): Group[] {
  const off = new Set(s.scenes.off), up = s.scenes.photos.filter(p => !off.has(p.id)), drawn = theme.scenes.filter(x => !off.has(x.id)).map(x => x.id), have = new Set([...up.map(p => p.id), ...drawn]);
  const ids = (l: ScenePhoto[]) => l.map(p => p.id), timed = (l: ScenePhoto[]) => ids([...l].sort((a, b) => ORDER.indexOf(a.set!.light) - ORDER.indexOf(b.set!.light)));
  const looks = theme.all.map(t => t.id).sort((a, b) => +(b === theme.id) - +(a === theme.id)).map(id => ({ id, name: lookName(id).name, list: id === TRIPS ? ids(up.filter(p => !p.set)) : timed(up.filter(p => p.set?.look === id)) }));
  return [{ id: 'loved', name: 'Favourites', list: loved().filter(id => have.has(id)) }, { id: 'new', name: 'New', list: ids(unmet(s)) }, ...looks, { id: 'drawn', name: 'Drawn', list: drawn }].filter(g => g.list.length > 0);
}

export function gallerySheet(s: Snapshot): Sheet {
  const all = groups(s), show = all.find(g => g.id === gallery.group) ?? all[0], hearts = new Set(loved()), fresh = new Set(unmet(s).map(p => p.id)), on = onNow(s).id;
  /** A picture goes by its own words where it has some, since a theme has several for the same time of day. */
  const tile = (id: string) => {
    const p = s.scenes.photos.find(x => x.id === id), name = pictureName(s, id), title = p?.words || name, own = show!.id === p?.set?.look ? WHEN[p.set.light] : name, under = [title !== name && own, id === on && 'on now'].filter(Boolean).join(', ');
    return html`<div class="pick-tile"><button type="button" class="scene-tile" data-do="pick-scene" data-v="${id}" aria-pressed="${id === on ? 'true' : 'false'}">${p ? html`<span class="picture" data-picture="${id}" data-keep="1"></span>` : html`<img class="picture" src="${sceneFile(id, onNow(s).time)}" alt="">`}<span><b>${title}</b>${under && html`<small>${under[0]!.toUpperCase() + under.slice(1)}</small>`}${fresh.has(id) && id !== on && html`<i class="new">New</i>`}</span></button>${heart(id, hearts.has(id), title)}</div>`;
  };
  return {
    title: 'Pick a picture',
    body: html`<p class="sub">Tap one to put it up for a couple of hours. Tap its heart to keep it in your favourites. Only your phone changes.</p>
      <div class="choices row groups" data-scroll="groups">${all.map(g => choice('gallery-show', g.id, html`${g.id === 'loved' && icon('ui-heart-on')}<span>${g.name}</span><small>${g.list.length}</small>`, g.id === show?.id))}</div>
      ${show?.id === 'loved' && toggle('only-loved', onlyLoved() ? '' : '1', 'Only show my favourites', onlyLoved(), 'They take turns at the top. With just one, it stays up.')}
      ${show && html`<div class="scene-tiles">${show.list.map(tile)}</div>`}`,
  };
}
