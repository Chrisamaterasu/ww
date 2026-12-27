// Draws the pictures behind the countdown: a few places, each at dawn, by day, at dusk and at night. "npm run art".
// To add a place: write a function like the ones below, add it to PLACES, and list it under "scenes" in theme.json.
// The other looks have their own places and light, drawn with the same tools: see scenes-harbour.mjs, scenes-meadow.mjs, scenes-village.mjs and scenes-rainbow.mjs.
import { mkdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

// Everything below the sky is lifted by UP, since the cards cover the bottom edge.
const W = 1000, H = 640, UP = 50;
export const LIGHT = {
  dawn: { sky: ['#b9bcd6', '#e6c3cb', '#f8d9bf', '#fdeed3'], sun: '#fff4d8', at: [650, 300, 34], glow: '#ffe2b4', ridge: ['#c9b9cc', '#a9a0bd', '#8388a8', '#5f7389', '#46606c'], near: '#3a5058', land: ['#b7bfae', '#8ea598', '#648780', '#496d6a'], water: ['#f3d2c2', '#a9adc6'], snow: '#fbeee6', wall: '#f6e6d6', roof: '#a8596a', lit: '#ffd98f', leaf: '#4f7068', trunk: ['#e9d8cf', '#b3a3a8'], mist: '#fdeee0' },
  day: { sky: ['#9ccbd9', '#bcdcdc', '#dfeadb', '#f7f0db'], sun: '#fffbe9', at: [735, 170, 40], glow: '#fff6d2', ridge: ['#b5cdd0', '#90b4ba', '#6a979c', '#4b7d7d', '#3b685f'], near: '#33594e', land: ['#bdcf9f', '#98b983', '#73a070', '#53855f'], water: ['#cfe6e0', '#6fa9b3'], snow: '#fdfaf0', wall: '#fff6e6', roof: '#b75a54', lit: '#7fa8b8', leaf: '#4c7d5a', trunk: ['#f2eadb', '#b8b7a6'], mist: '#f6f3e2' },
  dusk: { sky: ['#26254f', '#412f66', '#713d73', '#ee9a76'], sun: '#ffd9a0', at: [680, 318, 38], glow: '#ffb27a', ridge: ['#74456f', '#5d3a66', '#4a345f', '#3a2f57', '#2a2546'], near: '#231f3c', land: ['#6b4a72', '#523f69', '#3e3359', '#2e2849'], water: ['#e8967a', '#4a3a6b'], snow: '#f6b79a', wall: '#8a6480', roof: '#4d2f52', lit: '#ffd27a', leaf: '#332c50', trunk: ['#a3718b', '#4c3a63'], mist: '#a8627a' },
  night: { sky: ['#0d1230', '#182148', '#2a3766', '#46547f'], sun: '#fdf0cf', at: [735, 160, 30], glow: '#8ea3d6', ridge: ['#3f4c78', '#323f69', '#263258', '#1c2646', '#141c36'], near: '#101730', land: ['#303e66', '#263357', '#1c2847', '#151f39'], water: ['#46547f', '#18224a'], snow: '#8796c4', wall: '#4a5480', roof: '#272c50', lit: '#ffd98a', leaf: '#182340', trunk: ['#53618f', '#243059'], mist: '#4c5b8a' },
};

export function random(seed) { let s = seed * 7919; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const n = x => Math.round(x * 10) / 10;
/** A skyline from a few chosen points, with smaller and smaller bumps added between them. */
export function ridge(points, rough, seed, steps = 5) {
  const r = random(seed); let line = points;
  for (let k = 0, size = rough; k < steps; k++, size *= 0.55) line = line.flatMap(([x, y], i) => { const next = line[i + 1]; return next ? [[x, y], [(x + next[0]) / 2, (y + next[1]) / 2 + (r() - 0.5) * size]] : [[x, y]]; });
  return line;
}
export const path = line => line.map(([x, y], i) => `${i ? 'L' : 'M'}${n(x)} ${n(y)}`).join('');
/** Many rounds of one colour, kept tiny: each is a dot of a thick, round-ended line. rounds: [x, y, radius]. */
export function dots(rounds, colour, more = '') {
  const by = new Map(); for (const [x, y, r] of rounds) { const k = r > 6 ? Math.round(r / 1.5) * 1.5 : Math.max(0.5, Math.round(r * 2) / 2); by.set(k, `${by.get(k) ?? ''}M${Math.round(x)} ${Math.round(y)}h.1`); }
  return `<g fill="none" stroke="${colour}" stroke-linecap="round"${more}>${[...by].map(([k, d]) => `<path d="${d}" stroke-width="${n(k * 2)}"/>`).join('')}</g>`;
}
export const smooth = pts => pts.map(([x, y], i) => { if (!i) return `M${x} ${y}`; const [px, py] = pts[i - 1], m = (px + x) / 2; return `C${n(m)} ${py} ${n(m)} ${y} ${x} ${y}`; }).join('');
export const fill = (d, c, more = '') => `<path d="${d}V${H + UP}H0Z" fill="${c}"${more}/>`;
export const fade = (id, a, b, from = 0, to = 1, ob = 1) => `<linearGradient id="${id}" x1="0" y1="${from}" x2="0" y2="${to}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"${ob < 1 ? ` stop-opacity="${ob}"` : ''}/></linearGradient>`;
export const mist = (y, h, o, c) => `<ellipse cx="500" cy="${y}" rx="760" ry="${h}" fill="url(#mist)" opacity="${o}"/>`;
const pine = (x, y, s) => `M${n(x)} ${n(y - 46 * s)}l${n(7 * s)} ${n(15 * s)}h${n(-3 * s)}l${n(7 * s)} ${n(14 * s)}h${n(-3.5 * s)}l${n(8 * s)} ${n(17 * s)}h${n(-31 * s)}l${n(8 * s)} ${n(-17 * s)}h${n(-3.5 * s)}l${n(7 * s)} ${n(-14 * s)}h${n(-3 * s)}z`;
export function pines(line, seed, size, gap, when = () => 1) {
  const r = random(seed); let d = '';
  for (let x = -5; x < W + 10; x += gap * (0.5 + r())) { const i = line.findIndex(p => p[0] >= x), q = line[Math.max(0, i)] ?? line.at(-1), k = when(x); if (k > 0) d += pine(x, q[1] + 5, size * k * (0.65 + r() * 0.7)); }
  return d;
}
export const curve = (pts, step = 10) => { const out = []; for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [c, d] = pts[i]; for (let x = a; x < c; x += step) { const t = (x - a) / (c - a), e = t * t * (3 - 2 * t); out.push([x, b + (d - b) * e]); } } return [...out, pts.at(-1)]; };

/** Chunky toy clouds, for looks that would rather not have wisps. */
const puffs = colour => `<g fill="${colour}">${[[690, 96, 1], [860, 214, 0.72], [486, 40, 0.62]].map(([x, y, s]) => `<path transform="translate(${x} ${y}) scale(${s})" d="M16 26H46V14a14 14 0 0 1 14-14H98a14 14 0 0 1 14 14v2h26a14 14 0 0 1 14 14v0h14a13 13 0 0 1 0 26H16a15 15 0 0 1 0-30z"/>`).join('')}</g>`;
function sky(c, light, seed) {
  const r = random(seed), [sx, sy, sr] = c.at, night = light === 'night';
  const stars = night || light === 'dusk' ? Array.from({ length: night ? 90 : 16 }, () => { const y = r() ** 1.6 * (night ? 330 : 130); return `<circle cx="${n(r() * W)}" cy="${n(y)}" r="${n(0.7 + r() ** 4 * 2)}" opacity="${n((0.35 + r() * 0.6) * (night ? 1 : 0.6))}"/>`; }).join('') : '';
  const wisp = (x, y, w, h, o) => `<path d="M${x} ${y}q${w * 0.2} ${-h} ${w * 0.45} ${-h * 0.7}t${w * 0.55} ${h * 0.7}q${-w * 0.3} ${h * 0.5} ${-w * 0.55} ${h * 0.35}t${-w * 0.45} ${-h * 0.35}z" fill="url(#wisp)" opacity="${o}"/>`;
  return `<path d="M0 0h${W}v${H}H0z" fill="url(#sky)"/>${stars && `<g fill="#fff3d6">${stars}</g>`}
<circle cx="${sx}" cy="${sy}" r="${sr * 7}" fill="url(#glow)"/>
${night ? `<path d="M${sx} ${sy - sr}a${sr} ${sr} 0 1 0 ${sr} ${n(sr * 1.25)}a${n(sr * 0.86)} ${n(sr * 0.86)} 0 0 1 ${-sr} ${n(-sr * 1.25)}z" fill="${c.sun}"/>` : `<circle cx="${sx}" cy="${sy}" r="${sr}" fill="${c.sun}"/>`}
${c.puff ? puffs(c.puff) : wisp(520, 112, 400, 24, night ? 0.14 : 0.62) + wisp(760, 232, 330, 17, night ? 0.14 : 0.55) + wisp(-90, 268, 420, 18, night ? 0.1 : c.wisp ?? 0.42)}`;
}

const PLACES = {
  // A mountain lake: one tall peak, a dark line of pines, and everything again in the water.
  lake(c) {
    const far = ridge([[0, 372], [150, 330], [300, 368], [470, 318], [640, 362], [820, 312], [1000, 352]], 46, 11);
    const peak = [[180, 452], [330, 408], [440, 352], [520, 300], [575, 262], [622, 214], [662, 262], [720, 300], [770, 282], [825, 238], [872, 292], [930, 330], [1000, 366]], main = ridge(peak, 30, 5, 4);
    const shade = (x, y, pts) => `M${x} ${y}${pts.map(([a, b]) => `l${a} ${b}`).join('')}z`;
    const snow = shade(622, 212, [[16, 24], [-9, 14], [12, 26], [-14, 18], [6, 30], [-24, -22], [-8, 16], [-14, -30], [-16, 10], [10, -34], [18, -22]]) + shade(825, 236, [[14, 20], [-8, 12], [11, 22], [-16, 12], [2, 22], [-20, -22], [-14, 8], [10, -30], [10, -22]]);
    const dark = `M622 214L662 262L720 300L705 352L668 396L650 330L634 280ZM825 238L872 292L930 330L940 392L890 410L856 330L838 280Z`;
    const shore = curve([[0, 452], [220, 438], [480, 446], [740, 434], [1000, 450]]), trees = pines(shore, 21, 0.95, 13, x => 0.55 + 0.6 * Math.abs(Math.sin(x / 170 + 0.6)));
    const scene = `${fill(path(far), 'url(#far)')}${fill(path(main), 'url(#main)')}<path d="${dark}" fill="${c.ridge[3]}" opacity=".38"/><path d="${snow}" fill="${c.snow}" opacity=".92"/>${mist(436, 46, 0.75, c)}<path d="${trees}" fill="${c.ridge[4]}"/><path d="${path(shore)}L1000 462L0 462Z" fill="${c.ridge[4]}"/>`;
    const r = random(9), ripples = Array.from({ length: 26 }, () => { const y = 470 + r() ** 1.4 * 130, w = 40 + r() * 190; return `<path d="M${n(r() * 1000 - 60)} ${n(y)}h${n(w)}" stroke-width="${n(1 + (y - 465) / 70)}"/>`; }).join('');
    return { defs: fade('far', c.ridge[0], c.ridge[1], 0, 0.7) + fade('main', c.ridge[1], c.ridge[2], 0, 0.55) + fade('water', c.water[0], c.water[1]) + `<clipPath id="lake"><path d="M0 460h1000v180H0z"/></clipPath>`,
      art: `<g id="shore">${scene}</g><g clip-path="url(#lake)"><path d="M0 460h1000v180H0z" fill="url(#water)"/><g transform="translate(0 920) scale(1 -1)" opacity=".42"><use href="#shore"/></g><g stroke="${c.snow}" opacity=".3" stroke-linecap="round" fill="none">${ripples}</g></g>
${fill(smooth([[0, 590], [240, 574], [520, 606], [760, 578], [1000, 560]]), c.near)}<path d="${reeds([[40, 590], [92, 586], [150, 582], [930, 566], [972, 564]], 4)}" fill="none" stroke="${c.near}" stroke-width="3" stroke-linecap="round"/>` };
  },
  // A long beach: headlands stepping back, bands of sea, light on the water.
  coast(c, light) {
    const head = ridge([[430, 408], [520, 392], [610, 362], [700, 346], [800, 330], [900, 300], [1000, 286]], 22, 31), back = ridge([[250, 408], [360, 396], [450, 384], [540, 388], [640, 404]], 12, 8), isle = ridge([[96, 408], [128, 392], [160, 384], [196, 396], [226, 408]], 8, 3, 3);
    const [sx] = c.at, r = random(17), path1 = Array.from({ length: 22 }, (_, i) => { const y = 416 + i * 5.4, w = 16 + i * 5 + r() * 26; return `<path d="M${n(sx - w / 2 + (r() - 0.5) * 26)} ${n(y)}h${n(w)}"/>`; }).join('');
    const wave = (y, a, o) => `<path d="M0 ${y}q120 ${-a} 250 ${-a * 0.2}t260 ${-a * 0.4}t230 ${a * 0.5}t260 ${-a}v${7 + a * 0.3}q-130 ${a} -260 ${a * 0.8}t-230 ${-a * 0.3}t-260 ${a * 0.2}t-250 ${a * 0.1}z" fill="${c.snow}" opacity="${o}"/>`;
    const sand = light === 'night' ? '#3d4870' : light === 'dusk' ? '#a86a80' : light === 'dawn' ? '#ecd2bd' : '#f0e3c4';
    return { defs: fade('sea', c.water[0], c.water[1]) + fade('head', c.ridge[2], c.ridge[3], 0, 0.5) + fade('sand', sand, sand),
      art: `<path d="M0 406h1000v234H0z" fill="url(#sea)"/><path d="${path(isle)}Z" fill="${c.ridge[1]}"/><path d="${path(back)}Z" fill="${c.ridge[1]}"/>${mist(404, 20, 0.6, c)}<path d="${path(head)}L1000 440Q760 452 600 424Q500 412 430 408Z" fill="url(#head)"/><path d="M640 424Q780 452 1000 440V462Q800 470 640 424Z" fill="${c.ridge[4]}" opacity=".7"/>
<g stroke="${c.sun}" stroke-width="2.600" stroke-linecap="round" opacity=".55">${path1}</g>${wave(478, 10, 0.4)}${wave(514, 15, 0.6)}${fill(smooth([[0, 560], [260, 540], [560, 566], [800, 536], [1000, 520]]), c.snow, ' opacity=".7"')}${fill(smooth([[0, 572], [260, 550], [560, 577], [800, 546], [1000, 530]]), 'url(#sand)')}
<path d="${reeds([[20, 640], [60, 640], [96, 640], [150, 640], [860, 610], [905, 604], [950, 600], [985, 598]], 11, 1.7)}" fill="none" stroke="${c.near}" stroke-width="3.500" stroke-linecap="round"/>` };
  },
  // Folded hills with mist between them, and one house with its lamps on.
  valley(c, light) {
    const back = ridge([[0, 344], [170, 300], [330, 336], [520, 286], [700, 332], [860, 292], [1000, 330]], 26, 41);
    const a = curve([[0, 412], [230, 356], [460, 404], [700, 350], [1000, 398]]), b = curve([[0, 440], [200, 456], [470, 402], [760, 452], [1000, 410]]), d = curve([[0, 520], [260, 462], [560, 512], [800, 470], [1000, 500]]);
    const poplar = (x, y, s) => `M${x} ${y}q${-9 * s} ${-26 * s} 0 ${-74 * s}q${9 * s} ${48 * s} 0 ${74 * s}z`;
    const lit = light === 'day' ? 0 : light === 'dawn' ? 0.35 : 0.8;
    return { defs: fade('back', c.ridge[0], c.ridge[1], 0, 0.6) + fade('la', c.land[0], c.mist, 0, 0.5) + fade('lb', c.land[1], c.land[0], 0, 0.6) + fade('ld', c.land[2], c.land[1], 0, 0.9),
      art: `${fill(path(back), 'url(#back)')}${mist(370, 40, 0.8, c)}${fill(path(a), 'url(#la)')}<path d="${pines(a, 5, 0.42, 9, x => (x > 560 && x < 860) || x < 150 ? 1 : 0)}" fill="${c.ridge[2]}"/>${mist(424, 34, 0.6, c)}${fill(path(b), 'url(#lb)')}
<path d="${[[330, 424, 0.8], [352, 420, 1], [374, 417, 0.86], [620, 426, 0.7], [640, 430, 0.9]].map(p => poplar(...p)).join('')}" fill="${c.leaf}"/>
<g transform="translate(452 366)">${lit ? `<circle cx="32" cy="30" r="120" fill="url(#lamp)" opacity="${lit}"/>` : ''}<path d="M48-6h9v18h-9z" fill="${c.roof}"/><path d="M0 14h66v30H0z" fill="${c.wall}"/><path d="M40 14h26v30H40z" fill="${c.ridge[3]}" opacity=".22"/><path d="M-6 15L14-8H54L72 15Z" fill="${c.roof}"/><path d="M8 23h9v9H8zM23 23h9v9h-9zM49 23h9v9h-9z" fill="${c.lit}"/></g>
${fill(path(d), 'url(#ld)')}<path d="M497 409C470 430 520 450 480 476S360 540 330 640H470C470 570 560 520 545 480S500 430 511 409Z" fill="${c.mist}" opacity=".34"/><path d="${pines(d, 77, 0.8, 24, x => (x < 210 || x > 890 ? 1 : 0))}" fill="${c.ridge[4]}"/>${mist(520, 26, 0.3, c)}${fill(smooth([[0, 582], [250, 560], [540, 598], [780, 560], [1000, 576]]), c.land[3])}<path d="${reeds([[60, 582], [130, 574], [205, 566], [900, 568], [955, 572]], 5)}" fill="none" stroke="${c.near}" stroke-width="3" stroke-linecap="round"/>` };
  },
  // Tall gum trees with the light coming through.
  gums(c, light) {
    const r = random(63), layer = (y, s) => { let d = ''; for (let x = -30; x < 1040; x += 26 + r() * 30) { const w = (30 + r() * 36) * s, h = (34 + r() * 50) * s; d += `M${n(x - w)} ${y}q${n(-w * 0.2)} ${n(-h)} ${n(w * 0.6)} ${n(-h)}q${n(w * 0.4)} ${n(-h * 0.6)} ${n(w)} ${n(h * 0.1)}q${n(w * 0.7)} ${n(h * 0.1)} ${n(w * 0.4)} ${n(h * 0.9)}z`; } return `${d}M0 ${y - 4}h1000V640H0z`; };
    const gum = (x, top, w, lean, tone, o = 1) => `<g opacity="${o}"><path d="M${x - w} 640Q${x - w * 0.5} 480 ${x + lean - w * 0.42} ${top}h${n(w * 0.8)}Q${x + w * 0.7} 470 ${x + w * 1.1} 640Z" fill="${tone[0]}"/><path d="M${x + w * 0.2} 640Q${x + w * 0.3} 480 ${n(x + lean + w * 0.12)} ${top}h${n(w * 0.27)}Q${x + w * 0.7} 470 ${x + w * 1.1} 640Z" fill="${tone[1]}" opacity=".6"/><path d="M${x + lean * 0.6} ${top + 175}q${-w * 1.6} -56 ${-w * 4.6} -92M${x + lean * 0.7} ${top + 128}q${w * 1.6} -52 ${w * 4.4} -74" stroke="${tone[0]}" stroke-width="${n(w * 0.3)}" fill="none" stroke-linecap="round"/></g>`;
    const crown = (x, y, s) => { let d = ''; for (let i = 0; i < 9; i++) { const a = r() * 6.3, l = Math.sqrt(r()) * 62 * s, w = (24 + r() * 26) * s; d += `M${n(x + Math.cos(a) * l * 1.5 - w)} ${n(y + Math.sin(a) * l * 0.55)}a${n(w)} ${n(w * 0.56)} 0 1 0 ${n(w * 2)} 0a${n(w)} ${n(w * 0.56)} 0 1 0 ${n(-w * 2)} 0z`; } return d; };
    const rays = light === 'night' ? '' : `<g fill="${c.sun}" opacity="${light === 'day' ? 0.26 : light === 'dusk' ? 0.13 : 0.22}">${[[0, 34], [64, 20], [112, 46], [190, 26]].map(([x, w]) => `<path d="M${650 + x} 120l${w} 0L${300 + x * 1.5 + w * 2} 640H${300 + x * 1.5}z"/>`).join('')}</g>`;
    return { defs: '', art: `<path d="${layer(430, 1.25)}" fill="${c.ridge[0]}"/>${mist(430, 60, 0.7, c)}${gum(300, 150, 8, 10, [c.ridge[0], c.ridge[1]], 0.75)}${gum(560, 130, 9, -14, [c.ridge[0], c.ridge[1]], 0.8)}<path d="${layer(494, 1)}" fill="${c.ridge[1]}"/>${rays}${mist(500, 40, 0.5, c)}
${gum(742, 158, 13, 38, c.trunk, 0.94)}<path d="${crown(792, 140, 1)}" fill="${c.ridge[2]}"/>${gum(900, 96, 19, -10, c.trunk)}<path d="${crown(884, 96, 1.5)}${crown(984, 168, 1)}" fill="${c.leaf}"/><path d="${crown(870, 74, 0.8)}" fill="${c.ridge[2]}" opacity=".45"/>${gum(28, 128, 14, -16, c.trunk, 0.85)}<path d="${crown(0, 128, 0.9)}" fill="${c.ridge[2]}"/>
<path d="${layer(560, 0.8)}" fill="${c.ridge[3]}"/>${mist(560, 26, 0.26, c)}${fill(smooth([[0, 592], [260, 574], [560, 602], [790, 570], [1000, 566]]), c.near)}<path d="${ferns([[84, 592], [178, 582], [300, 580], [842, 574], [946, 570]])}" fill="none" stroke="${c.near}" stroke-width="4" stroke-linecap="round"/>` };
  },
};
export const reeds = (at, seed, s = 1) => { const r = random(seed); return at.map(([x, y]) => Array.from({ length: 6 }, () => { const l = (r() - 0.5) * 34 * s, h = (16 + r() * 26) * s; return `M${n(x + (r() - 0.5) * 16)} ${y + 4}q${n(l * 0.2)} ${n(-h * 0.6)} ${n(l)} ${n(-h)}`; }).join('')).join(''); };
export const ferns = at => at.map(([x, y]) => [-62, -38, -10, 22, 48, 68].map(a => { const l = a * 0.9, h = 52 - Math.abs(a) * 0.42; return `M${x} ${y + 6}q${n(l * 0.35)} ${n(-h)} ${n(l)} ${n(-h * 0.62)}`; }).join('')).join('');

function draw(place, light) {
  const c = { ...LIGHT[light], ...(place === 'coast' && { at: [light === 'day' || light === 'night' ? 640 : 600, light === 'day' ? 170 : light === 'night' ? 160 : light === 'dawn' ? 300 : 306, light === 'night' ? 30 : 38] }) };
  return frame(c, light, PLACES[place](c, light));
}
/** The sky and everything the places share, around one place's own drawing. */
export function frame(c, light, { defs, art }) {
  const stops = [0, 0.3, 0.52, 0.7];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">${c.sky.map((s, i) => `<stop offset="${stops[i]}" stop-color="${s}"/>`).join('')}</linearGradient><radialGradient id="glow"><stop offset="0" stop-color="${c.glow}" stop-opacity="${{ night: 0.4, dusk: 0.6 }[light] ?? 0.85}"/><stop offset=".35" stop-color="${c.glow}" stop-opacity="${{ night: 0.14, dusk: 0.16 }[light] ?? 0.32}"/><stop offset="1" stop-color="${c.glow}" stop-opacity="0"/></radialGradient><linearGradient id="wisp">${[[0, 0], [0.3, 1], [0.65, 0.9], [1, 0]].map(([o, a]) => `<stop offset="${o}" stop-color="${light === 'night' ? c.glow : light === 'dusk' ? '#f7b08a' : '#fffdf6'}" stop-opacity="${a}"/>`).join('')}</linearGradient><radialGradient id="mist"><stop offset="0" stop-color="${c.mist}" stop-opacity=".9"/><stop offset="1" stop-color="${c.mist}" stop-opacity="0"/></radialGradient><radialGradient id="lamp"><stop offset="0" stop-color="${c.lit}" stop-opacity=".55"/><stop offset=".4" stop-color="${c.lit}" stop-opacity=".16"/><stop offset="1" stop-color="${c.lit}" stop-opacity="0"/></radialGradient>${defs}</defs>${sky(c, light, 7)}<g transform="translate(0 ${-UP})">${art}</g></svg>\n`;
}
/** Writes four pictures of every place into a look's folder, when that file is the one being run. */
export function drawAll(self, look, places, make) {
  if (!process.argv[1] || self !== pathToFileURL(process.argv[1]).href) return;
  const out = new URL(`../themes/${look}/scenes/`, import.meta.url), lights = Object.keys(LIGHT); mkdirSync(out, { recursive: true });
  for (const p of places) for (const l of lights) writeFileSync(new URL(`${p}-${l}.svg`, out), make(p, l));
  console.log(`${look}: ${places.length * lights.length} scenes`);
}
drawAll(import.meta.url, 'storybook', Object.keys(PLACES), draw);
