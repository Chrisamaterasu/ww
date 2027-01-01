// Keeps the countdown readable on any picture. It looks at what is behind each word, and lays a soft shade over only the patches
// that need one. Worked out on the phone each time the words, the picture or the screen change, so any title fits any picture.
import settings from '../settings.json' with { type: 'json' };
import { blend, DEEP, fine, light, mean, need, PALE, type RGB } from './photo.ts';

type Box = [x: number, y: number, width: number, height: number];
const CELL = 12, PAD = 8, STEP = 2; // all in screen points: the size of a patch, how far around the words it looks, and how often it samples (thin wires and branches count)

/** One value from 0 to 1 per cell: how much shade each patch behind these lines of words needs, with soft edges around it. */
export function shade(d: Uint8ClampedArray, w: number, h: number, lines: Box[], ink: 'dark' | 'light', dim = 1, gold = false): { nx: number; ny: number; over: RGB; map: number[] } {
  const nx = Math.ceil(w / CELL), ny = Math.ceil(h / CELL), ok = fine(ink === 'light', gold);
  const cells = Array.from({ length: nx * ny }, (_, i): RGB[] => {
    const x0 = (i % nx) * CELL, y0 = Math.floor(i / nx) * CELL, out: RGB[] = [];
    if (!lines.some(([x, y, a, b]) => x0 < x + a + PAD && x0 + CELL > x - PAD && y0 < y + b + PAD && y0 + CELL > y - PAD)) return out;
    for (let y = y0; y < Math.min(h, y0 + CELL); y += STEP) for (let x = x0; x < Math.min(w, x0 + CELL); x += STEP) { const k = (y * w + x) * 4; out.push([d[k]! * dim, d[k + 1]! * dim, d[k + 2]! * dim]); }
    return out;
  });
  // Nearly black or nearly white, with a little of the picture's own colour, so a dark roof stays brown and a dark sky stays blue.
  const all = cells.flat(), over = all.length ? blend(ink === 'light' ? DEEP : PALE, mean(all), gold ? 0.1 : 0.22) : DEEP, laid = over.map(v => v * dim) as RGB;
  let map = cells.map(c => (c.length ? need(c, laid, ok, 0.03, gold ? 0.92 : 0.8) : 0));
  const near = (m: number[], reach: number, pick: (v: number[]) => number) => m.map((_, i) => {
    const x = i % nx, y = Math.floor(i / nx), v: number[] = [];
    for (let b = -reach; b <= reach; b++) for (let a = -reach; a <= reach; a++) v.push(m[Math.min(ny - 1, Math.max(0, y + b)) * nx + Math.min(nx - 1, Math.max(0, x + a))]!);
    return pick(v);
  });
  if (!map.some(Boolean)) return { nx, ny, over, map };
  // It spreads as far as the softening will pull it back in, so what is right behind the words never ends up with too little.
  map = near(map, 2, v => Math.max(...v));
  for (let k = 0; k < 2; k++) map = near(map, 1, v => v.reduce((s, x) => s + x / v.length, 0));
  return { nx, ny, over, map };
}

/** Where the big words on the picture are, line by line. */
export function wordBoxes(head: Element): DOMRect[] {
  const out: DOMRect[] = [];
  for (const e of head.querySelectorAll('.count, .count-words, .saying, h1')) {
    const walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    for (let t = walk.nextNode(); t; t = walk.nextNode()) if (t.textContent!.trim()) { const r = document.createRange(); r.selectNodeContents(t); out.push(...r.getClientRects()); }
  }
  return out.filter(r => r.width > 1);
}

const done = new WeakMap<Element, string>();
/** Shades one picture layer for the words now on the screen. Does nothing if neither has changed. */
export function shadeWords(box: HTMLElement, layer: HTMLElement): void {
  const head = box.parentElement, view = layer.querySelector<HTMLImageElement>('.view'), canvas = layer.querySelector<HTMLCanvasElement>('.shade'); if (!head || !view || !canvas) return;
  const at = box.getBoundingClientRect(), w = Math.round(at.width), h = Math.round(at.height); if (!w || !h || !view.complete || !view.naturalWidth) return;
  const ink = layer.dataset.ink === 'dark' ? 'dark' : 'light', dim = ink === 'dark' ? parseFloat(getComputedStyle(head).getPropertyValue('--scene-dim')) || 1 : 1;
  const lines = wordBoxes(head).map(r => [r.x - at.x, r.y - at.y, r.width, r.height].map(Math.round) as Box), gold = !!head.querySelector('.saying'), key = JSON.stringify([view.src.slice(-60), view.src.length, ink, dim, gold, w, h, lines]);
  if (done.get(layer) === key) return;
  done.set(layer, key);
  const copy = document.createElement('canvas'), g = copy.getContext('2d', { willReadFrequently: true })!; copy.width = w; copy.height = h;
  const { width: W, height: H } = settings.scenes, s = Math.max(w / W, h / H); g.drawImage(view, (w - W * s) / 2, h - H * s, W * s, H * s); // the same crop as the page: filled, and held at the bottom
  const { nx, ny, over, map } = shade(g.getImageData(0, 0, w, h).data, w, h, lines, ink, dim, gold);
  canvas.width = nx; canvas.height = ny;
  const p = new ImageData(nx, ny); map.forEach((t, i) => p.data.set([...over, t * 255], i * 4)); canvas.getContext('2d')!.putImageData(p, 0, 0);
}
