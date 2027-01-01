// The small drawings for the moving pictures, and all of their colours. Every one of them is our own design, like the pictures in the theme folders.
// Most are painted once and then stamped wherever they are wanted, which is far less work for a phone than painting them again each time.
export type Ctx = CanvasRenderingContext2D;
/** A colour as red, green and blue from 0 to 255. */
export type Paint = string;
const TURN = Math.PI * 2, SHARP = 5;

export const PAINT = {
  white: '255 255 255', foam: '242 253 255', spray: '196 244 255', deep: '28 152 186', moon: '220 236 255', meteor: '255 250 232', line: '220 238 255', gold: '255 214 132', pale: '255 238 164', rocket: '255 236 180',
  stars: ['255 248 220', '214 236 255', '255 222 244', '238 246 255'], fireflies: ['255 226 130', '255 226 130', '255 180 222'], lanterns: ['255 196 104'], petals: ['255 224 234', '255 196 214'], dust: ['255 252 230', '255 248 196'], dusk: ['255 214 132', '255 236 188'], sparkle: ['255 255 255', '255 234 150'],
  him: ['126 194 255', '164 218 255'], his: ['104 174 248', '196 230 255'], her: ['240 94 132', '255 152 186'], hers: ['252 134 162', '255 198 214'], tap: ['255 152 186', '255 228 130', '255 252 226'],
  rockets: [['255 216 120', '255 152 188'], ['136 226 255', '255 244 196'], ['212 172 255', '255 202 224']], willow: '255 222 126',
  wings: [['255 190 218', '255 244 250'], ['255 222 126', '255 250 216'], ['164 222 255', '234 248 255']],
  fishByDay: [['255 126 96', '255 212 184'], ['255 204 72', '255 244 184'], ['104 198 255', '214 244 255']], fishByNight: [['255 146 84', '255 238 214'], ['255 198 86', '255 248 218']],
  flowers: ['255 152 186', '255 212 96', '196 174 255', '255 248 236'], glowing: ['255 134 174', '255 198 112', '166 226 255'], scarves: ['224 90 104', '42 157 143', '240 138 75'],
} as const;
export const tint = (c: Paint, a = 1): string => `rgb(${c} / ${a})`;

type Box = readonly [left: number, top: number, width: number, height: number];
const stamps = new Map<string, HTMLCanvasElement>();
function painted(name: string, [left, top, w, h]: Box, sharp: number, paint: (p: Ctx) => void): HTMLCanvasElement {
  let c = stamps.get(name); if (c) return c;
  c = document.createElement('canvas'); c.width = Math.ceil(w * sharp); c.height = Math.ceil(h * sharp);
  const p = c.getContext('2d')!; p.scale(sharp, sharp); p.translate(-left, -top); p.lineCap = p.lineJoin = 'round'; paint(p); stamps.set(name, c); return c;
}
/** Paints something the first time and stamps it after that. box: its edges, measured from its own middle point in the picture's units. */
const stamp = (g: Ctx, name: string, box: Box, paint: (p: Ctx) => void): void => g.drawImage(painted(name, box, SHARP, paint), ...box);
const shaded = (p: Ctx, x: number, y: number, r: number, steps: [at: number, colour: string][]) => { const f = p.createRadialGradient(x, y, 0, x, y, r); for (const [at, c] of steps) f.addColorStop(at, c); return f; };
const circle = (p: Ctx, x: number, y: number, r: number, ry = r, turn = 0) => { p.beginPath(); p.ellipse(x, y, r, ry, turn, 0, TURN); p.fill(); };
const shape = (p: Ctx, d: string) => p.fill(new Path2D(d)), line = (p: Ctx, d: string) => p.stroke(new Path2D(d));

/** A soft round light. */
export function glow(g: Ctx, x: number, y: number, r: number, colour: Paint, alpha: number): void {
  if (alpha < 0.01 || r <= 0) return;
  const c = painted(`glow ${colour}`, [-1, -1, 2, 2], 32, p => { p.fillStyle = shaded(p, 0, 0, 1, [[0, tint(colour)], [0.4, tint(colour, 0.45)], [1, tint(colour, 0)]]); p.fillRect(-1, -1, 2, 2); });
  g.globalAlpha = Math.min(1, alpha); g.drawImage(c, x - r, y - r, r * 2, r * 2); g.globalAlpha = 1;
}
export function ring(g: Ctx, x: number, y: number, rx: number, ry: number, width: number, colour: Paint, alpha: number): void { g.globalAlpha = Math.min(1, alpha); g.strokeStyle = tint(colour); g.lineWidth = width; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TURN); g.stroke(); g.globalAlpha = 1; }
export function dot(g: Ctx, x: number, y: number, r: number, colour: Paint, alpha: number, ry = r, turn = 0): void { g.globalAlpha = Math.min(1, alpha); g.fillStyle = tint(colour); circle(g, x, y, r, ry, turn); g.globalAlpha = 1; }
/** A line that fades away at the start, or at both ends. */
export function streak(g: Ctx, from: readonly [number, number], to: readonly [number, number], width: number, colour: Paint, alpha: number, both = false): void {
  const f = g.createLinearGradient(...from, ...to); f.addColorStop(0, tint(colour, 0)); f.addColorStop(both ? 0.5 : 1, tint(colour, alpha)); if (both) f.addColorStop(1, tint(colour, 0));
  g.strokeStyle = f; g.lineWidth = width; g.lineCap = 'round'; g.beginPath(); g.moveTo(...from); g.lineTo(...to); g.stroke();
}

// Little shapes about two units across, drawn in one colour.
const MARKS = {
  star: new Path2D('M0-1.6Q0 0 1.6 0Q0 0 0 1.6Q0 0-1.6 0Q0 0 0-1.6Z'),
  heart: new Path2D('M0 .6C-1.05-.12-1-.95-.45-.95C-.16-.95 0-.66 0-.66C0-.66.16-.95.45-.95C1-.95 1.05-.12 0 .6Z'),
  note: new Path2D('M.06-.72Q.62-.5.5.06Q.38-.24.2-.3V.46A.34.25-20 1 1 .06.26Z'),
  notes: new Path2D('M-.3-.56L.72-.76V.3A.29.22-20 1 1 .58.12V-.38L-.16-.24V.5A.29.22-20 1 1-.3.32Z'),
  puzzle: new Path2D('M-.62-.62H-.17A.21.21 0 1 1 .17-.62H.62V-.17A.21.21 0 1 1 .62.17V.62H-.62V.17A.21.21 0 1 0-.62-.17Z'),
  petal: new Path2D('M-.65 0Q-.2-.55.65 0Q-.2.55-.65 0Z'),
  flake: new Path2D('M1 0A1 1 0 1 1-1 0A1 1 0 1 1 1 0Z'),
} as const;
export type Mark = keyof typeof MARKS;
export function mark(g: Ctx, which: Mark, x: number, y: number, size: number, colour: Paint, alpha: number, turn = 0): void {
  if (alpha < 0.01) return;
  g.save(); g.translate(x, y); g.rotate(turn); g.scale(size, size); g.globalAlpha = Math.min(1, alpha); g.fillStyle = tint(colour); g.fill(MARKS[which]);
  if (which === 'puzzle') { g.strokeStyle = tint(PAINT.white, 0.6); g.lineWidth = 0.09; g.stroke(MARKS.puzzle); }
  g.restore();
}

const WING = [['M.4-.3C1.8-4.8 7.6-5.8 7.2-1.8C7 .4 3.2 1 .5.4Z', 2.4, -1.6, 5.6], ['M.4.3C3.8.4 5.2 2.8 3.6 4.3C2.4 5.3.6 4.2.4 1.6Z', 1.6, 1.4, 3.6]] as const;
/** flap: how far its wings have got. lean: which way it is heading, from -1 to 1. */
export function butterfly(g: Ctx, x: number, y: number, size: number, flap: number, lean: number, [outer, inner]: readonly [Paint, Paint], alpha: number): void {
  const open = 0.18 + 0.82 * Math.abs(Math.cos(flap)); if (alpha < 0.01) return;
  g.save(); g.translate(x, y); g.rotate(Math.max(-1, Math.min(1, lean)) * 0.22); g.scale(size, size); g.globalAlpha = Math.min(1, alpha);
  for (const side of [-1, 1]) {
    g.save(); g.scale(side * open, 1);
    stamp(g, `wing ${outer}`, [-0.5, -6.5, 9, 13], p => {
      p.strokeStyle = 'rgb(70 52 64 / .22)'; p.lineWidth = 0.45; for (const [d, a, b, r] of WING) { p.fillStyle = shaded(p, a, b, r, [[0, tint(inner)], [0.7, tint(outer)], [1, tint(outer)]]); shape(p, d); line(p, d); }
      p.strokeStyle = 'rgb(70 52 64 / .14)'; p.lineWidth = 0.35; line(p, 'M.6-.2Q3.4-1.8 5.8-2M.6.5Q2.4 1.8 3.4 3.2'); p.fillStyle = tint(PAINT.white, 0.78); circle(p, 5.5, -2.6, 0.65); circle(p, 4.8, -1.1, 0.45);
    });
    g.restore();
  }
  stamp(g, 'butterfly', [-3, -6, 6, 10], p => { p.fillStyle = 'rgb(76 58 70 / .85)'; circle(p, 0, -0.4, 0.72, 1.45); circle(p, 0, 1.6, 0.52, 1.85); circle(p, 0, -2, 0.68); circle(p, -2.1, -4.6, 0.38); circle(p, 2.1, -4.6, 0.38); p.strokeStyle = 'rgb(76 58 70 / .7)'; p.lineWidth = 0.45; line(p, 'M-.3-2.4Q-1.3-4.4-2.1-4.6M.3-2.4Q1.3-4.4 2.1-4.6'); });
  g.restore();
}

/** wag: how far its tail has got. */
export function fish(g: Ctx, x: number, y: number, size: number, heading: number, wag: number, [body, fin]: readonly [Paint, Paint], alpha: number): void {
  dot(g, x + 2.5 * size, y + 4.2 * size, 5.8 * size, '8 38 56', 0.24 * alpha, 2.1 * size, heading);
  g.save(); g.translate(x, y); g.rotate(heading); if (Math.cos(heading) < 0) g.scale(1, -1); g.scale(size, size); g.globalAlpha = 0.92 * alpha;
  g.save(); g.translate(-4.4, 0); g.rotate(Math.sin(wag) * 0.34); stamp(g, `tail ${fin}`, [-5.5, -4, 6, 8], p => { p.fillStyle = tint(fin, 0.9); shape(p, 'M0 0Q-3.2-3.5-4.6-2.8Q-2.7 0-4.6 2.8Q-3.2 3.5 0 0Z'); }); g.restore();
  g.translate(0, Math.sin(wag) * 0.35);
  stamp(g, `fish ${body}`, [-6, -4.5, 12, 9], p => {
    p.fillStyle = tint(fin, 0.74); circle(p, 0.6, -2.7, 2, 0.9, -0.5); circle(p, 0.6, 2.7, 2, 0.9, 0.5); p.fillStyle = shaded(p, 1.4, -0.8, 5.6, [[0, tint(fin)], [0.75, tint(body, 0.94)], [1, tint(body, 0.8)]]); circle(p, 0, 0, 5.2, 2.55);
    p.fillStyle = 'rgb(26 138 162 / .16)'; circle(p, 0, 0, 5.2, 2.55); p.fillStyle = tint(PAINT.white, 0.34); circle(p, 1.2, -1, 2.1, 0.62, -0.1); p.fillStyle = 'rgb(29 45 58)'; circle(p, 3.3, -0.65, 0.55);
  });
  g.restore();
}

/** What grows or appears where someone taps, and stays. */
export type Growth = 'snowman' | 'tulip' | 'daisies' | 'lavender' | 'sunflower' | 'toadstools' | 'bellflower' | 'glowcaps';
export const BY_DAY: Growth[] = ['tulip', 'daisies', 'lavender', 'sunflower'], BY_NIGHT: Growth[] = ['toadstools', 'bellflower', 'glowcaps'];
const LEAVES = 'M0 0Q-5.4-2.8-5.4-6.4Q-1.6-4.6 0-.5Q1.6-4.4 5.4-6Q5.4-2.6 0 0Z', STEM = 'rgb(71 148 67)';
const GROWTHS: Record<Growth, (p: Ctx, colour: Paint) => void> = {
  snowman(p, scarf) {
    p.strokeStyle = 'rgb(111 78 55)'; p.lineWidth = 1.15; line(p, 'M-4.8-8.5L-9.2-11.4M-7.6-10.3L-8.4-12.6M4.8-8.5L9.2-11.4M7.6-10.3L8.4-12.6');
    p.strokeStyle = 'rgb(130 162 192 / .45)'; p.lineWidth = 0.6; for (const [y, r] of [[-5, 6.2], [-13, 4.6]] as const) { p.fillStyle = shaded(p, -1.8, y - 1.6, r * 1.25, [[0, 'rgb(255 255 255)'], [0.7, 'rgb(242 247 252)'], [1, 'rgb(200 219 238)']]); circle(p, 0, y, r); p.stroke(); }
    p.fillStyle = tint(scarf); p.beginPath(); p.roundRect(-4.2, -10.2, 8.4, 2.3, 1.1); p.roundRect(1.4, -9.2, 2.2, 4.8, 0.9); p.fill();
    p.fillStyle = 'rgb(44 48 56)'; for (const [x, y, r] of [[0, -6.4, 0.8], [0, -3.6, 0.8], [-1.6, -13.8, 0.72], [1.6, -13.8, 0.72], [-1.6, -11.6, 0.4], [-0.5, -11.1, 0.4], [0.6, -11.1, 0.4], [1.6, -11.6, 0.4]] as const) circle(p, x, y, r);
    p.fillStyle = 'rgb(242 130 40)'; shape(p, 'M0-13.2L3.4-12.6L0-12Z');
  },
  tulip(p, c) {
    p.fillStyle = 'rgb(103 188 94)'; shape(p, 'M0 0Q-5.8-3.5-4.4-8.5Q-1.2-5.2 0-.5Q1.2-4.8 4.6-8Q5.8-3.2 0 0Z'); p.strokeStyle = STEM; p.lineWidth = 1.2; line(p, 'M0 0V-9.6');
    p.fillStyle = tint(c, 0.88); shape(p, 'M0-8.6Q-4.6-9.8-3.2-14.4Q-1.2-12.4 0-11.6Q1.2-12.4 3.2-14.4Q4.6-9.8 0-8.6Z'); p.fillStyle = tint(c); circle(p, 0, -11.4, 2.4, 3.2); p.fillStyle = tint(PAINT.white, 0.42); circle(p, -0.8, -12.2, 0.7, 1.4, -0.2);
  },
  daisies(p, c) {
    p.fillStyle = 'rgb(94 176 88)'; shape(p, LEAVES); p.strokeStyle = STEM; p.lineWidth = 1;
    for (const [x, y, r] of [[-3.4, -7.2, 2.4], [2.8, -6.2, 2.1], [0.2, -10.6, 2.8]] as const) { p.beginPath(); p.moveTo(0, 0); p.quadraticCurveTo(x * 0.4, y * 0.5, x, y); p.stroke(); p.fillStyle = tint(c === PAINT.flowers[1] ? PAINT.flowers[3] : c, 0.96); for (let k = 0; k < 6; k++) circle(p, x + Math.cos(k / 6 * TURN) * r * 0.85, y + Math.sin(k / 6 * TURN) * r * 0.85, r * 0.55); p.fillStyle = 'rgb(255 217 94)'; circle(p, x, y, r * 0.5); }
  },
  lavender(p) {
    p.fillStyle = 'rgb(90 168 86)'; shape(p, LEAVES); p.strokeStyle = 'rgb(78 150 74)'; p.lineWidth = 0.95;
    for (const [x, h] of [[-4.4, 10.2], [0.3, 13], [4.6, 9.4]] as const) { p.beginPath(); p.moveTo(0, 0); p.lineTo(x, -h); p.stroke(); for (let k = 0; k < 5; k++) { const t = 0.5 + k * 0.125; p.fillStyle = k % 2 ? 'rgb(214 186 255)' : 'rgb(182 146 246)'; circle(p, x * t - 0.95, -h * t, 1.3, 1, -0.4); circle(p, x * t + 0.95, -h * t, 1.3, 1, 0.4); } }
  },
  sunflower(p) {
    p.fillStyle = 'rgb(88 168 82)'; shape(p, LEAVES); p.strokeStyle = STEM; p.lineWidth = 1.4; line(p, 'M0 0V-10.8'); p.fillStyle = 'rgb(255 208 56)'; for (let k = 0; k < 11; k++) { const a = k / 11 * TURN; circle(p, Math.sin(a) * 3.9, -11.2 - Math.cos(a) * 3.9, 1.3, 2.3, a); }
    p.fillStyle = 'rgb(108 66 38)'; circle(p, 0, -11.2, 2.65); p.fillStyle = 'rgb(153 100 61)'; for (const [x, y] of [[-0.8, -11.9], [0.9, -11.5], [0.1, -10.3]] as const) circle(p, x, y, 0.5);
  },
  toadstools(p, c) {
    for (const [x, y, h, r, turn] of [[-2.7, 0, 5.6, 3.8, -0.18], [2.5, 0.4, 8, 4.9, 0.14]] as const) {
      p.save(); p.translate(x, y); p.rotate(turn); p.fillStyle = shaded(p, 0, -h, r * 2.3, [[0, tint(c, 0.34)], [1, tint(c, 0)]]); circle(p, 0, -h, r * 2.3); p.fillStyle = 'rgb(255 244 228)'; p.beginPath(); p.roundRect(-1.1, -h, 2.2, h, 0.9); p.fill();
      p.fillStyle = tint(c); p.beginPath(); p.arc(0, -h + 1, r, Math.PI, 0); p.closePath(); p.fill(); p.fillStyle = tint(PAINT.white, 0.86); circle(p, -r * 0.4, -h - r * 0.24, 0.78); circle(p, r * 0.34, -h - r * 0.08, 0.58); p.restore();
    }
  },
  bellflower(p, c) {
    p.fillStyle = 'rgb(78 156 120)'; shape(p, 'M0 0Q-4.8-2-5.6-4.8Q-1.8-3.6 0-.6Z'); p.strokeStyle = 'rgb(98 184 143)'; p.lineWidth = 1.1; line(p, 'M0 0Q-1-10.5 4.6-11.8');
    for (const [x, y, r] of [[1.2, -8, 2.9], [5, -9, 2.5]] as const) { p.fillStyle = shaded(p, x, y, r * 2.8, [[0, tint(c, 0.38)], [1, tint(c, 0)]]); circle(p, x, y, r * 2.8); p.fillStyle = tint(c, 0.95); p.beginPath(); p.moveTo(x, y - r * 1.1); p.quadraticCurveTo(x + r * 1.15, y, x + r * 0.9, y + r * 0.95); p.lineTo(x - r * 0.9, y + r * 0.95); p.quadraticCurveTo(x - r * 1.15, y, x, y - r * 1.1); p.fill(); p.fillStyle = 'rgb(255 249 214)'; circle(p, x, y + r * 0.95, 0.95); }
  },
  glowcaps(p) {
    for (const [x, y, h, r, turn] of [[-3.6, 0.2, 5.2, 2.4, -0.22], [0, -0.2, 9.2, 3.2, 0.04], [3.6, 0.4, 6.4, 2.7, 0.2]] as const) { p.save(); p.translate(x, y); p.rotate(turn); p.fillStyle = shaded(p, 0, -h, r * 3, [[0, 'rgb(130 248 255 / .4)'], [1, 'rgb(130 248 255 / 0)']]); circle(p, 0, -h, r * 3); p.fillStyle = 'rgb(214 252 255 / .88)'; p.beginPath(); p.roundRect(-0.75, -h, 1.5, h, 0.65); p.fill(); p.fillStyle = 'rgb(116 238 246 / .94)'; p.beginPath(); p.ellipse(0, -h + 0.6, r, r * 0.72, 0, Math.PI, 0); p.closePath(); p.fill(); p.restore(); }
  },
};
/** size: grows from nothing with a small bounce. sway: how far it is leaning. */
export function growth(g: Ctx, which: Growth, x: number, y: number, size: number, sway: number, colour: Paint, alpha: number): void {
  const cold = which === 'snowman', night = BY_NIGHT.includes(which); if (size <= 0.02) return;
  dot(g, x, y + 1.1 * size, (cold ? 7.6 : 5.8) * size, cold ? '72 98 128' : night ? '8 14 28' : '54 82 46', 0.24 * alpha, (cold ? 2.8 : 2.1) * size);
  g.save(); g.translate(x, y); g.rotate(sway); g.scale(size, size); g.globalAlpha = alpha; stamp(g, `${which} ${colour}`, [-16, -24, 32, 26], p => GROWTHS[which](p, colour)); g.restore();
}
/** A thin wisp of cloud. */
export function cloud(g: Ctx, x: number, y: number, rx: number, ry: number, puffs: number, alpha: number): void {
  const c = painted(`cloud ${puffs}`, [-2, -2, 4, 4], 40, p => { p.fillStyle = shaded(p, 0, 0, 1, [[0, tint(PAINT.white, 0.9)], [0.5, tint(PAINT.white, 0.5)], [1, tint(PAINT.white, 0)]]); for (let k = 0; k < puffs; k++) { p.save(); p.translate((k - (puffs - 1) / 2) * 0.6, k % 2 ? -0.25 : 0.15); p.scale(1.05 - k * 0.08, 1.15 - k * 0.1); circle(p, 0, 0, 1); p.restore(); } });
  g.globalAlpha = Math.max(0, Math.min(1, alpha)); g.drawImage(c, x - rx * 2, y - ry * 2, rx * 4, ry * 4); g.globalAlpha = 1;
}

// Pictures a firework can burst into, as dots around the middle: across, down, a colour and a size. Three friendly animal faces and a heart, all made up for WW.
export type Dots = [x: number, y: number, colour: Paint, size: number][];
const round = (x: number, y: number, rx: number, ry: number, from: number, to: number, n: number, colour: Paint, size = 2): Dots => Array.from({ length: n }, (_, k) => { const a = (from + (to - from) * k / Math.max(1, n - 1)) * TURN; return [x + Math.cos(a) * rx, y + Math.sin(a) * ry, colour, size]; });
const both = (d: Dots): Dots => [...d, ...d.map(([x, y, c, s]): Dots[number] => [-x, y, c, s])];
const PINK = '255 206 226', ROSE = '255 128 170', LILAC = '196 176 255', MIST = '236 226 255', MINT = '150 236 206', CREAM = '255 244 236';
const eyes = both([[0.27, 0.02, PAINT.white, 2.9]]), smile = both(round(0.1, 0.3, 0.1, 0.09, 0, 0.5, 4, CREAM, 1.6));
export const BURSTS: Dots[] = [
  [...round(0, 0.2, 0.62, 0.56, -0.19, 0.69, 22, PINK), ...both(round(0.3, -0.78, 0.17, 0.5, 0.3, 1.2, 13, PINK)), ...both([[0.3, -0.72, ROSE, 2.4], [0.44, 0.26, ROSE, 2.8]]), ...eyes, ...smile], // a bunny
  [...round(0, 0.12, 0.7, 0.6, -0.11, 0.61, 20, LILAC), ...round(0, 0.12, 0.7, 0.6, 0.7, 0.8, 4, LILAC), ...both([[0.3, -0.47, LILAC, 2], [0.38, -0.65, LILAC, 2], [0.47, -0.83, LILAC, 2], [0.57, -1, MIST, 2.6], [0.62, -0.78, LILAC, 2], [0.66, -0.56, LILAC, 2], [0.68, -0.34, LILAC, 2], ...([[0.84, 0.16], [1.04, 0.1], [0.84, 0.36], [1.04, 0.42]] as const).map(([x, y]): Dots[number] => [x, y, MIST, 1.6])]), ...eyes, [0, 0.2, ROSE, 2.6], ...smile], // a cat
  [...round(0, 0.1, 0.74, 0.66, 0, 1, 26, MINT), ...both(round(0.6, -0.56, 0.26, 0.26, 0.55, 1.15, 8, MINT)), ...round(0, 0.34, 0.3, 0.22, 0, 1, 11, CREAM, 1.7), ...eyes, [0, 0.26, PAINT.gold, 3]], // a bear
  Array.from({ length: 30 }, (_, k): Dots[number] => { const a = k / 30 * TURN; return [Math.sin(a) ** 3 * 0.92, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16 * 0.92, k % 2 ? ROSE : PINK, 2.3]; }), // a heart
];
