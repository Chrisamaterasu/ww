// Makes the picture at the top move: water, lights, stars and weather, and something small wherever it is tapped.
// Two see-through canvases go on top of the still picture, one behind the two of them and one in front. Nothing here changes the picture itself,
// nothing is sent anywhere, and it all stops when the picture can't be seen, when a panel is open, or when the phone asks for less movement.
import type { Living } from '../../core/types.ts';
import { crop } from '../crop.ts';
import settings from '../../settings.json' with { type: 'json' };
import { wordBoxes } from '../shade.ts';
import { recall, save } from '../state.ts';
import { BURSTS, butterfly, BY_DAY, BY_NIGHT, cloud, dot, fish, glow, growth, mark, PAINT, tint, ring, streak, type Ctx, type Growth, type Mark, type Paint } from './draw.ts';
import { ACROSS, DOWN, near, on, read, soften, spots, type Area, type Scene, type Spot } from './read.ts';

export type Motion = 'off' | 'little' | 'magical';
/** How much of it this phone wants. */
export const motion = (): Motion => { const m = recall<Motion>('motion'); return m === 'off' || m === 'little' ? m : 'magical'; };
const LEVELS = { little: { water: 0.2, stars: 0.75, lights: 0.65, air: 0.65 }, magical: { water: 0.3, stars: 1.3, lights: 1.1, air: 1.3 } };
export const calm = matchMedia('(prefers-reduced-motion: reduce)');

/** Everything is drawn in these units, so it is the same size against the picture on every phone. */
const WIDE = 375, TALL = 240, TURN = Math.PI * 2, MOST = 14, GAP = 30;
const rand = (a: number, b: number) => a + Math.random() * (b - a), pick = <T>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)]!, clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v)), some = <T>(n: number, f: (k: number) => T): T[] => Array.from({ length: n }, (_, k) => f(k));
type Pair = readonly [Paint, Paint];
type Plane = 'deep' | 'sky' | 'air';

/** What to move. key: which picture this is. live: what is already known about it. party: it is the day they have been counting down to. */
export interface Moving { key: string; live: Living; party: boolean }
/** Something that passes: t goes from 0 to 1 over its life. An age below 0 means it hasn't begun. */
interface Passing { on: Plane; age: number; life: number; draw: (g: Ctx, t: number, dt: number) => void }
interface Star { x: number; y: number; r: number; phase: number; speed: number; colour: Paint; size: 0 | 1 | 2 }
interface Mote { kind: 'orb' | 'star' | 'petal' | 'flake' | 'bubble'; x: number; y: number; vx: number; vy: number; r: number; colour: Paint; phase: number; speed: number; sway: number; turn: number; spin: number; alpha: number }
interface Flyer { x: number; y: number; heading: number; speed: number; turn: number; rate: number; flap: number; beat: number; bob: number; size: number; wings: Pair }
interface Wisp { x: number; y: number; rx: number; ry: number; speed: number; alpha: number; puffs: number }
interface Drop { x: number; at: number; speed: number; long: number; width: number; alpha: number; colour: Paint }
interface Placed { kind: Growth | 'fish'; x: number; y: number; size: number; phase: number; age: number; colour: Paint; heading: number; speed: number; turn: number; rate: number; scales: Pair; home: Spot }
/** The shape of one part of the picture, and the smallest box it fits in, in shares of the picture. */
interface Mask { shape: HTMLCanvasElement; box: Area }
interface Stage extends Moving {
  layer: HTMLElement; view: HTMLImageElement; scene: Scene; hill: boolean; deep: Ctx; air: Ctx; work: Ctx; still: HTMLCanvasElement; masks: { sky?: Mask; water?: Mask; fall?: Mask };
  /** Canvas points to a unit, and where the picture's corner is. */ u: number; x: number; y: number; w: number; h: number; words: DOMRect[];
  waterAt: Spot[]; stars: Star[]; motes: Mote[]; flyers: Flyer[]; wisps: Wisp[]; drops: Drop[]; placed: Placed[]; passing: Passing[]; meteorAt: number; rocketAt: number;
}

let stage: Stage | null = null, asked: { layer: HTMLElement; what: Moving } | null = null, soon = 0, going = 0, last = 0, clock = 0, seen = true, cost = 0, frames = 0, slow = false, turnOf = 0;

// ---------- getting a picture ready ----------

const known = new Map<string, Scene>();
/** Looks at each picture once. Only kept until WW is closed. */
function look({ key, live }: Moving, view: HTMLImageElement): Scene {
  const had = known.get(key); if (had) return had;
  const c = document.createElement('canvas'); c.width = ACROSS; c.height = DOWN; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(view, 0, 0, ACROSS, DOWN);
  const scene = read(g.getImageData(0, 0, ACROSS, DOWN).data, live); known.set(key, scene); if (known.size > 24) known.delete(known.keys().next().value!); return scene;
}
function maskOf(map: Uint8Array): Mask | undefined {
  if (!map.some(Boolean)) return undefined;
  const c = document.createElement('canvas'), p = new ImageData(ACROSS, DOWN), soft = soften(map); c.width = ACROSS; c.height = DOWN; for (let i = 0; i < soft.length; i++) p.data[i * 4 + 3] = soft[i]!; c.getContext('2d')!.putImageData(p, 0, 0);
  const box: [number, number, number, number] = [1, 1, 0, 0]; for (const [x, y] of spots(map)) { box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y); }
  return { shape: c, box: [box[0] - 0.02, box[1] - 0.03, box[2] + 0.02, box[3] + 0.03] };
}
const canvas = (layer: HTMLElement, name: string, put: (c: HTMLCanvasElement) => void): Ctx => { let c = layer.querySelector<HTMLCanvasElement>(`.${name}`); if (!c) { c = document.createElement('canvas'); c.className = name; put(c); } return c.getContext('2d')!; };

function begin(layer: HTMLElement, what: Moving): void {
  const view = layer.querySelector<HTMLImageElement>('.view'); stage = null;
  if (motion() === 'off' || calm.matches || !view?.naturalWidth) { for (const c of layer.querySelectorAll('.deep, .air')) c.remove(); return; }
  const scene = look(what, view);
  stage = {
    ...what, layer, view, scene, hill: !!layer.querySelector('.hill'), deep: canvas(layer, 'deep', c => view.after(c)), air: canvas(layer, 'air', c => layer.append(c)), work: document.createElement('canvas').getContext('2d')!, still: document.createElement('canvas'),
    masks: { sky: maskOf(scene.sky), water: maskOf(scene.water), fall: maskOf(scene.fall) }, u: 1, x: 0, y: 0, w: 0, h: 0, words: [], waterAt: spots(scene.water),
    ...furnish(scene), placed: [], passing: [], meteorAt: clock + rand(1, 3), rocketAt: clock + rand(1.5, 3),
  };
  fit(stage); wake();
}
/** Called when a picture has gone up. It waits for the picture to settle, so the swipe itself stays smooth. */
export function enliven(layer: HTMLElement, what: Moving): void {
  asked = { layer, what }; stage = null; clearTimeout(soon); soon = window.setTimeout(() => { if (asked?.layer === layer && layer.isConnected) begin(layer, what); }, 420);
}
const afresh = () => { if (asked?.layer.isConnected) begin(asked.layer, asked.what); };
export function setMotion(m: Motion): void { save('motion', m === 'magical' ? null : m); afresh(); }
/** Takes away everything that has been planted. */
export function tidy(): void { if (stage) { stage.placed = []; stage.passing = []; count(stage); } }
const count = (s: Stage) => { s.deep.canvas.dataset.placed = String(s.placed.length); };

/** Laid over the picture exactly, whichever part of it shows. */
function fit(s: Stage): void {
  const box = s.layer.parentElement; if (!box) return;
  const w = box.clientWidth, h = box.clientHeight, sharp = Math.min(slow ? 1 : 2, devicePixelRatio || 1), { k, x, y } = crop(w, h, +(s.layer.dataset.mid ?? 0.5)); if (!w || !h) return;
  s.w = Math.round(w * sharp); s.h = Math.round(h * sharp); s.u = k * settings.scenes.width / WIDE * sharp; s.x = x * sharp; s.y = y * sharp;
  for (const c of [s.deep.canvas, s.air.canvas, s.work.canvas, s.still]) { c.width = s.w; c.height = s.h; }
  s.still.getContext('2d')!.drawImage(s.view, s.x, s.y, WIDE * s.u, TALL * s.u); readWords(s);
}
/** Where the words are, in units, so nothing bright passes behind them. */
function readWords(s: Stage): void {
  const box = s.layer.parentElement, head = box?.parentElement; if (!box || !head) return;
  const at = box.getBoundingClientRect(), sharp = s.w / (at.width || 1);
  s.words = wordBoxes(head).map(r => new DOMRect(((r.x - at.x) * sharp - s.x) / s.u - 4, ((r.y - at.y) * sharp - s.y) / s.u - 4, r.width * sharp / s.u + 8, r.height * sharp / s.u + 8));
}
const quiet = (s: Stage, x: number, y: number): number => (s.words.some(r => x > r.left && x < r.right && y > r.top && y < r.bottom) ? 0.22 : 1);
const units = (s: Stage, g: Ctx) => g.setTransform(s.u, 0, 0, s.u, s.x, s.y), plain = (g: Ctx) => g.setTransform(1, 0, 0, 1, 0, 0);
/** What can be seen of the picture, in units. */
const edges = (s: Stage) => ({ left: -s.x / s.u, right: (s.w - s.x) / s.u, top: -s.y / s.u });

// ---------- what each kind of picture is given ----------

type Range = readonly [number, number];
const within = ([a, b]: Range) => rand(a, b);
const mote = (kind: Mote['kind'], colours: readonly Paint[], x: Range, y: Range, r: Range, more: Partial<Mote> = {}): Mote => ({ kind, x: within(x), y: within(y), vx: 0, vy: 0, r: within(r), colour: pick(colours), phase: rand(0, TURN), speed: rand(1.1, 2.2), sway: 0, turn: 0, spin: 0, alpha: 1, ...more });
const orbs = (n: number, colours: readonly Paint[], x: Range, y: Range, vx: Range, vy: Range, r: Range) => some(n, () => mote('orb', colours, x, y, r, { vx: within(vx), vy: within(vy), sway: 0.004 }));
const AIR: Record<Scene['air'], (s: Scene) => Mote[]> = {
  fireflies: () => orbs(16, PAINT.fireflies, [0.3, 0.96], [0.32, 0.95], [-0.012, 0.012], [-0.03, -0.012], [1.8, 3.5]),
  lanterns: () => orbs(16, PAINT.lanterns, [0.3, 0.96], [0.28, 0.98], [-0.008, 0.01], [-0.042, -0.018], [1.5, 3.1]),
  dusk: () => orbs(22, PAINT.dusk, [0.08, 0.96], [0.18, 0.94], [-0.01, 0.016], [-0.022, -0.004], [1.4, 2.8]),
  butterflies: () => orbs(12, PAINT.dust, [0.2, 0.96], [0.18, 0.9], [0.006, 0.016], [-0.008, 0.006], [1.1, 2.1]),
  indoors: () => orbs(14, PAINT.dust, [0.1, 0.95], [0.2, 0.92], [-0.006, 0.008], [-0.01, 0.006], [0.9, 1.7]),
  glints: s => { const wet = spots(s.water); return [...some(wet.length ? 8 : 0, () => { const [x, y] = pick(wet); return mote('star', PAINT.sparkle.slice(0, 1), [x, x], [y, y], [1.4, 2.4]); }), ...orbs(6, PAINT.dust, [0.08, 0.95], [0.18, 0.92], [0.008, 0.02], [-0.01, 0.008], [1.1, 2])]; },
  sparkles: () => [...some(6, () => mote('star', PAINT.sparkle, [0.15, 0.95], [0.12, 0.85], [1.5, 2.7])), ...orbs(7, PAINT.dust, [0.08, 0.96], [0.14, 0.94], [0.01, 0.024], [-0.01, 0.006], [1.1, 2.1])],
  starlight: () => some(9, () => mote('star', PAINT.stars, [0.35, 0.95], [0.1, 0.85], [1.5, 2.7])),
  petals: () => some(20, () => mote('petal', PAINT.petals, [0, 1], [0, 1], [3, 4.8], { vx: rand(-0.045, -0.018), vy: rand(0.038, 0.072), sway: rand(0.015, 0.035), turn: rand(0, TURN), spin: rand(-1.8, 1.8), alpha: 0.84 })),
  snow: () => some(42, () => { const near = rand(0.35, 1); return mote('flake', [PAINT.white], [0, 1], [0, 1], [1.1 * near, 2.9 * near], { vx: rand(-0.012, 0.018) * near, vy: rand(0.032, 0.082) * near, sway: rand(0.012, 0.028) * near, alpha: 0.42 + 0.48 * near }); }),
  bubbles: () => some(16, () => mote('bubble', [PAINT.foam], [0.02, 0.98], [0.1, 1], [0.9, 2.7], { vy: rand(-0.06, -0.025), sway: rand(0.006, 0.014), alpha: rand(0.35, 0.7) })),
};
function furnish(scene: Scene): Pick<Stage, 'stars' | 'motes' | 'flyers' | 'wisps' | 'drops'> {
  const up = spots(scene.sky), night = scene.hour === 'night', share = up.length / (ACROSS * DOWN), tiers = scene.hour === 'day' || !up.length ? [] : night ? [34, 16, 10] : [12, 6, 4];
  const star = (size: Star['size']): Star => { const [x, y] = pick(up); return { x: x * WIDE, y: y * TALL, size, r: size === 2 ? rand(2.1, 3.3) : size ? rand(1, 1.5) : rand(0.5, 0.9), phase: rand(0, TURN), speed: rand(1, 2.2), colour: pick(PAINT.stars) }; };
  const [x0, y0, x1, y1] = scene.drop ?? [0, 0, 0, 0], wide = (x1 - x0) * WIDE;
  return {
    stars: tiers.flatMap((n, k) => some(n, () => star(k as Star['size']))), motes: AIR[scene.air](scene),
    flyers: scene.air === 'butterflies' ? some(3, k => ({ x: rand(0.42, 0.88), y: rand(0.3, 0.72), heading: rand(0, TURN), speed: rand(0.026, 0.042), turn: rand(0, TURN), rate: rand(0.7, 1.3), flap: rand(0, TURN), beat: rand(10.5, 14.5), bob: rand(0, TURN), size: rand(0.95, 1.25), wings: PAINT.wings[k]! })) : [],
    wisps: scene.hour === 'day' && share >= 0.2 ? some(share > 0.34 ? 3 : 2, () => ({ x: rand(0.3, 0.96), y: rand(0.08, 0.28), rx: rand(0.075, 0.125), ry: rand(0.028, 0.045), speed: rand(0.008, 0.015), alpha: rand(0.14, 0.22), puffs: pick([2, 3]) })) : [],
    drops: scene.drop ? some(Math.round(clamp(wide * 0.9, 8, 30)), k => ({ x: rand(x0, x1) * WIDE, at: Math.random(), speed: rand(0.42, 0.85) * 60 / Math.max(30, (y1 - y0) * TALL), long: rand(0.16, 0.38), width: k % 3 ? rand(0.6, 1.3) : rand(1.2, 2.2), alpha: rand(0.5, 1), colour: k % 3 ? PAINT.white : PAINT.deep })) : [],
  };
}

// ---------- things that pass ----------

function add(s: Stage, plane: Plane, life: number, draw: Passing['draw'], wait = 0): void { s.passing.push({ on: plane, age: -wait, life, draw }); if (s.passing.length > 170) s.passing.shift(); }
interface Toss { colour: Paint; size: number; life: number; fall?: number; sway?: number; most?: number; spin?: number }
function toss(s: Stage, which: Mark, x: number, y: number, vx: number, vy: number, { colour, size, life, fall = 46, sway = 0, most = 0.95, spin = 0 }: Toss): void {
  const phase = rand(0, TURN), lean = spin && rand(-0.4, 0.4), shrink = which === 'star' || which === 'flake';
  add(s, 'air', life, (g, t, dt) => { vy += fall * dt; x += (vx + Math.sin(t * life * 3.8 + phase) * sway) * dt; y += vy * dt; mark(g, which, x, y, size * (shrink ? 1 - 0.35 * t : 0.86 + 0.28 * t), colour, Math.min(1, t / 0.12) * (1 - t) * most, lean + spin * t * life); });
}
const ripple = (s: Stage, x: number, y: number, life: number, reach: number, strength: number, wait = 0) => add(s, 'deep', life, (g, t) => { const r = 2 + reach * t; ring(g, x, y, r * 2.1, r * 0.8, strength > 0.4 ? 1.4 : 0.9, PAINT.foam, (1 - t) * strength); }, wait);
const mist = (s: Stage, x: number, y: number, r: number, life: number, strength: number, vx = rand(-5, 5), vy = rand(-13, -6)) => add(s, 'deep', life, (g, t, dt) => { x += vx * dt; y += vy * dt; glow(g, x, y, r * (0.8 + t * 0.7), PAINT.white, Math.sin(t * Math.PI) * strength); });
function splash(s: Stage, x: number, y: number, n: number, [slow, fast]: Range, size: Range, strength: number): void {
  for (let k = 0; k < n; k++) { const a = -Math.PI * rand(0.14, 0.86), v = rand(slow, fast); toss(s, 'flake', x + rand(-4, 4), y, Math.cos(a) * v, Math.sin(a) * v - 12, { colour: k % 2 ? PAINT.foam : PAINT.spray, size: within(size), life: rand(0.5, 0.9), fall: 150, most: strength }); }
}
function meteor(s: Stage, x: number, y: number, wait = 0): void {
  const vx = (x < WIDE * 0.42 ? 1 : -1) * rand(105, 157), vy = rand(26, 46), life = rand(0.85, 1.15), bright = Math.min(1, LEVELS[level()].stars);
  add(s, 'sky', life, (g, t) => {
    const age = t * life, a = Math.sin(t * Math.PI) * bright, hx = x + vx * age, hy = y + vy * age; streak(g, [hx - vx * 0.27, hy - vy * 0.27], [hx, hy], 2.2, PAINT.meteor, a); glow(g, hx, hy, 6, PAINT.meteor, a * 0.7); dot(g, hx, hy, 1.5, PAINT.white, a);
    if (Math.random() < 0.5) { const dx = rand(-10, 10), dy = rand(-4, 14), r = rand(0.6, 1.3); add(s, 'sky', rand(0.3, 0.5), (p, u) => dot(p, hx + dx * u, hy + dy * u, r, PAINT.pale, (1 - u) * a * 0.8)); }
  }, wait);
}
function constellation(s: Stage, x: number, y: number): void {
  const { left, right, top } = edges(s), dots = some(8, () => ({ x: clamp(x + rand(-48, 48), left + 10, right - 10), y: clamp(y + rand(-28, 28), top + 10, TALL * 0.6), r: rand(1.7, 3), phase: rand(0, TURN) })).sort((a, b) => a.x - b.x);
  add(s, 'sky', 2.5, (g, t) => { const a = Math.sin(t * Math.PI); g.strokeStyle = tint(PAINT.line, a * 0.42); g.lineWidth = 0.8; g.beginPath(); for (const d of dots) g.lineTo(d.x, d.y); g.stroke(); for (const d of dots) mark(g, 'star', d.x, d.y, d.r * (0.55 + 0.45 * Math.sin(clock * 5 + d.phase)), PAINT.meteor, a * 0.95); });
}
/** Four in five are the usual kinds, and the fifth opens into a small picture. It keeps to the side of the words. */
function firework(s: Stage, x: number, y: number): void {
  const { left, right, top } = edges(s), cy = clamp(y, top + 36, TALL * 0.48), wordy = Math.max(left, ...s.words.filter(r => r.top < cy + 30 && r.bottom > cy - 30).map(r => r.right)), cx = Math.min(Math.max(x, wordy + 30), right - 32), sx = cx + rand(-20, 20), sy = cy + 66, UP = 0.36;
  add(s, 'sky', UP, (g, t) => { for (let k = 0; k < 7; k++) { const b = Math.max(0, t - k * 0.055), e = 1 - (1 - b) ** 2; glow(g, sx + (cx - sx) * b, sy + (cy - sy) * e, 4.4 - k * 0.45, PAINT.rocket, 0.9 - k * 0.12); } });
  add(s, 'sky', 0.26, (g, t) => glow(g, cx, cy, 46, PAINT.meteor, (1 - t) * 0.5), UP);
  if (Math.random() < 0.2) {
    const LONG = 2.3, HOLD = 1.25, sparks = pick(BURSTS).map(([a, b, colour, size]) => ({ a: a * 29, b: b * 29, colour, size, vx: rand(-6, 6), vy: rand(-4, 6), dx: 0, dy: 0, phase: rand(0, TURN) }));
    add(s, 'sky', LONG, (g, t, dt) => {
      const age = t * LONG, out = 1 - (1 - Math.min(1, age / 0.25)) ** 3;
      for (const p of sparks) { if (age > HOLD) { p.vy += 22 * dt; p.dx += p.vx * dt; p.dy += p.vy * dt; } const a = (age < HOLD ? 1 : 1 - (age - HOLD) / (LONG - HOLD)) * (0.8 + 0.2 * Math.sin(clock * 16 + p.phase)), px = cx + p.a * out + p.dx, py = cy + p.b * out + p.dy; glow(g, px, py, p.size * 2.3, p.colour, a); dot(g, px, py, p.size * 0.5, PAINT.white, a * 0.85); }
    }, UP);
    return;
  }
  const kind = pick(['round', 'willow', 'star'] as const), pal = pick(PAINT.rockets), n = kind === 'round' ? 46 : kind === 'willow' ? 38 : 42, heavy = kind === 'willow';
  const sparks = some(n, k => { const inner = kind === 'round' && k % 2 === 1, a = k / n * TURN + rand(-0.08, 0.08), v = inner ? rand(38, 56) : heavy ? rand(54, 96) : rand(62, 108); return { x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, colour: inner ? pal[1] : heavy ? PAINT.willow : pal[k % 2]!, size: heavy ? rand(1.3, 2) : rand(1.5, 2.4), phase: rand(0, TURN) }; });
  add(s, 'sky', 1.85, (g, t, dt) => {
    const drag = (heavy ? 0.945 : 0.955) ** (dt * 60); g.lineCap = 'round';
    for (const p of sparks) { const ox = p.x, oy = p.y, a = (1 - t) * (0.7 + 0.3 * Math.sin(clock * 18 + p.phase)); p.vx *= drag; p.vy = p.vy * drag + (heavy ? 58 : 34) * dt; p.x += p.vx * dt; p.y += p.vy * dt; g.strokeStyle = tint(p.colour, a * 0.85); g.lineWidth = p.size * 0.9; g.beginPath(); g.moveTo(ox - (p.x - ox) * 0.6, oy - (p.y - oy) * 0.6); g.lineTo(p.x, p.y); g.stroke(); dot(g, p.x, p.y, p.size * 0.5, PAINT.white, a * 0.85); }
  }, UP);
}

// ---------- each frame ----------

const level = (): 'little' | 'magical' => (motion() === 'little' ? 'little' : 'magical');
/** Something that belongs to one part of the picture: drawn to one side, cut to the shape of that part, then put on the canvas. Only the patch it needs is ever touched.
 * draw is given that patch in canvas points, and draws in them until it asks for units. */
function inside(s: Stage, mask: Mask | undefined, draw: (left: number, top: number, right: number, bottom: number) => void): void {
  if (!mask) return;
  const { work, deep } = s, [x0, y0, x1, y1] = mask.box, l = clamp(Math.floor(x0 * WIDE * s.u + s.x), 0, s.w), t = clamp(Math.floor(y0 * TALL * s.u + s.y), 0, s.h), r = clamp(Math.ceil(x1 * WIDE * s.u + s.x), 0, s.w), b = clamp(Math.ceil(y1 * TALL * s.u + s.y), 0, s.h); if (r <= l || b <= t) return;
  work.save(); plain(work); work.beginPath(); work.rect(l, t, r - l, b - t); work.clip(); work.clearRect(l, t, r - l, b - t); draw(l, t, r, b);
  plain(work); work.globalAlpha = 1; work.globalCompositeOperation = 'destination-in'; work.drawImage(mask.shape, s.x, s.y, WIDE * s.u, TALL * s.u); work.restore();
  plain(deep); deep.drawImage(work.canvas, l, t, r - l, b - t, l, t, r - l, b - t); units(s, deep);
}

function water(s: Stage, dt: number, lv: number): void {
  const { work, deep, scene } = s, wet = s.waterAt, night = scene.hour !== 'day'; if (!wet.length) return;
  inside(s, s.masks.water, (left, top, right, bottom) => {
    const step = Math.max(2, Math.round(1.6 * s.u)), wide = right - left;
    for (let y = top; y < bottom; y += step) { const h = Math.min(step, bottom - y), v = (y - s.y) / s.u, push = (Math.sin(v * 0.16 + clock * 2.15) * 1.15 + Math.sin(v * 0.065 - clock * 1.45) * 0.42) * lv * s.u; work.drawImage(s.still, left, y, wide, h, left + push, y, wide, h); }
    units(s, work);
    for (const f of s.placed) if (f.kind === 'fish') {
      f.age += dt; steer(s, f, dt); fish(work, f.x * WIDE, f.y * TALL, f.size * pop(f.age), f.heading, clock * 7.8 + f.phase, f.scales, quiet(s, f.x * WIDE, f.y * TALL));
      if (Math.random() < dt * 0.7) { let y = f.y * TALL; const x = f.x * WIDE, r = rand(0.9, 1.8), drift = rand(-3, 3); add(s, 'deep', rand(0.75, 1.25), (g, t, d) => { y -= 11 * d; ring(g, x + drift * t, y, r * (0.85 + t * 0.45), r * (0.85 + t * 0.45), 0.7, PAINT.foam, (1 - t) * 0.5); }); }
    }
    // Bands of light that wander over it, above the fish.
    const a = (top - s.y) / s.u, b = (bottom - s.y) / s.u;
    for (let k = 0; k < 4; k++) { const y = a + (b - a) * (k + 0.5) / 4, x = Math.sin(clock * (0.7 + k * 0.15) + k * 2.1) * 24 + k * 40, f = work.createLinearGradient(x, y, x + WIDE * 0.55, y + 12); f.addColorStop(0, tint(PAINT.white, 0)); f.addColorStop(0.5, tint(night ? PAINT.moon : PAINT.white, (night ? 0.12 : 0.18) * lv)); f.addColorStop(1, tint(PAINT.white, 0)); work.fillStyle = f; work.fillRect(0, y - 6, WIDE, 12); }
  });
  const every = Math.max(1, Math.floor(scene.shore.length / 16));
  for (let k = 0; k < scene.shore.length; k += every) { const [x, y] = scene.shore[k]!, t = (0.5 + 0.5 * Math.sin(clock * 2.4 + k * 1.9)) ** 3.8; mark(deep, 'star', x * WIDE, y * TALL, 0.9 + t * 1.1, night ? PAINT.moon : PAINT.white, t * 1.3 * lv * quiet(s, x * WIDE, y * TALL)); }
  if (scene.foam.length && Math.random() < dt * 2.2 * lv) { const [x, y] = pick(scene.foam); mist(s, x * WIDE, y * TALL, rand(3, 6), rand(1.1, 1.9), 0.7 * lv); }
  if (Math.random() < dt * 2.6 * lv) { const [x, y] = pick(wet); ripple(s, x * WIDE, y * TALL, rand(1.9, 2.7), rand(8, 15), 0.9 * lv * quiet(s, x * WIDE, y * TALL)); }
}
/** The picture's own falling water slides down a little, over and over, with pale streaks and a little mist at the bottom. */
function fall(s: Stage, dt: number, lv: number): void {
  const { work, scene: { drop, feet } } = s; if (!drop) return;
  const [, y0, , y1] = drop, speed = 0.65 + lv * 0.45, amp = 0.45 + lv * 0.5;
  inside(s, s.masks.fall, (from, top, to, bottom) => {
    const step = Math.max(2, Math.round(1.6 * s.u)), p = clock * 0.85 * speed % 1;
    for (const t of [p, (p + 0.5) % 1]) { work.globalAlpha = Math.sin(t * Math.PI) * 0.8; for (let x = from; x < to; x += step) work.drawImage(s.still, x, top, step, bottom - top, x, top + t * 15 * s.u * (0.85 + 0.25 * Math.sin(x / s.u * 0.23)), step, bottom - top); }
    work.globalAlpha = 1; units(s, work); const a = y0 * TALL, high = (y1 - y0) * TALL;
    for (const d of s.drops) { d.at = (d.at + d.speed * dt * speed) % 1; const head = a + d.at * high * (1 + d.long); streak(work, [d.x, head - high * d.long], [d.x, head], d.width, d.colour, d.alpha * (d.colour === PAINT.deep ? 0.3 : 0.55) * amp, true); }
  });
  if (feet.length && Math.random() < dt * 3.4 * amp) { const [x, y] = pick(feet); mist(s, x * WIDE, y * TALL, rand(4.5, 9), rand(0.95, 1.55), 0.34 * amp, rand(-6, 6), rand(-11, -5)); }
  if (feet.length && Math.random() < dt * 2.2 * amp) { const [x, y] = pick(feet); splash(s, x * WIDE, y * TALL, 1, [12, 26], [0.6, 1.1], 0.55); }
}
/** Keeps a fish well inside the water: it looks ahead, and turns to wherever there is most room. */
const roomy = (s: Stage, x: number, y: number) => [[0, 0], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]].every(([a, b]) => on(s.scene.water, [x + a! / ACROSS, y + b! / DOWN]));
function steer(s: Stage, f: Placed, dt: number): void {
  f.turn += f.rate * dt; f.heading += Math.sin(f.turn) * 0.48 * dt; const ahead = (a: number, far: number) => roomy(s, f.x + Math.cos(a) * far, f.y + Math.sin(a) * far * 0.72);
  if (!ahead(f.heading, 0.03) || !ahead(f.heading, 0.055)) { let best = f.heading + Math.PI, most = -1; for (const o of [0.55, -0.55, 1.05, -1.05, 1.65, -1.65, 2.3, -2.3, Math.PI]) { let clear = 0; while (clear < 6 && ahead(f.heading + o, (clear + 1) * 0.015)) clear++; if (clear > most) { most = clear; best = f.heading + o; } } const d = best - f.heading; f.heading += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 6.5); }
  const go = (a: number, v: number) => { const x = f.x + Math.cos(a) * v * dt, y = f.y + Math.sin(a) * v * 0.65 * dt; if (!on(s.scene.water, [x, y])) return false; f.x = x; f.y = y; return true; };
  if (!go(f.heading, f.speed)) { f.heading = Math.atan2(f.home[1] - f.y, f.home[0] - f.x) + rand(-0.35, 0.35); go(f.heading, f.speed * 0.6); }
}
const pop = (age: number) => { const t = Math.min(1, age / 0.38); return t === 1 ? 1 : 1 - Math.exp(-7 * t) * Math.cos(t * Math.PI * 2.5) * 0.95; };

function lights(s: Stage, lv: number): void {
  const g = s.deep; if (!s.scene.glows.length) return; g.globalCompositeOperation = 'lighter';
  s.scene.glows.forEach(({ at: [x, y], rgb: c }, k) => { const f = 0.7 + 0.19 * Math.sin(clock * 2.1 + k * 1.7) + 0.11 * Math.sin(clock * 5.4 + k * 2.9); glow(g, x * WIDE, y * TALL, 15 * (0.9 + 0.18 * f) * (0.75 + 0.25 * lv), c.map(Math.round).join(' '), 0.42 * f * lv * quiet(s, x * WIDE, y * TALL)); });
  g.globalCompositeOperation = 'source-over';
}
function stars(s: Stage, dt: number, lv: number): void {
  const g = s.deep; if (s.scene.moon) { const [x, y] = s.scene.moon, b = 0.65 + 0.35 * Math.sin(clock * 0.95); glow(g, x * WIDE, y * TALL, 30 * (0.95 + 0.16 * b), PAINT.moon, 0.3 * b * lv); }
  for (const t of s.stars) {
    t.phase += t.speed * dt; const tw = 0.18 + 0.82 * (0.5 + 0.5 * Math.sin(t.phase)) ** (1.7 + t.size * 0.45), a = Math.min(1, tw * [0.62, 0.8, 0.92][t.size]! * lv) * quiet(s, t.x, t.y);
    if (t.size < 2) dot(g, t.x, t.y, t.r, t.colour, a); else if (a > 0.08) { glow(g, t.x, t.y, t.r * 2.5, t.colour, a * 0.34); mark(g, 'star', t.x, t.y, t.r * (0.65 + 0.4 * tw), t.colour, a); }
  }
}
function float(s: Stage, m: Mote, dt: number, lv: number): void {
  const g = s.air; m.phase += m.speed * dt; m.turn += m.spin * dt; m.x += (m.vx + Math.sin(m.phase) * m.sway) * dt; m.y += m.vy * dt;
  if (m.vy < 0 && m.y < -0.05) { m.y = 1.04; m.x = rand(0.1, 0.96); } else if (m.vy > 0 && m.y > 1.05) { m.y = rand(-0.08, -0.02); m.x = rand(0, 1.08); } if (m.x < -0.06) m.x = 1.05; else if (m.x > 1.08) m.x = -0.05;
  const x = m.x * WIDE, y = m.y * TALL, k = quiet(s, x, y), wave = 0.5 + 0.5 * Math.sin(m.phase);
  if (m.kind === 'orb') glow(g, x, y, m.r * 2.5, m.colour, Math.min(0.78, (0.36 + 0.64 * wave) * 0.6 * lv) * k);
  else if (m.kind === 'star') { const t = wave ** 3.4; mark(g, 'star', x, y, m.r * (0.62 + 0.36 * t), m.colour, Math.min(0.7, t * 0.52 * lv) * k); }
  else if (m.kind === 'petal') mark(g, 'petal', x, y, m.r, m.colour, Math.min(1, m.alpha * lv) * k, m.turn);
  else if (m.kind === 'flake') dot(g, x, y, m.r, m.colour, Math.min(0.95, m.alpha * lv) * k);
  else ring(g, x, y, m.r, m.r, 0.6, m.colour, Math.min(0.8, m.alpha * lv) * k);
}
function flutter(s: Stage, f: Flyer, dt: number, lv: number): void {
  f.flap += f.beat * dt; f.bob += 2.6 * dt; f.turn += f.rate * dt; f.heading += Math.sin(f.turn) * 0.9 * dt; const vx = Math.cos(f.heading) * f.speed; f.x += vx * dt; f.y += (Math.sin(f.heading) * f.speed * 0.7 + Math.sin(f.bob) * 0.015) * dt;
  if (f.x < 0.3 || f.x > 0.9 || f.y < 0.18 || f.y > 0.84) f.heading = Math.atan2(0.5 - f.y, 0.65 - f.x) + rand(-0.4, 0.4);
  butterfly(s.air, f.x * WIDE, f.y * TALL, f.size, f.flap, vx * 20, f.wings, Math.min(0.95, 0.88 * lv) * quiet(s, f.x * WIDE, f.y * TALL));
}
function pass(s: Stage, plane: Plane, g: Ctx, dt: number): void { for (const p of [...s.passing]) if (p.on === plane) { p.age += dt; if (p.age >= 0 && p.age < p.life) p.draw(g, p.age / p.life, dt); } }

function paint(s: Stage, dt: number): void {
  const lv = LEVELS[level()], { deep, air, work, scene } = s;
  for (const g of [deep, air]) { plain(g); g.clearRect(0, 0, s.w, s.h); units(s, g); }
  water(s, dt, lv.water); fall(s, dt, lv.water); stars(s, dt, lv.stars);
  if (scene.hour === 'night' && s.masks.sky && clock >= s.meteorAt) { const { left, right } = edges(s); s.meteorAt = clock + rand(3, 5.6) * (level() === 'little' ? 2 : 1); const x = rand(left + 110, right - 10), y = rand(10, 58); meteor(s, x, y); if (Math.random() < 0.25) meteor(s, x + rand(-30, 30), y + rand(-9, 9), 0.35); }
  if (s.party && scene.hour !== 'day' && s.masks.sky && clock >= s.rocketAt) { s.rocketAt = clock + rand(4, 8); const [x, y] = pick(spots(scene.sky)); firework(s, x * WIDE, y * TALL); }
  if (s.masks.sky && (s.wisps.length || s.passing.some(p => p.on === 'sky'))) {
    inside(s, s.masks.sky, () => {
      units(s, work);
      for (const c of s.wisps) { c.x += c.speed * dt; if (c.x > 1.18) c.x = -0.18; cloud(work, c.x * WIDE, c.y * TALL, c.rx * WIDE, c.ry * TALL, c.puffs, Math.min(0.4, c.alpha * lv.air) * quiet(s, c.x * WIDE, c.y * TALL)); }
      pass(s, 'sky', work, dt);
    });
  }
  const ground = s.hill ? air : deep;
  for (const p of s.placed) if (p.kind !== 'fish') { p.age += dt; growth(ground, p.kind, p.x * WIDE, p.y * TALL, p.size * pop(p.age), Math.sin(clock * 2 + p.phase) * (p.kind === 'snowman' ? 0.045 : 0.08), p.colour, quiet(s, p.x * WIDE, p.y * TALL - 6)); }
  lights(s, lv.lights); pass(s, 'deep', deep, dt);
  for (const m of s.motes) float(s, m, dt, lv.air); for (const f of s.flyers) flutter(s, f, dt, lv.air); pass(s, 'air', air, dt);
  s.passing = s.passing.filter(p => p.age < p.life);
}

let dozing = false;
/** With only a strip of the picture left there is nothing to watch, so it rests. */
export function doze(on: boolean): void { if (on !== dozing) { dozing = on; if (!on) wake(); } }
const able = (s: Stage) => seen && !dozing && !document.hidden && s.layer.isConnected && !document.querySelector('dialog[open]');
/** About thirty times a second, which is plenty for this and easy on the battery. A phone that finds it hard gets a slightly softer picture. */
function frame(now: number): void {
  going = 0; const s = stage; if (!s || !able(s)) { last = 0; return; }
  going = requestAnimationFrame(frame); if ((last && now - last < GAP) || s.layer.style.translate) return;
  const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 30, t = performance.now(); last = now; clock += dt;
  try { paint(s, dt); } catch (e) { for (const g of [s.deep, s.air]) g.canvas.remove(); stage = null; throw e; } // better a still picture than a broken one
  cost += (performance.now() - t - cost) * 0.05; if (++frames > 60 && cost > 14 && !slow) { slow = true; fit(s); }
}
/** Carries on if it had stopped. Called after every redraw, since that is when panels have closed and words have moved. */
export function wake(): void { if (!stage) return; readWords(stage); if (!going && able(stage)) going = requestAnimationFrame(frame); }

// ---------- taps ----------

/** Who was tapped: the two in the picture, or the two drawn in front of it. */
function person(s: Stage, x: number, y: number, at: Spot): { who: 'a' | 'b'; x: number; y: number } | undefined {
  const pair = s.layer.querySelector('.pair')?.getBoundingClientRect();
  if (pair) { if (x < pair.left || x > pair.right || y < pair.top || y > pair.bottom) return undefined; const a = x < pair.x + pair.width / 2, box = s.layer.getBoundingClientRect(), k = s.w / box.width; return { who: a ? 'a' : 'b', x: ((pair.x + pair.width * (a ? 0.3 : 0.7) - box.x) * k - s.x) / s.u, y: ((pair.y + pair.height * 0.25 - box.y) * k - s.y) / s.u }; }
  const hit = (['a', 'b'] as const).flatMap(who => { const p = s.live[who]; return p && near([p[0] / 100, p[1] / 100], at) ? [{ who, x: p[0] / 100 * WIDE, y: p[1] / 100 * TALL - 12, far: Math.abs(p[0] / 100 - at[0]) }] : []; });
  return hit.sort((a, b) => a.far - b.far)[0];
}
function plant(s: Stage, kind: Placed['kind'], [x, y]: Spot, colour: Paint, scales: Pair = PAINT.wings[0], home: Spot = [x, y]): void {
  s.placed.push({ kind, x, y, size: kind === 'fish' ? rand(0.92, 1.18) : rand(1, 1.25), phase: rand(0, TURN), age: 0, colour, heading: rand(0, TURN), speed: rand(0.022, 0.036), turn: rand(0, TURN), rate: rand(0.9, 1.8), scales, home }); if (s.placed.length > MOST) s.placed.shift(); count(s);
}
/** The nearest place with room for a fish. */
function pool(s: Stage, [x, y]: Spot): Spot { for (let r = 0; r < 7; r++) for (let k = 0; k < 12; k++) { const at: Spot = [x + Math.cos(k / 12 * TURN) * r / ACROSS, y + Math.sin(k / 12 * TURN) * r / DOWN]; if (roomy(s, ...at)) return at; } return [x, y]; }

/** A tap on the picture, at a place on the screen. People come first, then falling water, lights, water, sky and the ground. */
export function touch(x: number, y: number): void {
  const s = stage; if (!s || motion() === 'off' || calm.matches) return;
  const box = s.layer.getBoundingClientRect(), k = s.w / box.width, ux = ((x - box.x) * k - s.x) / s.u, uy = ((y - box.y) * k - s.y) / s.u, at: Spot = [ux / WIDE, uy / TALL], { scene } = s, dark = scene.hour !== 'day', hill = s.hill && uy > TALL * 0.76; wake();
  const who = person(s, x, y, at);
  if (who) {
    const [hearts, extras] = who.who === 'a' ? [PAINT.him, PAINT.his] : [PAINT.her, PAINT.hers];
    for (let n = 0; n < 9; n++) { const other = n % 2 === 1; toss(s, other ? (who.who === 'b' ? 'puzzle' : n % 4 === 3 ? 'notes' : 'note') : 'heart', who.x + rand(-14, 14), who.y + rand(-6, 6), rand(-14, 14), rand(-52, -26), { colour: pick(other ? extras : hearts), size: other ? rand(4.6, 6) : rand(4.8, 6.6), life: rand(1.15, 1.75), fall: 10, sway: rand(8, 16), most: 0.9, spin: other && who.who === 'b' ? rand(-1.2, 1.2) : 0 }); }
    return;
  }
  if (!hill && scene.drop && at[0] > scene.drop[0] - 0.02 && at[0] < scene.drop[2] + 0.02 && at[1] > scene.drop[1] - 0.02 && at[1] < scene.drop[3] + 0.03) {
    const foot = scene.drop[3] * TALL, mid = (scene.drop[0] + scene.drop[2]) / 2 * WIDE; splash(s, ux, uy, 14, [38, 92], [1.2, 2.6], 0.9); for (let n = 0; n < 6; n++) mist(s, ux + rand(-14, 14), foot - rand(0, 12), rand(8, 16), rand(0.9, 1.5), 0.4, rand(-16, 16), rand(-26, -12)); for (let n = 0; n < 3; n++) ripple(s, mid + rand(-6, 6), foot, 1.45, 18 - n * 4, 0.6, n * 0.15); return;
  }
  const light = scene.glows.find(g => Math.hypot((g.at[0] - at[0]) * WIDE, (g.at[1] - at[1]) * TALL) < 15);
  if (light && !hill) {
    const lx = light.at[0] * WIDE, ly = light.at[1] * TALL; add(s, 'deep', 1.35, (g, t) => { glow(g, lx, ly, 14 + t * 44, PAINT.gold, (1 - t) * 0.55); ring(g, lx, ly, 10 + t * 40, 10 + t * 40, 2, PAINT.pale, (1 - t) * 0.4); });
    for (let n = 0; n < 10; n++) { const a = n / 10 * TURN + rand(-0.2, 0.2), out = rand(6, 18), v = rand(24, 48), spin = rand(2.2, 3.8) * (n % 2 ? 1 : -1), r = rand(2.1, 3.4), life = rand(1.1, 1.75), c = n % 3 ? PAINT.pale : PAINT.gold; add(s, 'air', life, (g, t) => { const age = t * life; glow(g, lx + Math.cos(a + spin * age) * (out + v * age), ly + Math.sin(a + spin * age) * (out + v * age) * 0.78 - age * 22, r * 2.5, c, 1 - t); }); } return;
  }
  if (!hill && (on(scene.water, at) || scene.air === 'bubbles')) { for (let n = 0; n < 3; n++) ripple(s, ux, uy, 1.55, 24 - n * 5, 0.6, n * 0.16); splash(s, ux, uy, 8, [40, 88], [1.2, 2.5], 0.85); const wet = s.waterAt; plant(s, 'fish', pool(s, at), PAINT.white, pick<Pair>(dark ? PAINT.fishByNight : PAINT.fishByDay), wet[Math.floor(wet.length / 2)]); return; }
  if (!hill && (on(scene.sky, at) || s.live.still?.includes('ground'))) {
    if (dark && (s.live.party || s.party)) { firework(s, ux, uy); return; }
    if (dark) { meteor(s, ux, uy); constellation(s, ux, uy); return; }
    let cx = ux, cy = uy; const rx = rand(22, 32), ry = rand(10, 15); add(s, 'air', 1.9, (g, t, dt) => { cx += 12 * dt; cy -= 8 * dt; cloud(g, cx, cy, rx * (0.9 + t * 0.45), ry * (0.9 + t * 0.35), 3, Math.sin(t * Math.PI) * 0.75); });
    for (const side of [1, -1]) { let bx = ux, by = uy; const vx = side * rand(22, 42), vy = rand(-26, -12), flap = rand(0, TURN), wings = pick(PAINT.wings); add(s, 'air', 2.3, (g, t, dt) => { bx += vx * dt; by += (vy + Math.sin(t * 16) * 14) * dt; butterfly(g, bx, by, 1.15, flap + t * 34, vx / 28, wings, Math.min(1, (1 - t) * 1.6)); }); } return;
  }
  const from = `${x - box.x}px ${y - box.y}px`; if (!s.layer.style.transform) s.layer.animate([{ scale: 1, transformOrigin: from }, { scale: 1.018, transformOrigin: from }, { scale: 1, transformOrigin: from }], { duration: 340, easing: 'ease-out' });
  for (let n = 0; n < 13; n++) { const a = -Math.PI / 2 + rand(-1.25, 1.25), v = rand(36, 98), heart = n % 3 === 0; toss(s, heart ? 'heart' : 'star', ux, uy, Math.cos(a) * v, Math.sin(a) * v - 18, { colour: heart ? PAINT.tap[0] : PAINT.tap[1 + n % 2]!, size: heart ? rand(4.6, 7) : rand(3, 5), life: rand(0.75, 1.25) }); }
  const scatter: Mark | false = scene.air === 'snow' ? 'flake' : scene.air === 'petals' && 'petal';
  if (scatter) for (let n = 0; n < 10; n++) { const a = rand(0, TURN), v = rand(18, 58); toss(s, scatter, ux, uy, Math.cos(a) * v, Math.sin(a) * v - 16, { colour: scatter === 'flake' ? PAINT.white : pick(PAINT.petals), size: scatter === 'flake' ? rand(1.4, 2.6) : rand(3.4, 5), life: rand(0.9, 1.5), spin: 4 }); }
  if (scene.air === 'indoors' || (at[1] < 0.5 && scene.air !== 'snow')) return; // flowers don't grow on a table, or look right on a roof
  if (scene.air === 'snow') plant(s, 'snowman', at, pick(PAINT.scarves)); else { const list = dark ? BY_NIGHT : BY_DAY; plant(s, list[turnOf++ % list.length]!, at, pick(dark ? PAINT.glowing : PAINT.flowers)); }
}

/** Starts watching for what should stop it or start it again. */
export function startLiving(box: HTMLElement): void {
  new IntersectionObserver(([e]) => { seen = !!e?.isIntersecting; wake(); }).observe(box); new ResizeObserver(() => { if (stage) { fit(stage); wake(); } }).observe(box);
  document.addEventListener('visibilitychange', wake); calm.addEventListener('change', afresh); void document.fonts?.ready.then(wake);
}
