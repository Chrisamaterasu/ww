import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import settings from '../src/settings.json' with { type: 'json' };

const { STYLES, WORN, CLOTHES, POSES } = await import(new URL('../art/pair.mjs', import.meta.url).href);
const root = new URL('../', import.meta.url), read = (p: string) => readFileSync(new URL(p, root), 'utf8');
const ids = readdirSync(new URL('themes/', root)).filter(d => existsSync(new URL(`themes/${d}/theme.json`, root)));
const values = (css: string) => Object.fromEntries([...css.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(m => [m[1]!, m[2]!]));
function modes(id: string) {
  const css = read(`themes/${id}/theme.css`).replace(/\/\*.*?\*\//gs, ''), [light, dark = ''] = css.split('@media (prefers-color-scheme: dark)');
  return { light: values(light!), dark: { ...values(light!), ...values(dark) } };
}
const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };

/** Words on background. All must reach 4.5 to 1. Kept in step with the table in THEMES.md. */
const TEXT = [['ink', 'page'], ['ink', 'card'], ['ink-soft', 'page'], ['ink-soft', 'card'], ['accent', 'page'], ['accent', 'card'], ['accent-ink', 'accent'], ['accent-soft-ink', 'accent-soft'],
  ['person-a', 'card'], ['person-b', 'card'], ['person-a', 'page'], ['person-b', 'page'], ['person-a', 'person-a-soft'], ['person-b', 'person-b-soft'], ['ink', 'person-a-soft'], ['ink', 'person-b-soft'], ['ink-soft', 'person-a-soft'], ['ink-soft', 'person-b-soft'], ['ink', 'line'],
  ['free-ink', 'free'], ['light-ink', 'light'], ['steady-ink', 'steady'], ['busy-ink', 'busy'], ['flat-ink', 'flat'], ['leave-ink', 'leave'], ['away-ink', 'away'],
  ['glow-ink', 'glow'], ['note-ink', 'note'], ['toast-ink', 'toast']];

test('every choice of character is one that is drawn, and nothing drawn is left out', () => {
  assert.deepEqual([Object.keys(settings.couple), Object.keys(settings.hair), Object.keys(settings.wears), POSES], [STYLES, WORN, CLOTHES, ['dawn', 'day', 'dusk', 'night', 'party']]);
});
for (const id of ids) {
  test(`theme ${id}: every value present, in light and dark`, () => {
    const wanted = Object.keys(modes('storybook').light), have = modes(id).light;
    assert.deepEqual(wanted.filter(k => !(k in have)), []);
  });
  for (const mode of ['light', 'dark'] as const) test(`theme ${id}: readable in ${mode}`, () => {
    const v = modes(id)[mode], bad = TEXT.map(([a, b]) => [a, b, contrast(v[a!]!, v[b!]!)] as const).filter(x => !(x[2] >= 4.5));
    assert.deepEqual(bad.map(([a, b, c]) => `${a} on ${b} is ${c.toFixed(2)}`), []);
    assert.ok(contrast(v.focus!, v.page!) >= 3 && contrast(v.focus!, v.card!) >= 3, 'focus ring');
  });
  test(`theme ${id}: files, touch size, stickers and labels`, () => {
    const own = JSON.parse(read(`themes/${id}/theme.json`)), info = own.extends ? { ...JSON.parse(read(`themes/${own.extends}/theme.json`)), ...own } : own;
    const couples = Object.keys(settings.couple).flatMap(c => Object.keys(settings.hair).flatMap(h => Object.keys(settings.wears).flatMap(w => ['dawn', 'day', 'dusk', 'night', 'party'].map(p => `${c}-${h}-${w}-${p}`))));
    const has = (f: string) => existsSync(new URL(`themes/${id}/${f}`, root)) || (own.extends && existsSync(new URL(`themes/${own.extends}/${f}`, root)));
    const css = read(`themes/${id}/theme.css`), files = [...css.matchAll(/url\("([^"]+)"\)/g)].map(m => m[1]!);
    files.push('symbols.svg', 'icon.svg', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', ...info.stickers.flatMap((s: { id: string }) => [`stickers/${s.id}.svg`, `stickers/png/${s.id}.png`]), ...couples.map(p => `pair/png/${p}.png`));
    assert.deepEqual(files.filter(f => !has(f)), []);
    assert.ok(parseFloat(modes(id).light.touch!) >= 44, 'touch targets of at least 44 px');
    // Dark words on the bright pictures, pale words on the dark ones.
    const lights = ['dawn', 'day', 'dusk', 'night'], v = modes(id).light;
    for (const l of lights) assert.ok(contrast(v[`scene-ink-${l === 'dawn' || l === 'day' ? 'day' : 'night'}`]!, info.skies[l]) >= 4.5, `words on the ${l} sky`);
    assert.deepEqual([...couples.map(p => `pair/${p}.svg`), ...lights.flatMap(l => info.scenes.map((s: { id: string }) => `scenes/${s.id}-${l}.svg`))].filter(f => !has(f)), []);
    for (const h of settings.feelings.how) assert.ok(info.stickers.some((s: { id: string }) => s.id === h.sticker), h.sticker);
    for (const k of Object.keys(info.labels)) assert.ok(k in settings.labels, k);
    for (const w of ['light', 'dark']) { const x = info.widget[w]; for (const bg of ['top', 'bottom']) for (const c of ['ink', 'soft']) assert.ok(contrast(x[c], x[bg]) >= 4.5, `widget ${w} ${c} on ${bg}`); }
    for (const [k, [bg, fg]] of Object.entries(info.widget.levels as Record<string, string[]>)) assert.ok(contrast(bg!, fg!) >= 4.5, `widget ${k}`);
  });
}

test('no visual values outside the theme folder', () => {
  const css = read('src/app/layout.css').replace(/\/\*.*?\*\//gs, '');
  const colour = /#[0-9a-f]{3,8}\b|\b(rgb|hsl|oklch|lab)a?\(|:\s*(white|black|red|grey|gray)\b/i;
  assert.doesNotMatch(css.replace(/#(app|sheet-root|symbols)\b/g, ''), colour);
  assert.deepEqual([...css.matchAll(/font-family:\s*([^;}]+)/g)].map(m => m[1]!.trim()).filter(f => !f.startsWith('var(')), []);
  // 1px hides text for screen readers; 16px stops iPhones zooming into a text box.
  assert.deepEqual([...css.matchAll(/\b[\d.]+px/g)].map(m => m[0]).filter(x => x !== '1px' && x !== '16px'), []);
  // The small drawings for the moving pictures are made by code, so their colours live with them, as in any other drawing.
  for (const f of readdirSync(new URL('src/app/', root), { recursive: true }).map(f => String(f).replaceAll('\\', '/')).filter(f => f.endsWith('.ts') && f !== 'living/draw.ts'))
    assert.doesNotMatch(read(`src/app/${f}`).replace(/&#\$?\{?/g, '').replace(/'#[\w-]+'|"#[\w-]+"|\$\('#[^']+'\)|`#\$/g, ''), colour, f);
  const known = modes('storybook').light;
  assert.deepEqual([...new Set([...css.matchAll(/var\(--([\w-]+)/g)].map(m => m[1]!))].filter(k => !(k in known) && !k.startsWith('safe-') && !['up', 'gone', 'fade'].includes(k)), []); // those three say how far the picture has drawn in
});

test('every symbol the app asks for exists', () => {
  const have = new Set([...read('themes/storybook/symbols.svg').matchAll(/id="([\w-]+)"/g)].map(m => m[1]!));
  const asked = new Set<string>([...Object.keys(settings.labels).map(k => `type-${k}`), ...['free', 'light', 'steady', 'busy', 'flat', 'leave', 'away'].map(k => `level-${k}`)]);
  for (const f of readdirSync(new URL('src/app/', root), { recursive: true }).map(String).filter(f => f.endsWith('.ts'))) for (const m of read(`src/app/${f}`).matchAll(/icon\('([\w-]+)'\)/g)) asked.add(m[1]!);
  assert.deepEqual([...asked].filter(k => !have.has(k)), []);
});
