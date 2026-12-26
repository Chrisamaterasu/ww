// Gets a photo ready to sit behind the countdown: cropped, painted if wanted, and checked so the words stay readable.
// Everything happens on the phone. Redrawing also drops the location and every other hidden detail.
import settings from '../settings.json' with { type: 'json' };
import { brush, grade } from './paint.ts';

export interface Look { painted: boolean; part: 'top' | 'middle' | 'bottom' }
export interface Framed { data: string; ink: 'dark' | 'light'; ground: string; sky: string; when: 'day' | 'night' }
const { width: W, height: H } = settings.scenes;
type RGB = [number, number, number];
const DARK: RGB = [38, 31, 60], PALE: RGB = [255, 250, 238];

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

/** Dark or light words, whichever needs the thinner veil over the picture to reach 4.5 to 1 almost everywhere behind them.
 *  A pale veil washes a photo out, so it has to be clearly the thinner one, and more so for an evening picture. */
export function readable(behind: RGB[], night: boolean): { ink: 'dark' | 'light'; veil: number } {
  const need = (veil: RGB, ok: (l: number) => boolean) => {
    for (let t = 0; t < 0.8; t += 0.04) if (behind.filter(c => !ok(light(blend(c, veil, t)))).length <= behind.length * 0.025) return t;
    return 0.8;
  };
  const dark = need(PALE, l => l >= 0.32), pale = need(DARK, l => l <= 0.145);
  return dark < pale - (night ? 0.4 : 0.08) ? { ink: 'dark', veil: dark } : { ink: 'light', veil: pale };
}

const ease = (from: number, to: number, v: number) => { const t = Math.min(1, Math.max(0, (v - from) / (to - from))); return t * t * (3 - 2 * t); };
/** Full strength behind the words, thinning out to the right and towards the bottom. */
function wash(d: Uint8ClampedArray, over: RGB, veil: number): void {
  const across = Array.from({ length: W }, (_, x) => 1 - 0.7 * ease(0.58, 0.92, x / W));
  for (let y = 0; y < H; y++) { const down = veil * (1 - ease(0.52, 0.84, y / H)); if (down <= 0) break; for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, t = down * across[x]!; for (let c = 0; c < 3; c++) d[i + c] = d[i + c]! * (1 - t) + over[c]! * t; } }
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
  const { ink, veil } = readable(points(p.data, 0.04, 0.12, 0.68, 0.6), when === 'night'), over = ink === 'dark' ? PALE : DARK;
  if (veil) { wash(p.data, over, veil); g.putImageData(p, 0, 0); }
  // The paper hill in front borrows the photo's own foreground colour, deepened a little.
  return { data: c.toDataURL('image/jpeg', look.painted ? 0.8 : 0.78), ink, when, ground: hex(blend(mean(points(p.data, 0, 0.72, 1, 1)), DARK, 0.42)), sky: hex(mean(points(p.data, 0, 0, 1, 0.05))) };
}
