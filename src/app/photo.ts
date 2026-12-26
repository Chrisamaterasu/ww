// Gets a photo ready to sit behind the countdown: cropped, painted if wanted, and checked so the words stay readable.
// Everything happens on the phone. Redrawing also drops the location and every other hidden detail.
import settings from '../settings.json' with { type: 'json' };
import { brush, grade } from './paint.ts';

export interface Look { painted: boolean; part: 'top' | 'middle' | 'bottom' }
export interface Framed { data: string; ink: 'dark' | 'light'; ground: string; sky: string; when: 'day' | 'night' }
const { width: W, height: H } = settings.scenes;
type RGB = [number, number, number];
const DARK: RGB = [38, 31, 60], PALE: RGB = [255, 250, 238], DEEP: RGB = [12, 13, 22]; // nearly black, so a darkened sky stays its own colour

const hex = (c: RGB) => '#' + c.map(v => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('');
const blend = (a: RGB, b: RGB, t: number): RGB => [0, 1, 2].map(i => a[i]! * (1 - t) + b[i]! * t) as RGB;
const linear = (v: number) => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
export const light = (c: RGB) => 0.2126 * linear(c[0]) + 0.7152 * linear(c[1]) + 0.0722 * linear(c[2]);

/** Every nth point in a part of the picture, given as shares of its width and height. */
function points(d: Uint8ClampedArray, x0: number, y0: number, x1: number, y1: number, step = 12): RGB[] {
  const out: RGB[] = [];
  for (let y = Math.floor(y0 * H); y < y1 * H; y += step) for (let x = Math.floor(x0 * W); x < x1 * W; x += step) { const i = (y * W + x) * 4; out.push([d[i]!, d[i + 1]!, d[i + 2]!]); }
  return out;
}
const mean = (list: RGB[]): RGB => list.reduce<RGB>((s, c) => [s[0] + c[0] / list.length, s[1] + c[1] / list.length, s[2] + c[2] / list.length], [0, 0, 0]);

const fine = (night: boolean) => (l: number) => (night ? l <= 0.145 : l >= 0.32);
/** How much veil it takes before almost every one of these points is safe to put words on. */
function need(behind: RGB[], veil: RGB, ok: (l: number) => boolean, slack = 0.025): number {
  for (let t = 0; t < 0.8; t += 0.04) if (behind.filter(c => !ok(light(blend(c, veil, t)))).length <= behind.length * slack) return t;
  return 0.8;
}
/** Dark or light words, whichever needs the thinner veil over the picture to reach 4.5 to 1 almost everywhere behind them.
 *  A pale veil washes a photo out, so it has to be clearly the thinner one, and more so for an evening picture. */
export function readable(behind: RGB[], night: boolean): { ink: 'dark' | 'light'; veil: number } {
  const dark = need(behind, PALE, fine(false)), pale = need(behind, DARK, fine(true));
  return dark < pale - (night ? 0.4 : 0.08) ? { ink: 'dark', veil: dark } : { ink: 'light', veil: pale };
}

const ease = (from: number, to: number, v: number) => { const t = Math.min(1, Math.max(0, (v - from) / (to - from))); return t * t * (3 - 2 * t); };
/** Veils only the patches that need it, with soft edges, and only where the words go, so the rest of the picture keeps its
 *  own light. The buttons along the top have a backing of their own. */
export function wash(d: Uint8ClampedArray, ink: 'dark' | 'light', w = W, h = H): void {
  const over = ink === 'dark' ? PALE : DEEP, ok = fine(ink === 'light'), size = 40, nx = Math.ceil(w / size), ny = Math.ceil(h / size);
  const at = (m: number[], x: number, y: number) => m[Math.min(ny - 1, Math.max(0, y)) * nx + Math.min(nx - 1, Math.max(0, x))]!;
  const around = (m: number[], pick: (near: number[]) => number) => m.map((_, i) => pick([-1, 0, 1].flatMap(b => [-1, 0, 1].map(a => at(m, (i % nx) + a, Math.floor(i / nx) + b)))));
  let map = Array.from({ length: nx * ny }, (_, i) => {
    const cell: RGB[] = [], x0 = (i % nx) * size, y0 = Math.floor(i / nx) * size;
    for (let y = y0; y < Math.min(h, y0 + size); y += 5) for (let x = x0; x < Math.min(w, x0 + size); x += 5) { const k = (y * w + x) * 4; cell.push([d[k]!, d[k + 1]!, d[k + 2]!]); }
    return need(cell, over, ok, 0.04);
  });
  map = around(map, near => Math.max(...near)); // reach a little past each bright patch, then soften the edges
  for (let k = 0; k < 2; k++) map = around(map, near => near.reduce((s, v) => s + v / near.length, 0));
  const across = Array.from({ length: w }, (_, x) => 1 - 0.92 * ease(0.56, 0.8, x / w));
  for (let y = 0; y < h; y++) {
    const down = (0.25 + 0.75 * ease(0.06, 0.2, y / h)) * (1 - ease(0.56, 0.76, y / h)); if (y > h / 2 && down <= 0) break;
    const v = y / size - 0.5, y0 = Math.floor(v), fy = v - y0;
    for (let x = 0; x < w; x++) {
      const u = x / size - 0.5, x0 = Math.floor(u), fx = u - x0;
      const t = down * across[x]! * ((at(map, x0, y0) * (1 - fx) + at(map, x0 + 1, y0) * fx) * (1 - fy) + (at(map, x0, y0 + 1) * (1 - fx) + at(map, x0 + 1, y0 + 1) * fx) * fy);
      if (t > 0) { const i = (y * w + x) * 4; for (let c = 0; c < 3; c++) d[i + c] = d[i + c]! * (1 - t) + over[c]! * t; }
    }
  }
}
/** Only a first guess, shown as a choice: dark all over, or a dark sky that isn't the deep blue of a clear day. */
function evening(all: RGB[], sky: RGB[]): boolean {
  const s = mean(sky); return light(mean(all)) < 0.15 || (light(s) < 0.27 && !(s[2] > s[0] * 1.7 && light(mean(all)) > 0.2));
}

export async function open(file: Blob): Promise<HTMLImageElement | null> {
  const url = URL.createObjectURL(file), i = new Image();
  try { i.src = url; await i.decode(); return i; } catch { return null; } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
}

export function frame(img: HTMLImageElement, look: Look): Framed {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true })!, s = Math.max(W / img.naturalWidth, H / img.naturalHeight), w = img.naturalWidth * s, h = img.naturalHeight * s;
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, (W - w) / 2, (H - h) * { top: 0, middle: 0.5, bottom: 1 }[look.part], w, h);
  const p = g.getImageData(0, 0, W, H);
  if (look.painted) { brush(p, 7); brush(p, 5); grade(p); g.putImageData(p, 0, 0); }
  const when = evening(points(p.data, 0, 0, 1, 1, 24), points(p.data, 0, 0, 1, 0.4, 24)) ? 'night' : 'day';
  const { ink, veil } = readable(points(p.data, 0.04, 0.12, 0.68, 0.6), when === 'night');
  if (veil) { wash(p.data, ink); g.putImageData(p, 0, 0); }
  // The paper hill in front borrows the photo's own foreground colour, deepened a little.
  return { data: c.toDataURL('image/jpeg', look.painted ? 0.8 : 0.78), ink, when, ground: hex(blend(mean(points(p.data, 0, 0.72, 1, 1)), DARK, 0.42)), sky: hex(mean(points(p.data, 0, 0, 1, 0.05))) };
}
