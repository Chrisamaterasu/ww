// Fallback places for the Tea Garden look: duck pond, glasshouse, willow walk, and garden tea veranda. "npm run art".
import { LIGHT, curve, dots, drawAll, fade, fill, frame, mist, n, path, random, reeds, smooth } from './scenes.mjs';

const GARDEN_LIGHT = {
  dawn: { ...LIGHT.dawn, sky: ['#d6ded6', '#e6e8df', '#f7e6dc', '#fff6e8'], sage: ['#a8c4b4', '#7ca392', '#527868'], water: ['#c8e2da', '#72a8a0'], glass: '#eaf5ee', frame: '#4a6b5f', wood: '#9e7f68', duck: '#fffdf7' },
  day: { ...LIGHT.day, sky: ['#a9d6cc', '#c9e6de', '#e4f2eb', '#f7f9f2'], sage: ['#98c7b0', '#639e85', '#3d7460'], water: ['#9bdcd4', '#40948e'], glass: '#e3f5ef', frame: '#34594c', wood: '#8f6d52', duck: '#ffffff' },
  dusk: { ...LIGHT.dusk, sky: ['#2b3e4f', '#3d5066', '#69687c', '#e6a888'], sage: ['#50686e', '#3a5058', '#25363d'], water: ['#988894', '#2d4e58'], glass: '#ffde9e', frame: '#2a3d3f', wood: '#574348', duck: '#e7e0e6' },
  night: { ...LIGHT.night, sky: ['#0d2229', '#14333d', '#1d4652', '#2b5e68'], sage: ['#2b4b4c', '#1e393c', '#132629'], water: ['#2e5c62', '#102930'], glass: '#ffd98c', frame: '#1b2f30', wood: '#3a323b', duck: '#cbd8dc' },
};

const duck = (c, x, y, s, sailor = false) => `<g transform="translate(${x} ${y}) scale(${s})">
  <ellipse cx="0" cy="4" rx="14" ry="5" fill="${c.duck}"/>
  <circle cx="9" cy="-4" r="6" fill="${c.duck}"/>
  <path d="M14 -4l5 1.5l-5 2z" fill="#e69232"/>
  ${sailor ? `<path d="M4 0h10v3.5H4z" fill="#2e67a8"/><circle cx="7" cy="-5" r="1.1" fill="#1b1c24"/>` : `<circle cx="11" cy="-5" r="1" fill="#1b1c24"/>`}
</g>`;

const willow = (c, x, y, s) => {
  const r = random(Math.round(x));
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M-8 0Q-5 -60 0 -100Q6 -60 8 0Z" fill="${c.wood}"/>
    ${dots([[0, -108, 38], [-32, -96, 26], [34, -96, 28], [-18, -126, 28], [20, -124, 28]], c.sage[1])}
    <g stroke="${c.sage[0]}" stroke-width="3.2" stroke-linecap="round" opacity=".8">${Array.from({ length: 11 }, (_, i) => { const a = -44 + i * 9; return `<path d="M${a} -96Q${a + (r() - 0.5) * 14} -52 ${a + (r() - 0.5) * 12} ${-16 + r() * 20}"/>`; }).join('')}</g>
  </g>`;
};

const PLACES = {
  pond(c, light) {
    const lit = light === 'day' ? 0 : light === 'dawn' ? 0.35 : 0.78;
    const bridge = `<g transform="translate(656 446)"><path d="M-90 36Q0 -28 90 36" fill="none" stroke="${c.wood}" stroke-width="14"/><path d="M-86 18Q0 -44 86 18" fill="none" stroke="${c.wood}" stroke-width="4"/></g>`;
    return {
      defs: fade('water', c.water[0], c.water[1]) + fade('bg', c.sage[0], c.sage[1]),
      art: `${fill(smooth([[0, 392], [240, 356], [520, 398], [760, 344], [1000, 376]]), 'url(#bg)')}${mist(408, 28, 0.55, c)}
        <path d="M0 448h1000v200H0z" fill="url(#water)"/>
        ${willow(c, 890, 466, 1.35)}${bridge}${duck(c, 536, 518, 1.1, true)}${duck(c, 488, 534, 0.85)}
        ${lit ? `<circle cx="718" cy="400" r="56" fill="url(#lamp)" opacity="${lit}"/>` : ''}
        ${fill(smooth([[0, 594], [280, 574], [580, 610], [820, 568], [1000, 558]]), c.sage[2])}
        <path d="${reeds([[40, 594], [96, 586], [910, 564], [960, 560]], 11, 1.3)}" fill="none" stroke="${c.sage[2]}" stroke-width="3" stroke-linecap="round"/>`,
    };
  },
  conservatory(c, light) {
    const lit = light === 'day' ? 0 : light === 'dawn' ? 0.45 : 0.9;
    const glasshouse = `<g transform="translate(620 278)">
      ${lit ? `<circle cx="136" cy="110" r="170" fill="url(#lamp)" opacity="${lit}"/>` : ''}
      <path d="M20 176V84Q20 40 136 28Q252 40 252 84V176Z" fill="${c.glass}" opacity="${lit ? 0.88 : 0.72}" stroke="${c.frame}" stroke-width="6"/>
      <path d="M136 28V176M78 36V176M194 36V176M20 112H252M20 144H252" stroke="${c.frame}" stroke-width="3.5"/>
      <path d="M108 176V122a28 28 0 0 1 56 0v54z" fill="${c.frame}" opacity=".35"/>
      <circle cx="136" cy="12" r="10" fill="${c.frame}"/>
    </g>`;
    return {
      defs: fade('bg', c.sage[0], c.sage[1]),
      art: `${fill(smooth([[0, 412], [280, 380], [560, 410], [820, 372], [1000, 392]]), 'url(#bg)')}${mist(420, 26, 0.5, c)}${glasshouse}
        ${fill(smooth([[0, 520], [280, 496], [560, 530], [820, 488], [1000, 498]]), c.sage[1])}
        ${fill(smooth([[0, 598], [280, 582], [580, 610], [820, 578], [1000, 566]]), c.sage[2])}`,
    };
  },
  willows(c) {
    return {
      defs: fade('water', c.water[0], c.water[1]) + fade('bg', c.sage[0], c.sage[1]),
      art: `${fill(smooth([[0, 396], [280, 372], [540, 404], [780, 366], [1000, 386]]), 'url(#bg)')}
        <path d="M0 452h1000v200H0z" fill="url(#water)"/>
        ${willow(c, 740, 470, 1.1)}${willow(c, 920, 482, 1.4)}${duck(c, 608, 520, 1, true)}
        ${fill(smooth([[0, 584], [260, 566], [560, 604], [820, 566], [1000, 558]]), c.sage[2])}`,
    };
  },
  veranda(c, light) {
    const lit = light === 'day' ? 0 : light === 'dawn' ? 0.35 : 0.85;
    return {
      defs: fade('bg', c.sage[0], c.sage[2]),
      art: `${fill(smooth([[0, 404], [260, 374], [540, 412], [790, 368], [1000, 388]]), 'url(#bg)')}${mist(424, 24, 0.55, c)}
        <g transform="translate(690 426)">
          ${lit ? `<circle cx="70" cy="-24" r="95" fill="url(#lamp)" opacity="${lit}"/>` : ''}
          <rect x="0" y="20" width="140" height="12" rx="6" fill="${c.wood}"/><path d="M20 32v90M120 32v90" stroke="${c.wood}" stroke-width="10"/>
          <path d="M52 20V-2a18 10 0 0 1 36 0v22z" fill="${c.duck}"/>
        </g>
        ${fill(smooth([[0, 594], [260, 578], [560, 606], [820, 572], [1000, 564]]), c.sage[2])}`,
    };
  },
};

drawAll(import.meta.url, 'garden', Object.keys(PLACES), (p, l) => {
  const c = { ...GARDEN_LIGHT[l], at: l === 'day' || l === 'night' ? [820, 114, l === 'night' ? 28 : 36] : [690, 310, 34] };
  return frame(c, l, PLACES[p](c, l));
});
