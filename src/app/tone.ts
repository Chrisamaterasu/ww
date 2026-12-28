// The colours all through WW. They come from the picture at the top, unless one is picked by hand or the theme's own are kept,
// and the picture flows on, very softly, behind the whole page. Worked out on the phone, so any picture works, his photos too.
import settings from '../settings.json' with { type: 'json' };
import { hex, type RGB } from './photo.ts';
import { recall, save } from './state.ts';

export type Lab = [lightness: number, a: number, b: number];
export interface Tone { hue: number; strength: number }
const curve = (v: number) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), uncurve = (v: number) => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
export function toLab(c: RGB): Lab {
  const [r, g, b] = c.map(curve) as RGB, l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
function raw([L, a, b]: Lab): RGB {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}
/** Less colourful until a screen can show it, never lighter or darker: how readable something is depends on that. */
export function fromLab([L, a, b]: Lab): RGB {
  for (let k = 1; k > 0; k -= 0.05) { const c = raw([L, a * k, b * k]); if (c.every(v => v > -0.0005 && v < 1.0005)) return c.map(v => uncurve(Math.min(1, Math.max(0, v)))) as RGB; }
  return Array(3).fill(uncurve(L ** 3)) as RGB;
}
const at = (lightness: number, colour: number, hue: number): Lab => [lightness, colour * Math.cos(hue * Math.PI / 180), colour * Math.sin(hue * Math.PI / 180)];

/** How light and how colourful each part of the page is. Only the hue ever changes, so what is readable in one is readable in all. */
const PARTS = {
  light: { page: [0.948, 0.026], card: [0.988, 0.007], 'card-edge': [0.87, 0.042], ink: [0.28, 0.04], 'ink-soft': [0.42, 0.045], line: [0.905, 0.028], accent: [0.44, 0.095], 'accent-ink': [0.995, 0.002], 'accent-soft': [0.915, 0.046], 'accent-soft-ink': [0.35, 0.075], toast: [0.28, 0.04], 'toast-ink': [0.985, 0.008] },
  dark: { page: [0.195, 0.028], card: [0.258, 0.034], 'card-edge': [0.37, 0.044], ink: [0.965, 0.012], 'ink-soft': [0.83, 0.034], line: [0.34, 0.036], accent: [0.83, 0.09], 'accent-ink': [0.26, 0.05], 'accent-soft': [0.35, 0.055], 'accent-soft-ink': [0.945, 0.035], toast: [0.965, 0.012], 'toast-ink': [0.25, 0.03] },
} as const;
export function palette({ hue, strength }: Tone, dark: boolean): Record<string, string> {
  const out: Record<string, string> = {}; for (const [k, [l, c]] of Object.entries(PARTS[dark ? 'dark' : 'light'])) out[k] = hex(fromLab(at(l, c * strength, hue)));
  const low = hex(fromLab(at(dark ? 0.14 : 0.86, 0.04 * strength, hue))), far = hex(fromLab(at(dark ? 0.08 : 0.4, 0.05 * strength, hue)));
  return { ...out, 'shadow-card': `0 2px 0 ${low}, 0 10px 20px -14px ${far}${dark ? 'b3' : '66'}` };
}

/** The colour a picture is mostly made of. Water, sky and leaves count for more than sand, stone, wood and skin, which are in nearly every picture; a real sunset is bright enough to win anyway.
 *  The lower half counts for a little more too: that is the part the page carries on from. */
export function toneOf(d: Uint8ClampedArray, w: number, h: number): Tone {
  const bins = Array<number>(36).fill(0), points: [turn: number, rich: number][] = [];
  for (let i = 0; i < w * h; i++) {
    const c = toLab([d[i * 4]!, d[i * 4 + 1]!, d[i * 4 + 2]!]), rich = Math.hypot(c[1], c[2]), turn = (Math.atan2(c[2], c[1]) * 180 / Math.PI + 360) % 360; if (rich < 0.015) continue;
    points.push([turn, rich]); bins[Math.floor(turn / 10)]! += rich * (0.6 + 0.6 * Math.floor(i / w) / h) * (turn > 25 && turn < 105 && rich < 0.13 ? 0.22 : 1);
  }
  if (points.length < w * h * 0.03) return { hue: 240, strength: 0.5 }; // hardly any colour at all: a quiet blue-grey
  const near = bins.map((_, i) => [-2, -1, 0, 1, 2].reduce((s, k) => s + bins[(i + k + 36) % 36]! * (3 - Math.abs(k)), 0)), top = near.indexOf(Math.max(...near));
  let x = 0, y = 0; for (const k of [-1, 0, 1]) { const a = ((top + k) * 10 + 5) * Math.PI / 180, v = bins[(top + k + 36) % 36]!; x += v * Math.cos(a); y += v * Math.sin(a); }
  const found = (Math.atan2(y, x) * 180 / Math.PI + 360) % 360, like = points.filter(([t]) => Math.abs((t - found + 540) % 360 - 180) < 20), rich = like.reduce((s, [, r]) => s + r / like.length, 0);
  // Grass in the sun is nearly olive, which makes a dull page, and shallow water is nearly green, which stops looking like water.
  const hue = found > 100 && found < 138 ? 138 : found > 165 && found < 212 ? found + (212 - found) * 0.6 : found;
  return { hue: Math.round(hue), strength: +Math.min(1.2, Math.max(0.8, rich / 0.07)).toFixed(2) };
}

export const WASH = { light: { from: 0.88, to: 0.955, main: 0.05, own: 0.35 }, dark: { from: 0.165, to: 0.27, main: 0.045, own: 0.35 } };
/** One soft point of the page behind: mostly the main colour, with a little of what the picture has just there, brought to where words can sit on it. */
export function soft([L, a, b]: Lab, dark: boolean, tone: Tone, own = true): RGB {
  const { from, to, main, own: part } = WASH[dark ? 'dark' : 'light'], [l, x, y] = at(from + (to - from) * Math.min(1, Math.max(0, L)), main * tone.strength, tone.hue), k = own ? part * Math.min(1, 0.09 / (Math.hypot(a, b) || 1)) : 0;
  return fromLab([l, x * (1 - k * 0.7) + a * k, y * (1 - k * 0.7) + b * k]);
}

// ---- on the page

type Picked = 'picture' | 'theme' | keyof typeof settings.tones;
const has = (k: unknown): k is Picked => k === 'picture' || k === 'theme' || (typeof k === 'string' && k in settings.tones);
/** Which colours this phone uses. The picture's, until something else is picked. */
export const picked = (): Picked => { const k = recall<string>('tone'); return has(k) ? k : 'picture'; };
const night = matchMedia('(prefers-color-scheme: dark)'), root = document.documentElement, box = document.createElement('div'); box.className = 'wash'; box.setAttribute('aria-hidden', 'true');
const W = 24, H = 48, HEAD = 0.36;
let view: HTMLImageElement | null = null, seen = recall<Tone>('tone-now'), drawn = '';
/** The last colour found in a picture, for the sample in Settings. */
export const seenTone = (): Tone | null => seen;
export const handTone = (k: string): Tone | undefined => (settings.tones as Record<string, { hue: number; strength: number }>)[k];

function wear(): void {
  const k = picked(), tone = k === 'theme' ? null : k === 'picture' ? seen : handTone(k)!, names = Object.keys(palette({ hue: 0, strength: 1 }, false));
  if (tone) { const p = palette(tone, night.matches); for (const n of names) root.style.setProperty(`--${n}`, p[n]!); root.dataset.tone = k; } else { for (const n of names) root.style.removeProperty(`--${n}`); delete root.dataset.tone; }
}
/** The picture, tiny and blurred, stretched over the whole screen: itself at the top, then its lower part turned over like a reflection, so it carries on where the picture ends. */
function flow(): void {
  const k = picked(), dark = night.matches, key = [k, dark, view?.src.slice(-80), view?.src.length].join(); if (key === drawn) return;
  drawn = key; const old = [...box.children];
  if (k !== 'theme' && view?.naturalWidth) {
    const mid = document.createElement('canvas'), c = document.createElement('canvas'), w = view.naturalWidth, h = view.naturalHeight, top = Math.round(H * HEAD); mid.width = 192; mid.height = 124; c.width = W; c.height = H; c.className = 'fresh';
    const m = mid.getContext('2d')!, g = c.getContext('2d', { willReadFrequently: true })!; m.imageSmoothingQuality = g.imageSmoothingQuality = 'high'; m.drawImage(view, 0, 0, w, h, 0, 0, 192, 124);
    g.drawImage(mid, 0, 0, 192, 124, 0, 0, W, top); g.save(); g.translate(0, H); g.scale(1, -1); g.drawImage(mid, 0, 50, 192, 74, 0, 0, W, H - top); g.restore();
    const p = g.getImageData(0, 0, W, H); let labs = Array.from({ length: W * H }, (_, i) => toLab([p.data[i * 4]!, p.data[i * 4 + 1]!, p.data[i * 4 + 2]!]));
    for (let n = 0; n < 4; n++) labs = labs.map((_, i) => { const x = i % W, y = Math.floor(i / W), s: Lab = [0, 0, 0]; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const q = labs[Math.min(H - 1, Math.max(0, y + b)) * W + Math.min(W - 1, Math.max(0, x + a))]!; for (const z of [0, 1, 2]) s[z]! += q[z]! / 9; } return s; });
    const tone = k === 'picture' ? seen! : handTone(k)!; labs.forEach((l, i) => p.data.set([...soft(l, dark, tone, k === 'picture'), 255], i * 4)); g.putImageData(p, 0, 0); box.append(c);
  }
  if (!box.isConnected) document.body.prepend(box);
  setTimeout(() => { for (const o of old) o.remove(); }, 900);
}

/** Called with each new picture at the top, once it is there. */
export function follow(img: HTMLImageElement): void {
  view = img; const c = document.createElement('canvas'); c.width = 48; c.height = 30; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(img, 0, 0, 48, 30);
  seen = toneOf(g.getImageData(0, 0, 48, 30).data, 48, 30); save('tone-now', seen); wear(); flow();
}
export function pick(k: string): void { if (has(k)) { save('tone', k === 'picture' ? null : k); wear(); flow(); } }
wear(); night.addEventListener('change', () => { wear(); flow(); });
