// Fallback places for the Aegean Cove look: a natural sea arch, a quiet pebble cove, an anchored boat, and a white hillside chapel. "npm run art".
import { LIGHT, curve, dots, drawAll, fade, fill, frame, mist, n, path, random, reeds, ridge, smooth } from './scenes.mjs';

const COVE_LIGHT = {
  dawn: { ...LIGHT.dawn, sky: ['#cde0eb', '#e5dce6', '#fae0d6', '#fff2e2'], water: ['#b9e5e6', '#5aa5b5'], rock: ['#ede1cf', '#cbbda8', '#9c9288'], sand: '#f2e0cd', boat: '#fffcf6', trim: '#297288', bush: '#7c967d' },
  day: { ...LIGHT.day, sky: ['#8fd4e8', '#b8e5f0', '#dff2f5', '#f6f8f4'], water: ['#7fe0de', '#238ca3'], rock: ['#f3ead8', '#d2c2a8', '#9d9386'], sand: '#f4e6c9', boat: '#ffffff', trim: '#176e8c', bush: '#648f6e' },
  dusk: { ...LIGHT.dusk, sky: ['#2d3566', '#51447a', '#9c5d82', '#f2a47a'], water: ['#d99684', '#2e4e6a'], rock: ['#b59898', '#7d697a', '#524962'], sand: '#9b7b84', boat: '#e9dbe0', trim: '#4b648a', bush: '#474f63' },
  night: { ...LIGHT.night, sky: ['#0c1d36', '#152e50', '#1f446b', '#2c5a7f'], water: ['#2b6680', '#102c44'], rock: ['#586c82', '#3a4c62', '#263448'], sand: '#34475e', boat: '#c5d4e0', trim: '#385d82', bush: '#203b4a' },
};

const sea = (c, light, seed) => {
  const r = random(seed), [sx] = c.at, shine = light === 'night' ? '#e7f2ff' : c.sun;
  return `<path d="M0 404h1000v286H0z" fill="url(#sea)"/>
    <g stroke="${shine}" stroke-width="2.4" stroke-linecap="round" opacity=".48">${Array.from({ length: 18 }, (_, i) => { const y = 414 + i * 6.2, w = 18 + i * 5 + r() * 28; return `<path d="M${n(sx - w / 2 + (r() - 0.5) * 32)} ${n(y)}h${n(w)}"/>`; }).join('')}</g>
    <g stroke="${c.snow}" stroke-linecap="round" opacity=".26">${Array.from({ length: 20 }, () => { const y = 420 + r() * 140; return `<path d="M${n(r() * 980 - 30)} ${n(y)}h${n(28 + r() * 90)}" stroke-width="${n(1 + (y - 418) / 70)}"/>`; }).join('')}</g>`;
};

const motorboat = (c, x, y, s, lit) => `<g transform="translate(${x} ${y}) scale(${s})">
  <ellipse cx="0" cy="14" rx="52" ry="7" fill="${c.rock[2]}" opacity=".22"/>
  <path d="M-46 -2H48L36 14H-34Q-44 10 -46 -2Z" fill="${c.boat}"/>
  <path d="M-42 5H42L36 14H-34Z" fill="${c.trim}" opacity=".85"/>
  <path d="M-18 -2V-18H12L18 -2Z" fill="${c.snow}" opacity=".9"/>
  <path d="M-6 -18V-26H2V-18Z" fill="${c.trim}"/>
  <rect x="-52" y="-8" width="9" height="12" rx="2" fill="${c.rock[2]}"/>
  ${lit ? `<circle cx="38" cy="-4" r="34" fill="url(#lamp)" opacity="${lit}"/><circle cx="38" cy="-4" r="4" fill="${c.lit}"/>` : ''}
</g>`;

const shore = c => `${fill(smooth([[0, 616], [240, 594], [540, 612], [790, 578], [1000, 540]]), c.snow, ' opacity=".65"')}${fill(smooth([[0, 626], [260, 604], [560, 620], [800, 588], [1000, 550]]), c.sand)}`;

const PLACES = {
  arch(c, light) {
    const lit = light === 'night' ? 0.85 : light === 'dusk' ? 0.6 : 0;
    const far = ridge([[40, 404], [140, 382], [240, 392], [320, 404]], 8, 5, 3);
    const cliff = 'M510 430Q548 340 626 300Q710 240 820 218Q920 198 1000 172V690H510Z';
    const hole = 'M642 440Q666 350 734 342Q796 346 814 440Z';
    const shrubs = dots([[680, 290, 14], [710, 282, 11], [820, 224, 18], [860, 214, 14], [930, 198, 16]], c.bush);
    return {
      defs: fade('sea', c.water[0], c.water[1]) + fade('cliff', c.rock[0], c.rock[2], 0, 0.85) + `<clipPath id="archclip"><path d="${cliff} ${hole}" clip-rule="evenodd"/></clipPath>`,
      art: `${sea(c, light, 11)}<path d="${path(far)}Z" fill="${c.rock[1]}" opacity=".55"/>${mist(402, 22, 0.55, c)}
        <path d="${cliff}" fill="url(#cliff)" fill-rule="evenodd" clip-path="url(#archclip)"/>
        <path d="${hole}" fill="${light === 'dusk' ? c.sun : c.water[0]}" opacity="${light === 'dusk' ? 0.72 : 0.85}"/>
        <path d="M648 440Q676 382 732 378Q784 380 808 440Z" fill="${c.water[1]}" opacity=".42"/>${shrubs}
        ${motorboat(c, 598, 504, 1.05, lit)}${shore(c)}`,
    };
  },
  bay(c, light) {
    const lit = light === 'night' ? 0.8 : light === 'dusk' ? 0.55 : 0;
    const headL = ridge([[0, 398], [110, 378], [210, 388], [300, 404]], 8, 9, 3);
    const headR = ridge([[560, 406], [670, 360], [790, 316], [910, 280], [1000, 260]], 14, 15, 4);
    return {
      defs: fade('sea', c.water[0], c.water[1]) + fade('cliff', c.rock[0], c.rock[1]),
      art: `${sea(c, light, 23)}<path d="${path(headL)}V410H0Z" fill="${c.rock[1]}" opacity=".5"/>
        <path d="${path(headR)}V460H560Z" fill="url(#cliff)"/>${dots([[740, 336, 14], [790, 318, 12], [900, 286, 16]], c.bush)}
        ${mist(404, 18, 0.5, c)}${motorboat(c, 690, 486, 0.9, lit)}${shore(c)}`,
    };
  },
  boat(c, light) {
    const lit = light === 'night' ? 0.9 : light === 'dusk' ? 0.65 : 0;
    const isle = ridge([[460, 404], [580, 368], [710, 356], [850, 370], [1000, 344]], 10, 7, 3);
    return {
      defs: fade('sea', c.water[0], c.water[1]),
      art: `${sea(c, light, 31)}<path d="${path(isle)}V416H460Z" fill="${c.rock[1]}" opacity=".7"/>${mist(404, 24, 0.6, c)}
        ${motorboat(c, 690, 486, 1.38, lit)}${shore(c)}`,
    };
  },
  chapel(c, light) {
    const lit = light === 'day' ? 0 : light === 'dawn' ? 0.4 : 0.85;
    const hill = curve([[420, 430], [580, 370], [760, 326], [1000, 290]]);
    const chapel = `<g transform="translate(744 268)">
      ${lit ? `<circle cx="34" cy="34" r="90" fill="url(#lamp)" opacity="${lit}"/>` : ''}
      <rect x="0" y="20" width="68" height="38" fill="${c.boat}"/><path d="M-4 22Q34 -4 72 22Z" fill="${c.trim}"/>
      <path d="M26 58V34a8 8 0 0 1 16 0v24z" fill="${c.trim}"/><rect x="10" y="30" width="10" height="12" fill="${lit ? c.lit : c.water[1]}"/>
      <rect x="28" y="-12" width="12" height="18" fill="${c.boat}"/><path d="M34 -24v12M29 -19h10" stroke="${c.boat}" stroke-width="3" stroke-linecap="round"/>
    </g>`;
    return {
      defs: fade('sea', c.water[0], c.water[1]) + fade('cliff', c.rock[0], c.rock[2]),
      art: `${sea(c, light, 41)}<path d="${path(hill)}V690H420Z" fill="url(#cliff)"/>${chapel}${dots([[640, 366, 15], [680, 356, 12], [856, 324, 18], [910, 316, 15]], c.bush)}
        ${shore(c)}<path d="${reeds([[44, 622], [90, 616], [940, 560]], 9, 1.2)}" fill="none" stroke="${c.bush}" stroke-width="2.5" stroke-linecap="round"/>`,
    };
  },
};

drawAll(import.meta.url, 'cove', Object.keys(PLACES), (p, l) => {
  const c = { ...COVE_LIGHT[l], at: l === 'day' || l === 'night' ? [820, 120, l === 'night' ? 28 : 36] : [690, 310, 34] };
  return frame(c, l, PLACES[p](c, l));
});
