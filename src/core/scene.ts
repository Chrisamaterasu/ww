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
const mix = (text: string) => { let h = 2166136261; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); return (h ^ (h >>> 13)) >>> 0; };

/** A picture made for one look says so in a hidden line near its start, or in its file name: "WW meadow dusk.jpg". */
export function belongs(start: string, name: string, looks: string[]): PictureSet | undefined {
  const m = /WW look=([a-z0-9-]{1,24}) light=(dawn|day|dusk|night)\b/.exec(start) ?? /^WW ([a-z0-9-]{1,24}) (dawn|day|dusk|night)\b/i.exec(name), look = m?.[1]!.toLowerCase();
  return look && looks.includes(look) ? { look, light: m![2]!.toLowerCase() as Light } : undefined;
}
/** The lights for which a look has pictures of its own, switched on. The drawn ones rest at those times. */
export const ownLights = (scenes: Scenes, theme: string): Light[] => [...new Set(scenes.photos.filter(p => p.set?.look === theme && !scenes.off.includes(p.id)).map(p => p.set!.light))];

/** Goes through everything that suits the light before starting again in a new order, and avoids showing the same one twice in a row.
 * When there are more shared pictures than the look has of its own, the two kinds take turns, so the look someone picked is still seen. */
export function choose(scenes: Scenes, drawn: string[], { light, turn }: Pick<Moment, 'light' | 'turn'>, theme = '', look = 12): string {
  const off = new Set(scenes.off), up = scenes.photos.filter(p => !off.has(p.id) && suits(p, light, theme)), shared = up.filter(p => !p.set).map(p => p.id);
  const own = ownLights(scenes, theme).includes(light) ? up.filter(p => p.set).map(p => p.id) : drawn.filter(id => !off.has(id)), split = own.length > 0 && shared.length > own.length;
  const all = split ? (turn % 2 ? shared : own) : [...shared, ...own], pool = all.length ? all : drawn, nth = split ? Math.floor(turn / 2) : turn; // with everything switched off, there is still a picture
  // Two of them simply take turns. With more, a new round never starts with the one that ended the last.
  const shuffled = (round: number) => [...pool].sort((x, y) => mix(x + round) - mix(y + round) || (x < y ? -1 : 1));
  const round = pool.length > 2 ? Math.floor(nth / pool.length) : 0, order = shuffled(round), i = nth % pool.length;
  if (pool.length > 2 && order[0] === shuffled(round - 1).at(-1)) order.unshift(...order.splice(1, 1));
  const pick = order[i]!;
  if (look === 0 || (pool.length < 2 && !split)) return pick;
  const before = choose(scenes, drawn, { light: LIGHTS[(((turn - 1) % 5) + 5) % 5]!, turn: turn - 1 }, theme, look - 1);
  return pick !== before ? pick : pool.length > 1 ? order[(i + 1) % order.length]! : shared[nth % shared.length]!;
}
