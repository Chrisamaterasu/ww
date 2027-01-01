// Finds out what is in a picture: where its sky, water and warm lights are, and whether it has a waterfall, a moon or snow.
// Done on the phone from a very small copy, once for each picture, so a new picture needs nothing prepared. living.ts moves what is found here.
import type { Living, Place } from '../../core/types.ts';
import type { RGB } from '../photo.ts';

/** The size of the small copy. Every map below has one value for each of its cells. */
export const ACROSS = 120, DOWN = 76, CELLS = ACROSS * DOWN;
/** Places are shares of the picture's width and height. */
export type Spot = [x: number, y: number];
export type Area = [x0: number, y0: number, x1: number, y1: number];
export interface Glow { at: Spot; rgb: RGB }
/** hour: how dark the picture itself is, whatever the time of day outside. */
export interface Scene { hour: 'day' | 'dusk' | 'night'; sky: Uint8Array; water: Uint8Array; fall: Uint8Array; drop?: Area; feet: Spot[]; shore: Spot[]; foam: Spot[]; glows: Glow[]; moon?: Spot; snow: Uint8Array; air: NonNullable<Living['air']> }

const cell = (x: number, y: number) => y * ACROSS + x, apart = (a: RGB, b: RGB) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const bright = ([r, g, b]: RGB) => (r * 0.3 + g * 0.59 + b * 0.11) / 255;
/** Hue in degrees, then strength and brightness from 0 to 1. */
function tone([r, g, b]: RGB): [h: number, s: number, v: number] {
  const top = Math.max(r, g, b), d = top - Math.min(r, g, b), h = !d ? 0 : top === r ? ((g - b) / d + 6) % 6 : top === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, top ? d / top : 0, top / 255];
}
const beside = (i: number): number[] => { const x = i % ACROSS, y = Math.floor(i / ACROSS), out: number[] = []; if (x) out.push(i - 1); if (x < ACROSS - 1) out.push(i + 1); if (y) out.push(i - ACROSS); if (y < DOWN - 1) out.push(i + ACROSS); return out; };
/** The separate patches in a map, each as a list of its cells. */
function patches(map: Uint8Array): number[][] {
  const seen = new Uint8Array(CELLS), out: number[][] = [];
  for (let i = 0; i < CELLS; i++) if (map[i] && !seen[i]) { const p = [i]; seen[i] = 1; for (const c of p) for (const n of beside(c)) if (map[n] && !seen[n]) { seen[n] = 1; p.push(n); } out.push(p); }
  return out;
}
const spot = (i: number): Spot => [(i % ACROSS + 0.5) / ACROSS, (Math.floor(i / ACROSS) + 0.5) / DOWN];
/** The cells of a map, as places. */
export const spots = (map: Uint8Array, from = 0): Spot[] => { const out: Spot[] = []; for (let i = from; i < CELLS; i++) if (map[i]) out.push(spot(i)); return out; };
/** Whether a place is on a map. */
export const on = (map: Uint8Array, [x, y]: Spot): boolean => x >= 0 && x < 1 && y >= 0 && y < 1 && map[cell(Math.floor(x * ACROSS), Math.floor(y * DOWN))] === 1;
/** How see-through each cell should be for soft edges. Worked out here because a blur on the page is not to be had on every iPhone. */
export function soften(map: Uint8Array): Uint8ClampedArray {
  let m = Float32Array.from(map);
  for (let k = 0; k < 2; k++) m = m.map((v, i) => { const n = beside(i); return (v * 2 + n.reduce((s, c) => s + m[c]!, 0)) / (n.length + 2); });
  return Uint8ClampedArray.from(m, (v, i) => (map[i] ? 128 + v * 127 : v * 90));
}

/** How much is going on around each cell: the share of its neighbours that differ from theirs. Plain backdrops and clear skies have almost none, and water has plenty. */
function findDetail(c: RGB[]): Float32Array {
  const l = c.map(bright), busy = new Uint8Array(CELLS), out = new Float32Array(CELLS);
  for (let y = 0; y < DOWN; y++) for (let x = 0; x < ACROSS; x++) { const at = (a: number, b: number) => l[cell(Math.min(ACROSS - 1, Math.max(0, a)), Math.min(DOWN - 1, Math.max(0, b)))]!; if (Math.abs(at(x + 1, y) - at(x - 1, y)) + Math.abs(at(x, y + 1) - at(x, y - 1)) > 0.014 + 0.012 * at(x, y)) busy[cell(x, y)] = 1; }
  for (let y = 0; y < DOWN; y++) for (let x = 0; x < ACROSS; x++) { let n = 0, all = 0; for (let b = Math.max(0, y - 2); b <= Math.min(DOWN - 1, y + 2); b++) for (let a = Math.max(0, x - 2); a <= Math.min(ACROSS - 1, x + 2); a++) { all++; n += busy[cell(a, b)]!; } out[cell(x, y)] = n / all; }
  return out;
}
/** Everything joined to the top edge in much the same colour, so roofs, trees and hills are left out. In the dark, colours are closer together, so it has to match better. all: the same, carried on to the bottom, which is how a plain backdrop is known. */
function findSky(c: RGB[], detail: Float32Array, lowest = 65): { sky: Uint8Array; all: Uint8Array } {
  const all = new Uint8Array(CELLS), corner: RGB = [0, 0, 0], low = Math.floor(DOWN * lowest / 100) * ACROSS;
  for (let y = 0; y < 8; y++) for (let x = 0; x < 42; x++) c[cell(x, y)]!.forEach((v, k) => { corner[k] = corner[k]! + v / 336; });
  const close = 20 + 52 * bright(corner), go: number[] = []; for (let x = 0; x < ACROSS; x++) if (apart(c[x]!, corner) < close) { all[x] = 1; go.push(x); }
  for (const i of go) for (const n of beside(i)) if (!all[n]) { const far = apart(c[n]!, corner); if ((far < close && detail[n]! < 0.8) || (far < 150 && detail[n]! < 0.3 && apart(c[n]!, c[i]!) < 9)) { all[n] = 1; go.push(n); } }
  return { all, sky: all.map((v, i) => (i < low ? v : 0)) };
}
/** Whether a place is inside a line drawn corner by corner. */
const within = (line: Spot[], [x, y]: Spot): boolean => line.reduce((odd, [ax, ay], k) => { const [bx, by] = line[(k + 1) % line.length]!; return (ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax ? !odd : odd; }, false);
/** Blue and green-blue in the lower part, with something going on in it. Small patches are left out: those are shirts and bags.
 * line: where the water is known to be. Inside it, water that is grey, pink or pale counts as well if hardly any of it is blue. deep: the whole picture is under water. */
function findWater(c: RGB[], not: Uint8Array, detail: Float32Array, deep: boolean, line?: Spot[]): Uint8Array {
  const raw = new Uint8Array(CELLS), tidy = new Uint8Array(CELLS), map = new Uint8Array(CELLS), y0 = deep || line ? 1 : Math.floor(DOWN * 0.36), y1 = Math.floor(DOWN * (line ? 0.985 : 0.96)), inside = line && c.map((_, i) => within(line, spot(i)));
  const blue = (i: number) => { const [h, s, v] = tone(c[i]!); return h >= 162 && h <= 228 && s >= 0.16 && v >= 0.12 && c[i]![2] >= c[i]![0] + 10; }, other = (i: number) => { const [h, s] = tone(c[i]!); return s < 0.3 || (h > 150 && h < 345); };
  const all = inside ? inside.filter(Boolean).length : 0, pale = !!inside && inside.filter((w, i) => w && blue(i)).length < all * 0.4;
  for (let i = y0 * ACROSS; i < (y1 + 1) * ACROSS; i++) if (inside ? inside[i] && (blue(i) || (pale && other(i))) : blue(i) && (deep || (detail[i]! > 0.34 && !(not[i] && detail[i]! < 0.5)))) raw[i] = 1;
  for (let y = y0; y <= y1; y++) for (let x = 1; x < ACROSS - 1; x++) { let n = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) n += raw[cell(x + a, Math.min(DOWN - 1, y + b))]!; if (n >= (raw[cell(x, y)] ? 3 : 6)) tidy[cell(x, y)] = 1; }
  for (const p of patches(tidy)) if (p.length >= 30) for (const i of p) map[i] = 1;
  return map;
}
/** The pale, falling part of the box around a waterfall. */
function findFall(c: RGB[], [x0, y0, x1, y1]: Area): Uint8Array {
  const map = new Uint8Array(CELLS), box: number[] = []; for (let i = 0; i < CELLS; i++) { const [x, y] = spot(i); if (x >= x0 && x <= x1 && y >= y0 && y <= y1) box.push(i); }
  const usual = box.map(i => bright(c[i]!)).sort((a, b) => a - b)[Math.floor(box.length * 0.4)] ?? 0;
  for (const i of box) { const [h, s] = tone(c[i]!); if (bright(c[i]!) >= usual * 0.9 && !(h > 55 && h < 150 && s > 0.3)) map[i] = 1; }
  for (const p of patches(map)) if (p.length < 12) for (const i of p) map[i] = 0;
  return map;
}
/** Whether a place is on one of the two of them. */
export const near = (who: Spot, at: Spot): boolean => Math.abs(who[0] - at[0]) < 0.058 && at[1] > who[1] - 0.19 && at[1] < who[1] + 0.19;
/** Small warm or pink places that stand out from what is around them: lanterns, windows, candles. Never on the two of them, who would otherwise light up. */
function findGlows(c: RGB[], sky: Uint8Array, people: Spot[]): Glow[] {
  const l = c.map(bright), found: { i: number; score: number }[] = [], out: Glow[] = [];
  for (let y = Math.floor(DOWN * 0.08); y < Math.floor(DOWN * 0.92); y++) for (let x = 4; x < ACROSS - 4; x++) {
    const i = cell(x, y), [h, s, v] = tone(c[i]!); if (sky[i] || v < 0.86 || s < 0.15 || (h > 58 && h < 300)) continue;
    let round = 0, n = 0; for (let k = 0; k < 12; k++) { const a = k / 6 * Math.PI, u = Math.round(x + Math.cos(a) * 5), w = Math.round(y + Math.sin(a) * 5); if (u >= 0 && u < ACROSS && w >= 0 && w < DOWN) { round += l[cell(u, w)]!; n++; } }
    const over = l[i]! - round / n, at = spot(i); if (over < 0.3 || people.some(p => near(p, at))) continue;
    found.push({ i, score: over + l[i]! * 0.5 });
  }
  for (const { i } of found.sort((a, b) => b.score - a.score)) { if (out.length === 10) break; const at = spot(i); if (out.every(o => Math.hypot((o.at[0] - at[0]) * ACROSS, (o.at[1] - at[1]) * DOWN) >= 9)) out.push({ at, rgb: warm(c[i]!) }); }
  return out;
}
const warm = (c: RGB): RGB => c.map((v, k) => Math.min(255, Math.round(v * [0.9, 0.9, 0.85][k]! + [25, 20, 15][k]!))) as RGB;
/** A small cool-white patch high up, with dark all around it. */
function findMoon(c: RGB[]): Spot | undefined {
  const low = Math.floor(DOWN * 0.36), pale = new Uint8Array(CELLS); let best: Spot | undefined, most = 1;
  for (let y = 1; y < low; y++) for (let x = 2; x < ACROSS - 1; x++) { const [, s, v] = tone(c[cell(x, y)]!); if (v > 0.75 && s < 0.25) pale[cell(x, y)] = 1; }
  for (const p of patches(pale)) {
    const x = p.reduce((s, i) => s + i % ACROSS, 0) / p.length, y = p.reduce((s, i) => s + Math.floor(i / ACROSS), 0) / p.length; if (p.length <= most || p.length > 50) continue;
    let lit = 0; for (let k = 0; k < 16; k++) { const a = k / 8 * Math.PI, u = Math.round(x + Math.cos(a) * 10), w = Math.round(y + Math.sin(a) * 10); if (u >= 0 && u < ACROSS && w >= 0 && bright(c[cell(u, w)]!) > 0.3) lit++; }
    if (!lit) { most = p.length; best = [(x + 0.5) / ACROSS, (y + 0.5) / DOWN]; }
  }
  return best;
}
const shares = (p?: Place): Spot | undefined => p && [p[0] / 100, p[1] / 100];

/** px: the small copy's colours, four values to a cell. known: what has been said about this picture by hand, which always wins. */
export function read(px: Uint8ClampedArray, known: Living = {}): Scene {
  const c = Array.from({ length: CELLS }, (_, i): RGB => [px[i * 4]!, px[i * 4 + 1]!, px[i * 4 + 2]!]), none = new Uint8Array(CELLS), still = new Set(known.still), count = (m: Uint8Array) => m.reduce((n, v) => n + v, 0);
  const inside = known.air === 'indoors', deep = known.air === 'bubbles', detail = findDetail(c), people = [known.a, known.b].map(shares).filter(p => !!p), clear = (m: Uint8Array) => m.map((v, i) => (v && !people.some(p => near(p, spot(i))) ? 1 : 0));
  const { sky: above, all } = findSky(c, detail, known.low), sky = inside || deep || still.has('sky') ? none : clear(above), up = count(sky), mean = (pick: (i: number) => unknown) => { let s = 0, n = 0; for (let i = 0; i < CELLS; i++) if (pick(i)) { s += bright(c[i]!); n++; } return n ? s / n : 0; };
  const dark = up > CELLS * 0.05 ? mean(i => sky[i]) : mean(i => i < CELLS / 2), hour: Scene['hour'] = known.air === 'starlight' || dark < 0.2 ? 'night' : dark < 0.45 ? 'dusk' : 'day';
  const snow = new Uint8Array(CELLS); let white = 0, land = 0;
  for (let i = Math.floor(DOWN * 0.4) * ACROSS; i < CELLS; i++) { if (sky[i]) continue; land++; const [h, s, v] = tone(c[i]!); if (v >= 0.72 && s <= 0.24 && (c[i]![2] >= c[i]![0] - 4 || (h > 180 && h < 260))) { snow[i] = 1; white++; } }
  const cold = known.air ? known.air === 'snow' : hour === 'day' && white > land * 0.66, [x0, y0, x1, y1] = known.fall ?? [0, 0, 0, 0], drop: Area | undefined = known.fall && [x0 / 100, y0 / 100, x1 / 100, y1 / 100], fall = drop ? findFall(c, drop) : none;
  let water = cold || inside || still.has('water') ? none : clear(findWater(c, all, detail, deep, known.wet?.map(p => shares(p)!))).map((v, i) => (fall[i] ? 0 : v)); if (count(water) < CELLS * (known.wet ? 0.005 : 0.04)) water = none;
  const shore: Spot[] = [], foam: Spot[] = []; for (let i = 0; i < CELLS; i++) if (water[i]) { if (beside(i).some(n => !water[n])) shore.push(spot(i)); if (tone(c[i]!)[2] > 0.72) foam.push(spot(i)); }
  const feet: Spot[] = []; for (let x = 0; x < ACROSS; x++) for (let y = DOWN - 1, n = 0; y > 0 && n < 2; y--) if (fall[cell(x, y)]) { if (drop && y / DOWN > drop[3] - 0.08) feet.push(spot(cell(x, y))); n++; }
  const glows = hour === 'day' || still.has('lights') ? [] : findGlows(c, sky, people), moon = shares(known.moon) ?? (hour === 'night' && up ? findMoon(c) : undefined);
  let pink = 0; for (let i = 0; i < CELLS; i++) { const [h, s, v] = tone(c[i]!); if (!sky[i] && (h > 315 || h < 12) && s > 0.12 && s < 0.55 && v > 0.75) pink++; }
  const air = known.air ?? (cold ? 'snow' : hour === 'night' ? (glows.length >= 7 ? 'lanterns' : 'fireflies') : hour === 'dusk' ? 'dusk' : pink > CELLS * 0.07 ? 'petals' : count(water) > CELLS * 0.06 ? 'glints' : 'butterflies');
  return { hour, sky, water, fall, ...(drop && { drop }), feet, shore, foam, glows: glows.filter(g => !moon || Math.hypot(g.at[0] - moon[0], g.at[1] - moon[1]) > 0.06), ...(moon && { moon }), snow: cold ? snow : none, air };
}
