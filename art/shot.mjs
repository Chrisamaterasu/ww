// Renders a local page or a set of images to PNG. Used for artwork and for checking screens.
import { chromium } from 'playwright';
const [html, png, w = '900', h = '700'] = process.argv.slice(2);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +w, height: +h } });
await p.goto(html); await p.waitForTimeout(150); await p.screenshot({ path: png }); await b.close();
