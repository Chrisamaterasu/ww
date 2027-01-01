// Which picture sits behind the countdown. It changes five times a day, follows Melbourne's real sunrise and sunset,
// and works out the same answer on both phones, so nothing about it needs sending.
import settings from '../settings.json' with { type: 'json' };
import type { Light, PictureSet, Scenes, ScenePhoto } from './types.ts';
import { addDays, daysBetween, instant, melbourne, minutes } from './dates.ts';

const LAT = -37.81, LONG = 144.96, rad = Math.PI / 180;

/** Minutes after midnight, on a Melbourne clock. Good to a few minutes, which is all a picture needs. */
export function sun(date: string): { rise: number; set: number } {
  const n = daysBetween(`${date.slice(0, 4)}-01-01`, date) + 1, b = (2 * Math.PI * (n - 81)) / 364;
  const wobble = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b), tilt = -23.44 * rad * Math.cos((2 * Math.PI * (n + 10)) / 365);
  const half = Math.acos((Math.sin(-0.833 * rad) - Math.sin(LAT * rad) * Math.sin(tilt)) / (Math.cos(LAT * rad) * Math.cos(tilt))) / rad * 4;
  const ahead = (Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10), 12) - instant(date, '12:00')) / 60_000;
  const noon = 720 - 4 * LONG - wobble + ahead;
  return { rise: Math.round(noon - half), set: Math.round(noon + half) };
}

/** pose: what the two of them are up to. That goes by the clock, since nobody is asleep at six on a dark winter evening. */
export interface Moment { light: Light; turn: number; pose: Light }
/** On the day they've been counting down to, the two of them dress up for it, until bedtime. */
export const outfit = (pose: Light, countdown: string | undefined, today: string): Light | 'party' => (countdown === today && pose !== 'night' ? 'party' : pose);
const LIGHTS: Light[] = ['dawn', 'day', 'day', 'dusk', 'night'];
/** turn counts up by one with every change of picture. The small hours still belong to the night before. */
export function moment(ms: number): Moment {
  const { date, time } = melbourne(ms), t = minutes(time), { rise, set } = sun(date);
  const early = t < rise - 35, part = early ? 4 : t < rise + 70 ? 0 : t < 13 * 60 ? 1 : t < set - 50 ? 2 : t < set + 40 ? 3 : 4;
  const pose = (Object.entries(settings.scenes.poses) as [Light, string][]).filter(([, from]) => time >= from).at(-1)?.[0] ?? 'night';
  return { pose, light: LIGHTS[part]!, turn: daysBetween('2026-01-01', early ? addDays(date, -1) : date) * 5 + part };
}

const suits = (p: ScenePhoto, light: Light, theme: string) => p.set ? p.set.look === theme && p.set.light === light : p.when === 'any' || (p.when === 'day') === (light === 'dawn' || light === 'day');
export const scramble = (text: string) => { let h = 2166136261; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); return (h ^ (h >>> 13)) >>> 0; };

/** A picture made for one look says so in a hidden line near its start, or in its file name: "WW meadow dusk.jpg". */
export function belongs(start: string, name: string, looks: string[]): PictureSet | undefined {
  const m = /WW look=([a-z0-9-]{1,24}) light=(dawn|day|dusk|night)\b/.exec(start) ?? /^WW ([a-z0-9-]{1,24}) (dawn|day|dusk|night)\b/i.exec(name), look = m?.[1]!.toLowerCase();
  return look && looks.includes(look) ? { look, light: m![2]!.toLowerCase() as Light } : undefined;
}
/** The look whose pictures are the shared ones: the two of them on their trips, and any photo either has added. */
export const TRIPS = 'travels';
/** What a look has of its own to show just now. At dawn it can borrow from the day, and at dusk from the night, before it falls back on the drawn ones. */
export function ownNow(scenes: Scenes, theme: string, light: Light): ScenePhoto[] {
  const up = scenes.photos.filter(p => !scenes.off.includes(p.id));
  if (theme === TRIPS) { const all = up.filter(p => !p.set), now = all.filter(p => suits(p, light, theme)); return now.length ? now : all; }
  const at = (l: Light) => up.filter(p => p.set?.look === theme && p.set.light === l), now = at(light);
  return now.length ? now : at(({ dawn: 'day', day: 'dawn', dusk: 'night', night: 'dusk' } as const)[light]);
}
/** The lights for which a look has pictures of its own, switched on. The drawn ones rest at those times. */
export const ownLights = (scenes: Scenes, theme: string): Light[] => [...new Set(scenes.photos.filter(p => p.set?.look === theme && !scenes.off.includes(p.id)).map(p => p.set!.light))];

const ROUND: Light[] = ['dawn', 'day', 'dusk', 'night'];
/** Everything a swipe goes through, in order: the look's own pictures for now, then its other times of day, then all the others that suit now.
 * A look with pictures of its own leaves the drawn ones out, since the two kinds don't sit well side by side. */
export function ring(scenes: Scenes, drawn: string[], light: Light, theme: string): string[] {
  const up = scenes.photos.filter(p => !scenes.off.includes(p.id)), mine = up.filter(p => (theme === TRIPS ? !p.set : p.set?.look === theme));
  const wait = (p: ScenePhoto) => (p.set ? (ROUND.indexOf(p.set.light) - ROUND.indexOf(light) + 4) % 4 : suits(p, light, theme) ? 0 : 1);
  const own = mine.length ? [...mine].sort((x, y) => wait(x) - wait(y)).map(p => p.id) : drawn.filter(id => !scenes.off.includes(id));
  const rest = up.filter(p => !mine.includes(p) && wait(p) === 0).sort((x, y) => +!!x.set - +!!y.set).map(p => p.id);
  return [...own, ...rest];
}
/** The one so many places along, round and round. */
export const beside = (ring: string[], id: string, by: number): string => { const all = ring.includes(id) ? ring : [id, ...ring], n = all.length; return all[(((all.indexOf(id) + by) % n) + n) % n]!; };

/** The ones that suit now out of some that haven't been up yet, the look's own first. */
export const freshNow = (fresh: ScenePhoto[], light: Light, theme: string): string[] => {
  const now = fresh.filter(p => (p.set ? p.set.light === light : suits(p, light, theme))), mine = (p: ScenePhoto) => (theme === TRIPS ? !p.set : p.set?.look === theme);
  return [...now.filter(mine), ...now.filter(p => !mine(p))].map(p => p.id);
};
/** What swiping goes through from the one that is up: the new ones, then the rest of the ring from there. Going the other way leads to the one before it, as ever. */
export function trail(ring: string[], now: string, fresh: string[]): string[] {
  const i = ring.indexOf(now), rest = [...ring.slice(i + 1), ...ring.slice(0, Math.max(i, 0))], first = fresh.filter(id => id !== now);
  return [now, ...first, ...rest.filter(id => !first.includes(id))];
}
/** The one that is up when someone has asked for their favourites only. Those that go with the light take turns, or all of them when none does. */
export function chooseLoved(scenes: Scenes, drawn: string[], loved: string[], now: Pick<Moment, 'light' | 'turn'>): string | undefined {
  const list = loved.filter(id => !scenes.off.includes(id)).flatMap((id): ScenePhoto[] => {
    const p = scenes.photos.find(x => x.id === id); if (!p) return drawn.includes(id) ? [{ id, owner: 'a', when: 'any', ink: 'dark', ground: '', sky: '' }] : [];
    const { set, ...plain } = p; return [set ? { ...plain, when: set.light === 'dawn' || set.light === 'day' ? 'day' : 'night' } : plain];
  });
  if (!list.length) return undefined;
  return choose({ off: [], photos: list.some(p => suits(p, now.light, '')) ? list : list.map(p => ({ ...p, when: 'any' as const })) }, [], now);
}

/** Goes through everything that suits the light before starting again in a new order, and avoids showing the same one twice in a row.
 * A look shows its own pictures only. With mix on, the shared ones come in between: when there are more of those, the two kinds take turns, so the look someone picked is still seen. */
export function choose(scenes: Scenes, drawn: string[], { light, turn }: Pick<Moment, 'light' | 'turn'>, theme = '', mix = true, look = 12): string {
  const off = new Set(scenes.off), shared = mix && theme !== TRIPS ? scenes.photos.filter(p => !p.set && !off.has(p.id) && suits(p, light, theme)).map(p => p.id) : [], made = ownNow(scenes, theme, light).map(p => p.id);
  const own = made.length ? made : drawn.filter(id => !off.has(id)), split = own.length > 0 && shared.length > own.length;
  const all = split ? (turn % 2 ? shared : own) : [...shared, ...own], pool = all.length ? all : drawn.length ? drawn : scenes.photos.filter(p => !off.has(p.id)).map(p => p.id), nth = split ? Math.floor(turn / 2) : turn; // with everything switched off, there is still a picture
  // Two of them simply take turns. With more, a new round never starts with the one that ended the last.
  const shuffled = (round: number) => [...pool].sort((x, y) => scramble(x + round) - scramble(y + round) || (x < y ? -1 : 1));
  const round = pool.length > 2 ? Math.floor(nth / pool.length) : 0, order = shuffled(round), i = nth % pool.length;
  if (pool.length > 2 && order[0] === shuffled(round - 1).at(-1)) order.unshift(...order.splice(1, 1));
  const pick = order[i]!;
  if (look === 0 || (pool.length < 2 && !split)) return pick;
  const before = choose(scenes, drawn, { light: LIGHTS[(((turn - 1) % 5) + 5) % 5]!, turn: turn - 1 }, theme, mix, look - 1);
  return pick !== before ? pick : pool.length > 1 ? order[(i + 1) % order.length]! : shared[nth % shared.length]!;
}
