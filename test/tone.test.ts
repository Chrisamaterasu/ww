import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import settings from '../src/settings.json' with { type: 'json' };

// The page isn't here, so the few things it is asked for while loading are stood in for.
Object.assign(globalThis, { matchMedia: () => ({ matches: false, addEventListener() {} }), localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  document: { documentElement: { style: { setProperty() {}, removeProperty() {} }, dataset: {} }, createElement: () => ({ setAttribute() {}, children: [] }) } });
const { fromLab, palette, soft, toLab, toneOf } = await import('../src/app/tone.ts');
type RGB = [number, number, number];
const lum = (c: RGB) => { const [r, g, b] = c.map(v => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)); return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!; };
const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)) as RGB;
const contrast = (a: RGB, b: RGB) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };
const root = new URL('../', import.meta.url), ids = readdirSync(new URL('themes/', root)).filter(d => existsSync(new URL(`themes/${d}/theme.css`, root)));
const themeColours = (id: string, dark: boolean) => { const [l, d = ''] = readFileSync(new URL(`themes/${id}/theme.css`, root), 'utf8').replace(/\/\*.*?\*\//gs, '').split('@media (prefers-color-scheme: dark)'), read = (css: string) => Object.fromEntries([...css.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})\b/g)].map(m => [m[1]!, m[2]!])); return { ...read(l!), ...(dark && read(d)) } as Record<string, string>; };

test('a colour goes there and back unchanged', () => {
  for (const c of [[12, 200, 180], [255, 255, 255], [0, 0, 0], [122, 74, 0], [200, 90, 140]] as RGB[]) fromLab(toLab(c)).forEach((v, i) => assert.ok(Math.abs(v - c[i]!) < 1, String(c)));
});

const WORDS = [['ink', 'page'], ['ink', 'card'], ['ink-soft', 'page'], ['ink-soft', 'card'], ['accent', 'page'], ['accent', 'card'], ['accent-ink', 'accent'], ['accent-soft-ink', 'accent-soft'], ['ink', 'accent-soft'], ['ink-soft', 'accent-soft'], ['ink', 'line'], ['toast-ink', 'toast']];
for (const dark of [false, true]) test(`every colour a picture can give is readable, ${dark ? 'dark' : 'light'}`, () => {
  const bad = new Set<string>(), themes = ids.map(id => themeColours(id, dark));
  for (let hue = 0; hue < 360; hue += 6) for (const strength of [0.5, 0.8, 1, 1.2]) {
    const p = palette({ hue, strength }, dark), say = (a: string, b: string, c: number, least = 4.5) => { if (c < least) bad.add(`${a} on ${b} ${c.toFixed(2)} at ${hue}`); };
    for (const [a, b] of WORDS) say(a!, b!, contrast(rgb(p[a!]!), rgb(p[b!]!)));
    // What stays as the theme has it: the two people's own colours, and the ring around whatever is chosen by keyboard.
    for (const t of themes) { for (const who of ['person-a', 'person-b']) for (const on of ['card', 'page']) say(who, on, contrast(rgb(t[who]!), rgb(p[on]!))); for (const on of ['person-a-soft', 'person-b-soft']) for (const k of ['ink', 'ink-soft']) say(k, on, contrast(rgb(p[k]!), rgb(t[on]!))); say('focus', 'page', contrast(rgb(t.focus!), rgb(p.page!)), 3); }
  }
  assert.deepEqual([...bad].slice(0, 12), []);
});

for (const dark of [false, true]) test(`words can sit straight on the picture behind the page, ${dark ? 'dark' : 'light'}`, () => {
  const bad = new Set<string>(), points: RGB[] = [[0, 0, 0], [255, 255, 255], [255, 0, 0], [0, 255, 0], [0, 0, 255], [255, 220, 0], [0, 220, 230], [90, 60, 40], [240, 220, 190], [30, 40, 90]];
  for (let hue = 0; hue < 360; hue += 10) for (const strength of [0.8, 1.2]) { const tone = { hue, strength }, p = palette(tone, dark); for (const c of points) for (const own of [true, false]) for (const k of ['ink', 'ink-soft', 'accent']) { const x = contrast(rgb(p[k]!), soft(toLab(c), dark, tone, own)); if (x < 4.5) bad.add(`${k} ${x.toFixed(2)} at ${hue} over ${c}`); } }
  assert.deepEqual([...bad].slice(0, 12), []);
});

test('water, sky and leaves give the colour, not the sand and stone around them', () => {
  const picture = (...parts: [RGB, number][]) => { const d: number[] = []; for (const [c, n] of parts) for (let i = 0; i < n; i++) d.push(...c, 255); return toneOf(new Uint8ClampedArray(d), 10, d.length / 40); };
  const sea = picture([[225, 205, 170], 300], [[60, 170, 180], 180]).hue; assert.ok(sea > 195 && sea < 225, `cove ${sea}`);
  const wood = picture([[150, 110, 70], 300], [[90, 160, 70], 120]).hue; assert.ok(wood >= 130 && wood < 155, `garden ${wood}`);
  const dusk = picture([[245, 130, 50], 300], [[60, 60, 110], 150]).hue; assert.ok(dusk > 40 && dusk < 75, `sunset ${dusk}`);
  assert.equal(picture([[128, 128, 128], 200]).strength, 0.5);
});
test('the colours to pick from are far enough apart to tell one from another', () => {
  const h = Object.values(settings.tones).map(t => t.hue).sort((a, b) => a - b); h.forEach((x, i) => assert.ok((h[(i + 1) % h.length]! - x + 360) % 360 >= 30, String(x)));
});
