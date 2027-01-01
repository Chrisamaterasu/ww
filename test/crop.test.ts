// Which part of a picture shows at the top, and how it draws in as the page is scrolled.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { aim, crop, shift, shrunk } from '../src/app/crop.ts';
const { assembleThemes } = await import(new URL('../build.mjs', import.meta.url).href) as { assembleThemes(out: string): Promise<unknown> };

const near = (a: number, b: number, what: string) => assert.ok(Math.abs(a - b) < 0.01, `${what}: ${a} is not ${b}`);

test('a picture always fills the top, on any phone and wherever the two of them are', () => {
  for (const [w, h] of [[384, 390], [393, 426], [360, 320], [320, 284], [430, 466], [544, 450], [780, 264]] as const) for (const mid of [0, 0.1, 0.33, 0.5, 0.75, 1]) {
    const { k, x, y } = crop(w, h, mid); assert.ok(x <= 0 && x + 1200 * k >= w - 0.01, `${w}x${h} at ${mid}: a gap at the side`); assert.ok(y <= 0.01, 'a gap above'); near(y + 768 * k, h, 'held at the bottom');
  }
});
test('the two of them stay in sight when the sides are trimmed', () => {
  for (const mid of [0.2, 0.5, 0.74, 0.9]) { const { k, x } = crop(384, 390, mid), on = (x + mid * 1200 * k) / 384; assert.ok(on > 0.15 && on < 0.9, `${mid} ends up at ${on}`); }
});
test('scrolling never leaves a gap, and starts from exactly what was there', () => {
  const full = 390, w = 384;
  for (const mid of [0.2, 0.6, 0.9]) for (const high of [0.3, 0.6, 0.8]) {
    const none = shift(w, full, full, mid, high); near(none.scale, 1, 'scale'); near(none.x, 0, 'x'); near(none.y, 0, 'y');
    let last = shrunk(w, full, mid, high);
    for (let left = full; left >= 64; left -= 2) {
      const c = shrunk(w, left, mid, high); assert.ok(c.x <= 0.01 && c.x + 1200 * c.k >= w - 0.01, 'a gap at the side'); assert.ok(c.y <= 0.01 && c.y + 768 * c.k >= left - 0.01, 'a gap above or below');
      assert.ok(Math.abs(c.y - last.y) < 6 && Math.abs(c.x - last.x) < 6, 'no jumps on the way'); last = c;
    }
  }
});
test('a place noted by hand comes first, then the two of them, then the middle', () => {
  assert.equal(aim({ live: { see: 40, a: [70, 60], b: [80, 62] } }).mid, 0.4); near(aim({ live: { a: [70, 60], b: [80, 62] } }).mid, 0.75, 'between them'); assert.equal(aim({ live: {} }).mid, 0.5); assert.equal(aim(undefined).mid, 0.5);
});
test('only the simple drawings are marked as simple, and a phone without a theme starts with a painted one', async () => {
  const out = await mkdtemp(path.join(tmpdir(), 'ww-')); await assembleThemes(out);
  const all = JSON.parse(await readFile(path.join(out, 'themes/themes.json'), 'utf8')) as { id: string; simple?: true; first?: true }[]; await rm(out, { recursive: true });
  assert.deepEqual(all.filter(t => t.simple).map(t => t.id).sort(), ['harbour', 'storybook']); assert.deepEqual(all.filter(t => t.first).map(t => t.id), ['travels']);
});
