// Draws the storybook sticker set. Run "npm run art" after changing anything here.
// One style: 120 x 120, cocoa outline, small friendly face, white cut-out edge.
import { writeFileSync, mkdirSync } from 'node:fs';
const INK = '#3b2f2a', out = new URL('../themes/storybook/stickers/', import.meta.url);
mkdirSync(out, { recursive: true });

const at = (x, y, inner, extra = '') => `<g transform="translate(${x} ${y})${extra}">${inner}</g>`;
const face = (x, y, { eyes = 'open', mouth = 'smile', gap = 8, cheeks = true } = {}) => {
  const e = {
    open: `<circle cx="${-gap}" cy="0" r="2.7"/><circle cx="${gap}" cy="0" r="2.7"/>`,
    shut: `<path d="M${-gap - 4} 0q4 4 8 0M${gap - 4} 0q4 4 8 0" fill="none" stroke="${INK}" stroke-width="2.6"/>`,
    happy: `<path d="M${-gap - 4} 1q4-5 8 0M${gap - 4} 1q4-5 8 0" fill="none" stroke="${INK}" stroke-width="2.6"/>`,
    dizzy: `<path d="M${-gap - 3}-3l6 6m0-6l-6 6M${gap - 3}-3l6 6m0-6l-6 6" fill="none" stroke="${INK}" stroke-width="2.4"/>`,
    low: `<path d="M${-gap - 4}-2h8M${gap - 4}-2h8" fill="none" stroke="${INK}" stroke-width="2.6"/><circle cx="${-gap}" cy="0.8" r="2.3"/><circle cx="${gap}" cy="0.8" r="2.3"/>`,
  }[eyes];
  const m = {
    smile: 'M-4.5 6q4.5 5 9 0', grin: 'M-5.5 5.5q5.5 9 11 0z', flat: 'M-4 8h8', wobble: 'M-6 8q3-3 6 0t6 0', oh: '', small: 'M-3 7q3 3 6 0',
  }[mouth];
  return at(x, y, `<g fill="${INK}" stroke="none">${e}</g>` +
    (mouth === 'oh' ? `<ellipse cx="0" cy="8" rx="2.8" ry="3.4" fill="${INK}" stroke="none"/>`
      : `<path d="${m}" fill="${mouth === 'grin' ? '#8f3f4e' : 'none'}" stroke-width="2.6"/>`) +
    (cheeks ? `<g fill="#ef8f7c" opacity=".55" stroke="none"><circle cx="${-gap - 6}" cy="6" r="3.6"/><circle cx="${gap + 6}" cy="6" r="3.6"/></g>` : ''));
};
const CLOUD = 'M-34 18a16 16 0 0 1 2-31a22 22 0 0 1 40-8a17 17 0 0 1 26 15a12.6 12.6 0 0 1-2 24z';
const cloud = (x, y, s, fill) => `<path d="${CLOUD}" transform="translate(${x} ${y}) scale(${s})" fill="${fill}" vector-effect="non-scaling-stroke"/>`;
const drop = (x, y, s = 1) => `<path d="M0-8c4 6 6 8 6 11.500a6 6 0 0 1-12 0c0-3.500 2-5.500 6-11.500z" transform="translate(${x} ${y}) scale(${s})" fill="#8dbcdf" vector-effect="non-scaling-stroke"/>`;
const rays = (cx, cy, r1, r2, n, w, fill) => Array.from({ length: n }, (_, i) =>
  `<rect x="${-w / 2}" y="${-r2}" width="${w}" height="${r2 - r1}" rx="${w / 2}" transform="translate(${cx} ${cy}) rotate(${(360 / n) * i})" fill="${fill}"/>`).join('');

/** edge: outline shapes for the white border. art: the drawing. */
const set = {
  sunny: [`<circle cx="60" cy="60" r="44"/>`,
    rays(60, 60, 33, 49, 12, 8.5, '#f3a63b') + `<circle cx="60" cy="60" r="29" fill="#fbcb55"/><path d="M41 49a22 22 0 0 1 16-11" fill="none" stroke="#fff3c9" stroke-width="4"/>` + face(60, 58, { eyes: 'happy', mouth: 'grin', gap: 10 })],
  'sunny-spells': [`<circle cx="70" cy="44" r="33"/>${cloud(55, 74, 1.12, '')}`,
    rays(70, 44, 25, 37, 12, 7, '#f3a63b') + `<circle cx="70" cy="44" r="22" fill="#fbcb55"/>` + cloud(55, 74, 1.12, '#fffdf6') + `<path d="M31 88h45" stroke="#dbe4ea" stroke-width="5"/>` + face(56, 72, { mouth: 'smile' })],
  cloudy: [cloud(80, 38, 0.66, '') + cloud(54, 68, 1.25, ''),
    cloud(80, 38, 0.66, '#cbd9e4') + cloud(54, 68, 1.25, '#fffdf6') + `<path d="M26 84h50" stroke="#dbe4ea" stroke-width="5"/>` + face(55, 66, { mouth: 'small' })],
  drizzle: [cloud(60, 46, 1.25, '') + `<path d="M34 78h52l-6 26h-40z"/>`,
    drop(38, 88) + drop(60, 98) + drop(82, 88) + cloud(60, 46, 1.25, '#c3d3e2') + `<path d="M32 62h50" stroke="#aabfd2" stroke-width="5"/>` + `<path d="M48 37l8-3M74 37l-8-3" stroke-width="2.600"/>` + face(61, 45, { mouth: 'small', gap: 9 })],
  storm: [cloud(60, 44, 1.3, '') + `<path d="M52 66h26l-8 16h12l-30 30l8-22h-14z"/>`,
    `<path d="M56 64h20l-8 16h13l-29 29l8-21h-13z" fill="#fbcb55"/>` + cloud(60, 44, 1.3, '#8f9bb0') + `<path d="M30 61h54" stroke="#7785a0" stroke-width="5"/><path d="M46 36l9-4M77 36l-9-4" stroke-width="3"/>` + face(61, 44, { mouth: 'wobble' })],
  rainbow: [`<path d="M14 84a46 46 0 0 1 92 0z"/>${cloud(28, 86, 0.6, '')}${cloud(92, 86, 0.6, '')}`,
    `<path d="M14 84a46 46 0 0 1 92 0z" fill="#d9657a"/><path d="M23 84a37 37 0 0 1 74 0z" fill="#f3a63b" stroke="none"/><path d="M31 84a29 29 0 0 1 58 0z" fill="#fbdc7c" stroke="none"/><path d="M39 84a21 21 0 0 1 42 0z" fill="#8dbd7a" stroke="none"/><path d="M47 84a13 13 0 0 1 26 0z" fill="#fffdf6"/>` + cloud(28, 86, 0.6, '#fffdf6') + cloud(92, 86, 0.6, '#fffdf6') + face(28, 86, { gap: 6, mouth: 'smile', cheeks: false }) + face(92, 86, { gap: 6, eyes: 'happy', mouth: 'smile', cheeks: false })],
  foggy: [`<path d="M28 94v-36a32 32 0 0 1 64 0v36z"/><rect x="12" y="62" width="96" height="38" rx="16"/>`,
    `<path d="M30 96v-38a30 30 0 0 1 60 0v38z" fill="#b9a7cf"/>` + face(60, 50, { eyes: 'low', mouth: 'wobble' }) +
    `<rect x="12" y="66" width="74" height="13" rx="6.5" fill="#f1f4f6"/><rect x="36" y="77" width="72" height="13" rx="6.5" fill="#dde6ec"/><rect x="16" y="88" width="70" height="13" rx="6.5" fill="#f1f4f6"/>`],
  'snowed-under': [`<path d="M10 100c0-26 22-44 50-44s50 18 50 44z"/><path d="M38 60a22 24 0 0 1 44 0z"/><circle cx="60" cy="25" r="8"/>`,
    `<path d="M39 60a21 28 0 0 1 42 0z" fill="#c8556c"/><path d="M46 43q14-7 28 0" fill="none" stroke="#fbd9c8" stroke-width="4"/><circle cx="60" cy="26" r="8" fill="#fffdf6"/><rect x="33" y="54" width="54" height="13" rx="6.500" fill="#fffdf6"/><path d="M10 100c0-20 12-26 26-24c6-10 40-10 48 0c14-2 26 4 26 24z" fill="#eef5fa"/><path d="M33 68h54v14h-54z" fill="#f6d3b3" stroke="none"/><path d="M33 66v12M87 66v12"/><path d="M10 100c0-20 12-26 26-23c6 8 40 8 48 0c14-3 26 3 26 23z" fill="#eef5fa"/>` + face(60, 71, { mouth: '', cheeks: false }) + `<g fill="#fff" stroke="none"><circle cx="20" cy="40" r="3.500"/><circle cx="99" cy="48" r="3.500"/></g><path d="M26 91q8-5 16 0M74 93q8-5 16 0" fill="none" stroke="#bcd3e2" stroke-width="3"/>`],
  quicksand: [`<ellipse cx="60" cy="86" rx="50" ry="22"/><circle cx="60" cy="48" r="20"/><path d="M28 34l12 44M92 34l-12 44" stroke-width="22"/>`,
    `<ellipse cx="60" cy="86" rx="50" ry="21" fill="#e6c188"/><ellipse cx="60" cy="84" rx="35" ry="13" fill="#d3a562" stroke-width="2.600"/><path d="M30 33q0 28 18 46M90 33q0 28-18 46" fill="none" stroke-width="14"/><path d="M30 33q0 28 18 46M90 33q0 28-18 46" fill="none" stroke="#f6d3b3" stroke-width="7.500"/><path d="M42 84v-14q0-7 18-7t18 7v14q-18 7-36 0z" fill="#4f8294"/><circle cx="60" cy="47" r="19" fill="#f6d3b3"/><path d="M42 42q3-15 18-15t18 15q-9-7-18-7t-18 7z" fill="#a9714b"/>` + face(60, 49, { mouth: 'oh', gap: 7 }) + `<path d="M22 90q6 5 14 6M98 88q-4 5-12 8" fill="none" stroke="#b98a4a" stroke-width="3"/>`],
  climb: [`<path d="M8 100l40-66l12 18l12-14l40 62z"/><path d="M46 14h26v24h-26z"/>`,
    `<path d="M50 100l25-58l37 58z" fill="#7fa06a"/><path d="M8 100l40-66l42 66z" fill="#94a9b8"/><path d="M35 55l13-21l14 22l-7 5l-7-6l-6 6z" fill="#fffdf6"/><path d="M48 35v-22" /><path d="M48 13l20 6l-20 7z" fill="#d9657a"/><path d="M26 98q16-6 10-13t10-13" fill="none" stroke="#fffdf6" stroke-width="3" stroke-dasharray="1 6"/>` + face(50, 77, { mouth: 'flat', gap: 7 })],
  cosy: [`<path d="M18 102c-4-44 14-78 42-78s46 34 42 78z"/><circle cx="92" cy="80" r="16"/>`,
    `<path d="M18 102c-4-44 14-78 42-78s46 34 42 78z" fill="#c8556c"/><g stroke="#fbd9c8" stroke-width="3" fill="none" opacity=".9"><path d="M21 76q14 6 26 4M20 90q18 6 34 4M100 90q-14 5-26 4M29 48l-4 52M93 52l3 46"/></g><circle cx="60" cy="55" r="21" fill="#f6d3b3"/><path d="M40 50q4-16 20-16t20 16q-10-8-20-8t-20 8z" fill="#5c4033"/>` + face(60, 57, { eyes: 'shut', mouth: 'smile', gap: 8 }) + `<path d="M60 77l-14 25" fill="none"/><path d="M75 78h20v11a10 10 0 0 1-20 0z" fill="#fffdf6"/><path d="M95 81h3a5 5 0 0 1 0 10h-4" fill="none"/><path d="M80 72q-3-4 0-7M88 72q-3-4 0-7" fill="none" stroke="#fffdf6" stroke-width="3"/>`],
  rocket: [`<g transform="rotate(38 60 60)"><path d="M60 8c18 14 22 36 18 62h-36c-4-26 0-48 18-62z"/><path d="M34 62h52v22h-52z"/><path d="M48 76h24l-12 32z"/></g>`,
    `<g transform="rotate(38 60 60)"><path d="M50 76q-3 18 10 32q13-14 10-32z" fill="#f3a63b"/><path d="M55 77q-1 10 5 18q6-8 5-18z" fill="#fbdc7c" stroke="none"/><path d="M43 54q-14 8-12 28l14-9zM77 54q14 8 12 28l-14-9z" fill="#c8556c"/><path d="M60 8c18 14 22 40 16 68h-32c-6-28-2-54 16-68z" fill="#fffdf6"/><path d="M60 8c8 6 13 14 15.500 23h-31c2.500-9 7.500-17 15.500-23z" fill="#c8556c"/><circle cx="60" cy="50" r="13.500" fill="#a9d2e6"/><g transform="rotate(-38 60 50)"><circle cx="55.500" cy="48.500" r="2.200" fill="${INK}" stroke="none"/><circle cx="64.500" cy="48.500" r="2.200" fill="${INK}" stroke="none"/><path d="M56 53.500q4 3.500 8 0" stroke-width="2.200"/></g></g><g stroke="#f3a63b" stroke-width="3.500"><path d="M20 30v8M16 34h8M98 92v8M94 96h8"/></g>`],
  sailing: [`<path d="M58 12l34 58h-68z"/><path d="M18 70h84l-14 28h-56z"/><path d="M8 84h104v18h-104z"/>`,
    `<path d="M57 14v60" stroke-width="5"/><path d="M62 18q28 22 30 50h-30z" fill="#fffdf6"/><path d="M52 26q-20 18-26 42h26z" fill="#f3a63b"/><path d="M57 14l-12 5l12 5z" fill="#d9657a"/><path d="M18 73h84q-4 26-22 28h-40q-18-2-22-28z" fill="#a9714b"/>` + face(60, 83, { eyes: 'happy', mouth: 'smile', gap: 9 }) + `<path d="M8 97q8-9 17 0t17 0t18 0t17 0t18 0t17 0v11h-104z" fill="#8dbcdf"/>`],
  campfire: [`<path d="M60 10c30 24 36 46 28 66h-56c-8-20 2-32 10-40c4 6 8 6 8 6c2-12 2-20 10-32z"/><path d="M18 78h84v24h-84z"/>`,
    `<path d="M60 10c32 24 38 50 26 70q-26 16-52 0c-10-20 0-34 8-42c3 6 8 8 8 8c0-14 2-24 10-36z" fill="#e8743b"/><path d="M61 38c18 14 24 30 15 44q-16 8-31 0c-7-12 0-20 5-26c2 5 6 6 6 6c0-9 0-15 5-24z" fill="#fbcb55" stroke="none"/><rect x="16" y="83" width="88" height="14" rx="7" transform="rotate(9 60 90)" fill="#8a5a3c"/><rect x="16" y="83" width="88" height="14" rx="7" transform="rotate(-9 60 90)" fill="#a9714b"/><circle cx="24" cy="96" r="3.500" fill="#e6c188" stroke-width="2"/>` + face(61, 66, { eyes: 'happy', mouth: 'smile', gap: 8 })],
  sleepy: [`<path d="M74 16a46 46 0 1 0 30 62a38 38 0 0 1-30-62z"/><circle cx="58" cy="60" r="38"/><path d="M80 36h11l-11 13h11M98 20h8l-8 9h8"/>`,
    `<path d="M70 14a46 46 0 1 0 33 66a39 39 0 0 1-33-66z" fill="#fbdc7c"/><path d="M34 34q8-14 26-18" fill="none" stroke="#fff6d6" stroke-width="4"/>` + face(43, 66, { eyes: 'shut', mouth: 'small', gap: 9 }) + `<g fill="none" stroke-width="3.500"><path d="M80 36h11l-11 13h11"/><path d="M98 20h8l-8 9h8" stroke-width="3"/></g>`],
  whirlwind: [`<path d="M14 18h92l-20 40l-16 34l-14 18l-6-26l-22-30z"/>`,
    `<path d="M50 88h24q-4 14-16 22q4-12-8-22z" fill="#9db4c4"/><path d="M36 66h54q0 14-14 24h-28q-4-8-12-24z" fill="#b7cad6"/><rect x="24" y="42" width="74" height="25" rx="12.500" fill="#c9d8e1"/><rect x="12" y="18" width="96" height="26" rx="13" fill="#dfe9ee"/>` + face(60, 51, { eyes: 'dizzy', mouth: 'wobble', gap: 10 }) + `<path d="M24 31h26M66 80h12" stroke="#fffdf6" stroke-width="4"/><path d="M99 76q9-8 13 2q-8 7-13-2z" fill="#8dbd7a" stroke-width="2.800"/><path d="M14 72q-1-11 10-9q1 10-10 9z" fill="#e8743b" stroke-width="2.800"/>`],
};

for (const [name, [edge, art]] of Object.entries(set)) {
  const white = edge.replace(/ (fill|stroke|vector-effect)="[^"]*"/g, '');
  writeFileSync(new URL(`${name}.svg`, out), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
<g fill="#fff" stroke="#fff" stroke-width="13" stroke-linejoin="round" stroke-linecap="round" transform="translate(6 6) scale(.9)">${white}</g>
<g transform="translate(6 6) scale(.9)" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round" fill="none">${art}</g>
</svg>\n`);
}
console.log(`${Object.keys(set).length} stickers`);
