// Makes the PNG copies that phones and the widget need, from each theme's own SVG files. "npm run art".
import { chromium } from 'playwright';
import { existsSync, readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const themes = fileURLToPath(new URL('../themes/', import.meta.url));
const b = await chromium.launch(), page = await b.newPage();
const png = async (from, to, size, high = size) => {
  await page.setViewportSize({ width: size, height: high });
  await page.setContent(`<style>*{margin:0}img{display:block;width:${size}px;height:${high}px}</style><img src="data:image/svg+xml;base64,${readFileSync(from).toString('base64')}">`);
  await page.locator('img').evaluate(i => i.decode());
  writeFileSync(to, await page.screenshot({ omitBackground: true }));
};
for (const t of readdirSync(themes)) {
  const dir = `${themes}${t}/`;
  if (existsSync(`${dir}icon.svg`)) for (const [n, s] of [['icon-192', 192], ['icon-512', 512], ['apple-touch-icon', 180]]) await png(`${dir}icon.svg`, `${dir}${n}.png`, s);
  if (existsSync(`${dir}stickers`)) {
    mkdirSync(`${dir}stickers/png`, { recursive: true }); rmSync(`${dir}pair/png`, { recursive: true, force: true }); mkdirSync(`${dir}pair/png`, { recursive: true });
    for (const f of readdirSync(`${dir}pair`).filter(f => f.endsWith('.svg'))) await png(`${dir}pair/${f}`, `${dir}pair/png/${f}`.replace(/svg$/, 'png'), 354, 216);
    for (const f of readdirSync(`${dir}stickers`).filter(f => f.endsWith('.svg'))) await png(`${dir}stickers/${f}`, `${dir}stickers/png/${f.slice(0, -4)}.png`, 180);
  }
}
await b.close(); console.log('PNG copies made');
