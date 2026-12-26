// Places for the Meadow look: an old tree by a pond, a path through the forest, and a field of flowers. "npm run art".
import { curve, dots, drawAll, fade, ferns, fill, frame, mist, n, path, pines, random, reeds, ridge, smooth } from './scenes.mjs';

const LIGHT = {
  dawn: { sky: ['#b7c0cf', '#dccbc9', '#f4dcc0', '#fcf0d6'], sun: '#fff5dc', at: [560, 316, 34], glow: '#ffe6bb', ridge: ['#bcc6c4', '#98aeaa', '#74938d', '#55796f', '#3e6257'], near: '#2f5147', land: ['#c2cda6', '#9cb58b', '#739a76', '#4f7c62'], water: ['#ecd9c6', '#8fa9a8'], snow: '#fbf3e4', leaf: ['#89a97a', '#648c68', '#46705a'], trunk: ['#a98f7d', '#7b6660', '#57494c'], stone: ['#cfc8bd', '#9b9a98'], petal: ['#fff6ea', '#f3b9a8', '#e8c86a', '#b9a4cf'], mist: '#fdf1df', lit: '#ffe9b0' },
  day: { sky: ['#93cbd8', '#b9e0dc', '#e0efd8', '#f8f4dc'], sun: '#fffdec', at: [560, 150, 36], glow: '#fffad8', ridge: ['#b3d2c6', '#8cbaa7', '#669e87', '#47806a', '#356753'], near: '#2b5a46', land: ['#cfdf9e', '#a4cb7f', '#77b069', '#4f915a'], water: ['#c9ebe2', '#58a3a4'], snow: '#ffffff', leaf: ['#a3cf70', '#6fae5c', '#458a52'], trunk: ['#b28f6c', '#87664e', '#5f4a40'], stone: ['#dcdccf', '#a3aba2'], petal: ['#ffffff', '#f08d9a', '#ffd35c', '#a58ddb'], mist: '#f4f8e2', lit: '#ffeeb0' },
  dusk: { wisp: 0.16, sky: ['#2a2b4c', '#4f3a5e', '#85505f', '#f0a46c'], sun: '#ffdca2', at: [560, 322, 36], glow: '#ffb670', ridge: ['#7d5663', '#62495c', '#4a3d53', '#363349', '#28283d'], near: '#1e2234', land: ['#7a5e5e', '#5b5058', '#434550', '#303a48'], water: ['#e79c74', '#4a4560'], snow: '#f7c49c', leaf: ['#7f6a55', '#54574f', '#374444'], trunk: ['#8a6058', '#5d434d', '#3d3041'], stone: ['#a57f77', '#6b5866'], petal: ['#f6d3b4', '#d9788a', '#f2b45e', '#9a7fb8'], mist: '#b06f68', lit: '#ffdf95' },
  night: { sky: ['#071a28', '#0c2a3a', '#154353', '#2c6a70'], sun: '#eefbf0', at: [560, 150, 28], glow: '#8fd6d0', ridge: ['#28575f', '#1f4751', '#173743', '#112a36', '#0c1f2a'], near: '#081923', land: ['#23505a', '#1b414c', '#14333e', '#0f2833'], water: ['#3a8488', '#0f3040'], snow: '#9fdcd6', leaf: ['#2f6d64', '#1d5050', '#13393f'], trunk: ['#3b5a5e', '#26424a', '#172e38'], stone: ['#5d8287', '#34555f'], petal: ['#d6f7f0', '#8ccfd6', '#c9e8a0', '#9db4e8'], mist: '#4d9094', lit: '#e9ffb8' },
};

const dot = (x, y, r) => `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 0 ${n(r * 2)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-r * 2)} 0z`;
/** A clump of leaves: many small rounds around a middle, flatter underneath. */
function clump(x, y, w, h, r, size = 26, count = 22) {
  return [[x, y, Math.min(w, h) * 0.8], ...Array.from({ length: count }, () => { const a = r() * 6.283, k = Math.sqrt(r()); return [x + Math.cos(a) * k * w, y + Math.sin(a) * k * h * (Math.sin(a) > 0 ? 0.62 : 1), size * (0.62 + r() * 0.6)]; })];
}
/** Round trees far off, along a line. */
function rounds(line, r, size, gap, colour, when = () => 1) {
  let stems = '', all = [];
  for (let x = -10; x < 1020; x += gap * (0.6 + r() * 0.9)) { const q = line.find(p => p[0] >= x) ?? line.at(-1), k = when(x); if (k > 0) { const s = size * k * (0.7 + r() * 0.6), y = q[1] + 6; stems += `M${n(x - 3 * s)} ${n(y)}h${n(6 * s)}v${n(-22 * s)}h${n(-6 * s)}z`; all = all.concat(clump(x, y - 38 * s, 26 * s, 24 * s, r, 12 * s, 9)); } }
  return `<path d="${stems}" fill="${colour}"/>${dots(all, colour)}`;
}
/** Light coming down through the leaves, only while the sun is high. */
const shafts = (c, light, from, o = 1) => light !== 'day' ? '' : `<g fill="${c.sun}" opacity="${n(0.3 * o * 100) / 100}">${[[0, 30], [62, 18], [104, 44], [176, 22]].map(([x, w]) => `<path d="M${from + x} 0l${w} 0L${from - 210 + x * 1.7 + w * 2.2} 640H${from - 210 + x * 1.7}z"/>`).join('')}</g>`;
/** Fireflies after dark, drifting seeds by day. */
function specks(c, light, seed, box, count = 16) {
  const r = random(seed), dark = light === 'night' || light === 'dusk', [x0, y0, x1, y1] = box;
  return Array.from({ length: count }, () => { const x = n(x0 + r() * (x1 - x0)), y = n(y0 + r() * (y1 - y0)), s = 1.6 + r() * 1.8; return dark ? `<circle cx="${x}" cy="${y}" r="${n(s * 7)}" fill="url(#lamp)"/><circle cx="${x}" cy="${y}" r="${n(s)}" fill="${c.lit}"/>` : `<circle cx="${x}" cy="${y}" r="${n(s * 0.9)}" fill="${c.snow}" opacity=".75"/>`; }).join('');
}
/** Flowers on stalks: small rounds of petals, larger towards the front. */
function flowers(c, at, seed, stalk) {
  const r = random(seed); let stalks = ''; const heads = c.petal.map(() => ''), petals = c.petal.map(() => []), hearts = [];
  for (const [x, y, s] of at) {
    const h = (18 + r() * 20) * s, lean = (r() - 0.5) * 12 * s, k = Math.floor(r() * c.petal.length), px = x + lean, py = y - h, p = 3.6 * s; stalks += `M${n(x)} ${n(y)}Q${n(x)} ${n(y - h * 0.6)} ${n(px)} ${n(py)}`;
    if (r() < 0.62) { for (let i = 0; i < 5; i++) { const a = i * 1.257 + r() * 0.3; petals[k].push([px + Math.cos(a) * p * 1.15, py + Math.sin(a) * p * 0.95, p]); } hearts.push([px, py, p * 0.7]); } else heads[k] += `M${n(px - p * 1.3)} ${n(py)}q${n(p * 0.1)} ${n(-p * 2.4)} ${n(p * 1.3)} ${n(-p * 0.9)}q${n(p * 1.2)} ${n(-p * 1.5)} ${n(p * 1.3)} ${n(p * 0.9)}q${n(-p * 1.3)} ${n(p * 1.7)} ${n(-p * 2.6)} 0z`;
  }
  return `<path d="${stalks}" fill="none" stroke="${stalk}" stroke-width="2.4" stroke-linecap="round"/>${heads.map((d, i) => (d && `<path d="${d}" fill="${c.petal[i]}"/>`) + (petals[i].length ? dots(petals[i], c.petal[i]) : '')).join('')}${dots(hearts, c.lit)}`;
}
const toadstool = (x, y, s, cap, stem) => `<path d="M${n(x - 4 * s)} ${n(y)}q${n(2 * s)} ${n(-9 * s)} 0 ${n(-15 * s)}h${n(8 * s)}q${n(-2 * s)} ${n(6 * s)} 0 ${n(15 * s)}z" fill="${stem}"/><path d="M${n(x - 14 * s)} ${n(y - 13 * s)}q${n(2 * s)} ${n(-16 * s)} ${n(14 * s)} ${n(-16 * s)}t${n(14 * s)} ${n(16 * s)}q${n(-14 * s)} ${n(5 * s)} ${n(-28 * s)} 0z" fill="${cap}"/><path d="${dot(x - 5 * s, y - 20 * s, 2 * s)}${dot(x + 5 * s, y - 18 * s, 1.7 * s)}${dot(x + 1 * s, y - 25 * s, 1.5 * s)}" fill="${stem}"/>`;

const PLACES = {
  // One very old tree at the edge of a still pond, with a ring of stones and white flowers out in the water.
  elder(c, light) {
    const r = random(29), back = ridge([[0, 372], [160, 326], [320, 362], [480, 320], [660, 368], [840, 330], [1000, 360]], 26, 14), hill = curve([[0, 446], [210, 412], [470, 452], [720, 424], [1000, 446]]), bank = curve([[0, 500], [240, 492], [520, 508], [760, 494], [1000, 500]]);
    const trunk = 'M722 520C762 452 756 352 744 262C738 214 716 178 676 150L704 134C748 158 772 184 790 214C800 160 800 112 788 40H842C840 110 846 156 854 196C874 152 906 128 952 108L970 132C920 160 888 204 878 268C868 356 884 436 926 500C954 530 1004 540 1060 552V580H640C680 566 704 552 722 520Z';
    const root = (a, b, x, y, e, f, w) => `M${a - w} ${b}Q${x - w * 0.5} ${y - w} ${e} ${f}Q${x + w * 0.7} ${y + w} ${a + w} ${b + w}z`, roots = root(742, 486, 690, 552, 590, 572, 17) + root(772, 500, 738, 566, 668, 598, 15) + root(812, 506, 812, 566, 790, 604, 15) + root(866, 500, 890, 562, 934, 600, 16) + root(910, 482, 948, 546, 1016, 566, 16);
    const bark = [[766, 480, 772, 340, 758, 230], [800, 500, 806, 350, 798, 230], [832, 500, 828, 340, 838, 220], [858, 470, 850, 350, 862, 256]].map(([a, b, x, y, e, f]) => `M${a} ${b}Q${x} ${y} ${e} ${f}`).join('');
    const canopy = (tone, spots, size, count) => dots(spots.flatMap(([x, y, w, h]) => clump(x, y, w, h, r, size, count)), tone);
    const vines = [[676, 176, 74], [716, 196, 50], [760, 190, 96], [898, 190, 84], [946, 184, 58], [984, 176, 100]].map(([x, y, l]) => { let d = `<path d="M${x} ${y}q${n((r() - 0.5) * 14)} ${l / 2} 0 ${l}" stroke="${c.leaf[2]}" stroke-width="2.4" fill="none"/><path d="`; for (let t = 0.2; t <= 1; t += 0.13) d += `M${x} ${n(y + l * t)}q-9 -3 -10 6q9 3 10 -6zM${x} ${n(y + l * t - 6)}q9 -3 10 6q-9 3 -10 -6z`; return `${d}" fill="${c.leaf[1]}"/>`; }).join('');
    const shelf = [[762, 330, 0.9], [762, 350, 0.7], [762, 372, 1], [868, 300, 0.7], [866, 320, 0.9]].map(([x, y, s], i) => `<path d="M${x} ${y}q${(i < 3 ? -1 : 1) * 26 * s} ${-10 * s} ${(i < 3 ? -1 : 1) * 30 * s} ${4 * s}q${(i < 3 ? 1 : -1) * 14 * s} ${6 * s} ${(i < 3 ? 1 : -1) * 30 * s} 0z" fill="${c.petal[2]}" opacity=".9"/>`).join('');
    const pads = [[96, 606, 1.1], [150, 624, 0.8], [470, 616, 1], [520, 632, 0.75], [214, 590, 0.6], [560, 606, 0.6]].map(([x, y, s]) => `<path d="M${x} ${y}l${n(26 * s)} ${n(-3 * s)}a${n(26 * s)} ${n(9 * s)} 0 1 0 ${n(-3 * s)} ${n(6 * s)}z" fill="${c.leaf[1]}"/>`).join('');
    const ring = `<g><path d="M232 588q8 -26 110 -26t112 26q-6 22 -112 22t-110 -22z" fill="${c.stone[1]}"/><path d="M232 582q10 -22 110 -22t112 22q-8 18 -112 18t-110 -18z" fill="${c.stone[0]}"/><path d="M250 580q14 -14 92 -14t94 14q-10 12 -94 12t-92 -12z" fill="${c.land[1]}"/><path d="M272 598l3 9M318 602l1 9M370 602l-1 9M418 597l-4 9" stroke="${c.stone[1]}" stroke-width="2.4"/>${flowers({ ...c, petal: [c.petal[0], c.petal[0], c.snow, c.petal[3]] }, [[270, 582, 1.1], [292, 588, 1.4], [318, 580, 1], [366, 580, 1], [390, 588, 1.4], [414, 582, 1.1], [340, 590, 1.2]], 8, c.leaf[2])}</g>`;
    const rip = Array.from({ length: 20 }, () => { const y = 536 + r() ** 1.3 * 120; return `<path d="M${n(r() * 1000 - 60)} ${n(y)}h${n(40 + r() * 150)}" stroke-width="${n(1 + (y - 530) / 60)}"/>`; }).join('');
    return { defs: fade('back', c.ridge[0], c.ridge[1], 0, 0.6) + fade('hill', c.land[1], c.land[2], 0, 0.5) + fade('pond', c.water[0], c.water[1]) + `<linearGradient id="bark" x1="0" x2="1"><stop offset="0" stop-color="${c.trunk[0]}"/><stop offset=".5" stop-color="${c.trunk[1]}"/><stop offset="1" stop-color="${c.trunk[2]}"/></linearGradient>`,
      art: `${fill(path(back), 'url(#back)')}${mist(396, 40, 0.85, c)}${rounds(hill, random(6), 0.95, 30, c.ridge[2])}${fill(path(hill), 'url(#hill)')}${mist(462, 34, 0.55, c)}${rounds(bank, random(16), 1.25, 60, c.ridge[3], x => (x < 250 || x > 560 ? 1 : 0))}${fill(path(bank), c.land[2])}
<path d="M0 524q250 -14 520 2t480 -4v170H0z" fill="url(#pond)"/><g stroke="${c.snow}" opacity=".32" stroke-linecap="round">${rip}</g>
${shafts(c, light, 470)}<path d="M560 572Q640 538 740 526T1000 520V640H700Q600 610 560 572Z" fill="${c.land[2]}"/><path d="${trunk}" fill="url(#bark)"/><path d="${roots}" fill="url(#bark)"/><path d="${bark}" stroke="${c.trunk[2]}" stroke-width="4" opacity=".55" fill="none" stroke-linecap="round"/>${dots([...clump(706, 540, 30, 8, r, 8, 12), ...clump(764, 520, 22, 10, r, 8, 9), ...clump(884, 516, 28, 10, r, 8, 10), ...clump(954, 536, 34, 9, r, 9, 12)], c.leaf[1])}${shelf}
${canopy(c.leaf[2], [[700, 96, 120, 74], [830, 70, 140, 80], [950, 104, 110, 76], [610, 62, 70, 44]], 34, 30)}${vines}${canopy(c.leaf[1], [[720, 72, 110, 58], [850, 48, 130, 60], [964, 80, 90, 56], [622, 48, 56, 32]], 28, 26)}${canopy(c.leaf[0], [[700, 48, 76, 30], [820, 26, 96, 30], [930, 50, 70, 30]], 17, 20)}
${canopy(c.leaf[2], [[-14, 78, 60, 40]], 22, 18)}${canopy(c.leaf[1], [[-20, 66, 48, 28]], 18, 14)}
${pads}${ring}${fill(smooth([[0, 640], [180, 652], [420, 668], [640, 626], [820, 606], [1000, 612]]), c.near)}<path d="${ferns([[610, 632], [968, 610]])}${reeds([[24, 644], [66, 648], [118, 652], [560, 646], [900, 608]], 9, 1.4)}" fill="none" stroke="${c.near}" stroke-width="4" stroke-linecap="round"/>${specks(c, light, 5, [60, 400, 720, 620], light === 'night' ? 22 : 12)}` };
  },
  // A path between tall trees, with toadstools at the edge.
  forest(c, light) {
    const r = random(37), wall = (y, s, seed, tone) => { const q = random(seed); let all = []; for (let x = -20; x < 1030; x += 34 * s) all = all.concat(clump(x, y - q() * 34 * s, 34 * s, 40 * s, q, 20 * s, 6)); return `${dots(all, tone)}<path d="M0 ${y - 8}h1000V690H0z" fill="${tone}"/>`; };
    const tree = (x, w, lean, tone, top = 0) => `<path d="M${n(x - w * 1.5)} 640Q${n(x - w * 0.6)} 590 ${n(x - w * 0.5)} 480L${n(x + lean - w * 0.36)} ${top}h${n(w * 0.72)}L${n(x + w * 0.5)} 480Q${n(x + w * 0.7)} 590 ${n(x + w * 1.6)} 640Z" fill="${tone[0]}"/><path d="M${n(x + w * 0.12)} 630L${n(x + lean + w * 0.12)} ${top}h${n(w * 0.24)}L${n(x + w * 0.5)} 480Q${n(x + w * 0.7)} 590 ${n(x + w * 1.6)} 640Z" fill="${tone[1]}" opacity=".6"/>`;
    // Trunks further off, with a branch or two, that go up into the leaves overhead.
    const stand = (all, base) => all.map(([x, w, l], i) => { const s = i % 2 ? -1 : 1, y = 128 + (i * 53) % 90, q = x + l * (1 - y / base); return `<path d="M${n(x - w)} ${base}Q${n(x - w / 2)} ${base - 40} ${n(x - w * 0.46)} ${base - 110}L${n(x + l - w * 0.3)} 0h${n(w * 0.6)}L${n(x + w * 0.46)} ${base - 110}Q${n(x + w / 2)} ${base - 40} ${n(x + w)} ${base}z"/><path d="M${n(q)} ${y + 34}q${n(s * 14)} -30 ${n(s * 52)} ${-58}l${n(s * 5)} 4q${n(-s * 32)} 30 ${n(-s * 50)} 74z"/>`; }).join('');
    const over = (base, s, seed, tone) => { const q = random(seed); let all = []; for (let x = -30; x < 1040; x += 46 * s) all = all.concat(clump(x, base - 40 * s + q() * 26 * s, 44 * s, 34 * s, q, 19 * s, 8)); return `${dots(all, tone)}<path d="M0 0h1000V${n(base - 40 * s)}H0z" fill="${tone}"/>`; };
    const far = [[104, 11, 6], [196, 9, -5], [286, 12, 4], [372, 9, -4], [470, 11, 6], [618, 10, -5], [676, 11, 4]], mid = [[238, 21, -8], [512, 19, 8]];
    const crown = (x, y, s, tone, q = 26) => dots(clump(x, y, 110 * s, 60 * s, r, 30 * s, q), tone);
    return { defs: fade('floor', c.land[1], c.land[2]) + fade('way', c.land[0], c.stone[0]),
      art: `${wall(396, 1.15, 3, c.ridge[0])}${over(74, 1, 41, c.ridge[0])}<g fill="${c.ridge[1]}" opacity=".75">${stand(far, 500)}</g>${mist(420, 60, 0.8, c)}${wall(470, 1, 12, c.ridge[1])}${over(40, 1, 43, c.ridge[1])}${mist(480, 44, 0.7, c)}${shafts(c, light, 520, 1.15)}
${fill(smooth([[0, 520], [260, 506], [520, 516], [760, 504], [1000, 516]]), 'url(#floor)')}<path d="M462 511C440 528 494 546 462 574S318 632 262 700H452C470 652 560 612 552 574S494 532 484 511Z" fill="url(#way)" opacity=".8"/><path d="${reeds([[452, 552], [548, 560], [404, 600], [556, 600], [330, 636], [500, 640]], 12, 0.7)}" fill="none" stroke="${c.land[3]}" stroke-width="3" stroke-linecap="round"/>
<g fill="${c.ridge[2]}" opacity="${light === 'dawn' || light === 'day' ? 0.72 : 1}">${stand(mid, 528)}</g>
${rounds(curve([[0, 520], [1000, 512]]), random(8), 0.8, 44, c.ridge[2], x => (x < 200 || (x > 590 && x < 720) ? 1 : 0))}
${tree(728, 26, 10, [c.trunk[1], c.trunk[2]])}${crown(740, 66, 0.9, c.leaf[1])}${tree(886, 44, -14, [c.trunk[0], c.trunk[2]])}${crown(872, 52, 1.35, c.leaf[2], 34)}${crown(960, 96, 1, c.leaf[1])}${crown(850, 26, 0.9, c.leaf[0], 20)}${tree(34, 30, -8, [c.trunk[1], c.trunk[2]])}${crown(4, 82, 0.72, c.leaf[2])}${crown(-10, 58, 0.55, c.leaf[1])}
${fill(smooth([[0, 612], [200, 596], [300, 640], [430, 668], [600, 640], [780, 594], [1000, 588]]), c.near)}${toadstool(128, 606, 1.25, c.petal[1], c.snow)}${toadstool(160, 608, 0.8, c.petal[1], c.snow)}${toadstool(646, 628, 0.9, c.petal[1], c.snow)}<path d="${ferns([[60, 612], [214, 602], [566, 646], [964, 590], [700, 610]])}" fill="none" stroke="${c.leaf[2]}" stroke-width="4" stroke-linecap="round"/>${specks(c, light, 15, [80, 380, 720, 600], light === 'night' ? 22 : 13)}` };
  },
  // A field in flower running down to the hills, and one tree to sit under.
  wildflowers(c, light) {
    const r = random(71), back = ridge([[0, 352], [180, 306], [350, 350], [540, 300], [720, 346], [880, 306], [1000, 338]], 24, 52), a = curve([[0, 424], [240, 380], [500, 420], [760, 384], [1000, 412]]), b = curve([[0, 458], [260, 476], [540, 432], [800, 470], [1000, 442]]), d = curve([[0, 526], [280, 486], [560, 520], [820, 486], [1000, 508]]);
    const at = []; for (let i = 0; i < 120; i++) { const t = r() ** 0.8, x = r() * 1000, y = 520 + t * 130; at.push([x, y + (x > 560 ? -14 : 6), 0.5 + t * 0.95]); } at.sort((p, q) => p[1] - q[1]);
    const far = c.petal.map(col => { return dots(Array.from({ length: 90 }, () => { const x = r() * 1000; return [x, 480 + r() * 44 + (x < 300 ? 14 : 0), 1.6 + r() * 1.4]; }), col, ' opacity=".85"'); }).join('');
    const wings = (x, y, s, col, tilt) => `<g transform="translate(${x} ${y}) rotate(${tilt}) scale(${s})" fill="${col}"><path d="M0 0C-4 -14 -20 -18 -20 -6S-6 4 0 0C-4 4 -16 6 -13 13S-2 8 0 0ZM0 0C4 -14 20 -18 20 -6S6 4 0 0C4 4 16 6 13 13S2 8 0 0Z"/></g>`;
    return { defs: fade('back', c.ridge[0], c.ridge[1], 0, 0.6) + fade('fa', c.land[0], c.mist, 0, 0.5) + fade('fb', c.land[1], c.land[0], 0, 0.6) + fade('fd', c.land[1], c.land[2], 0, 0.6),
      art: `${fill(path(back), 'url(#back)')}${mist(374, 40, 0.8, c)}${fill(path(a), 'url(#fa)')}${rounds(a, random(4), 0.62, 26, c.ridge[2], x => (x < 210 || (x > 330 && x < 520) ? 1 : 0))}${mist(436, 32, 0.55, c)}${fill(path(b), 'url(#fb)')}<path d="${pines(b, 9, 0.7, 26, x => (x > 880 ? 1 : 0))}" fill="${c.ridge[3]}"/>
<g transform="translate(566 -22)"><path d="M196 500q10 -40 4 -86l-22 -30l6 -4l22 22l4 -34h9l2 40l22 -26l6 5l-24 38q-2 40 8 76z" fill="${c.trunk[1]}"/>${dots(clump(212, 344, 78, 50, r, 24, 26), c.leaf[2])}${dots(clump(204, 330, 66, 38, r, 19, 22), c.leaf[1])}${dots(clump(190, 314, 40, 20, r, 12, 14), c.leaf[0])}</g>
${fill(path(d), 'url(#fd)')}${far}${fill(smooth([[0, 590], [250, 578], [540, 604], [780, 566], [1000, 572]]), c.land[3])}${flowers(c, at, 23, c.near)}${light === 'day' || light === 'dawn' ? wings(500, 440, 0.8, c.petal[3], -18) + wings(540, 470, 0.55, c.petal[2], 24) + wings(396, 500, 0.6, c.petal[1], 10) : ''}
<path d="${reeds([[30, 660], [90, 660], [150, 664], [420, 668], [500, 664], [960, 620], [988, 616]], 5, 1.5)}" fill="none" stroke="${c.near}" stroke-width="3.500" stroke-linecap="round"/>${light === 'dusk' || light === 'night' ? specks(c, light, 25, [60, 420, 700, 610], light === 'night' ? 22 : 12) : ''}` };
  },
};
drawAll(import.meta.url, 'meadow', Object.keys(PLACES), (p, l) => frame(LIGHT[l], l, PLACES[p](LIGHT[l], l)));
