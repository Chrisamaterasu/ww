// Which part of a wide picture shows at the top, and how it draws in as the page is scrolled. The picture, the shade behind the words and
// everything that moves all ask here, so they always line up.
import settings from '../settings.json' with { type: 'json' };
import type { ScenePhoto } from '../core/types.ts';

const { width: W, height: H } = settings.scenes, MIDDLE = 0.56; // how far across the screen the two of them stand: a little right of the middle, clear of the words
const between = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** k: screen points to one of the picture's. x and y: where its corner goes. */
export interface Crop { k: number; x: number; y: number }
/** Fills the space and is held at the bottom. mid: what to keep in sight, as a share of the picture's width. */
export function crop(w: number, h: number, mid: number): Crop {
  const k = Math.max(w / W, h / H), over = W * k - w, x = over > 0.5 ? between(mid * W * k - w * MIDDLE, 0, over) : 0;
  return { k, x: x && -x, y: h - H * k };
}
/** The same picture with only this much of its height left: it zooms out until all of its width shows, then closes in on the two of them. */
export function shrunk(w: number, h: number, mid: number, high: number): Crop {
  const c = crop(w, h, mid), tall = H * c.k;
  return { ...c, y: between(h / 2 - high * tall, h - tall, 0) };
}
/** How to move a layer that was laid out at its full height so that it looks like that. */
export function shift(w: number, full: number, left: number, mid: number, high: number): { x: number; y: number; scale: number } {
  const a = crop(w, full, mid), b = shrunk(w, left, mid, high), scale = b.k / a.k;
  return { x: b.x - a.x * scale, y: b.y - a.y * scale, scale };
}
/** What to keep in sight: what was noted for the picture by hand, or the two of them, or the middle. */
export function aim(p?: Pick<ScenePhoto, 'live'>): { mid: number; high: number } {
  const { a, b, see } = p?.live ?? {}, both = [a, b].filter(x => x !== undefined), mean = (i: 0 | 1) => both.reduce((s, x) => s + x[i], 0) / both.length / 100;
  return { mid: see !== undefined ? see / 100 : both.length ? mean(0) : 0.5, high: both.length ? mean(1) - 0.07 : 0.6 };
}
