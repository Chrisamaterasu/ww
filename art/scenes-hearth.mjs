// Fallback places for the Cosy Window look: plant bay window, valley vines, lantern lane, and starry sill. "npm run art".
import { LIGHT, curve, dots, drawAll, fade, fill, frame, mist, n, path, random, smooth } from './scenes.mjs';

const HEARTH_LIGHT = {
  dawn: { ...LIGHT.dawn, sky: ['#e6d2cc', '#f3dcd2', '#fbe9d8', '#fff6e8'], wall: '#f0dfd2', wood: '#9c7157', leaf: ['#66997a', '#48755d'], vine: ['#96ab7a', '#6d8a62'], glow: '#ffd996' },
  day: { ...LIGHT.day, sky: ['#b6d8e6', '#d1e7ef', '#e9f2ee', '#faf5ea'], wall: '#f5ece0', wood: '#a87856', leaf: ['#58946e', '#3b6e52'], vine: ['#85a86a', '#598252'], glow: '#fff0c4' },
  dusk: { ...LIGHT.dusk, sky: ['#3c2954', '#63406d', '#9e5d74', '#eb9e78'], wall: '#5e4356', wood: '#573d3d', leaf: ['#3a5e52', '#26423d'], vine: ['#5a5968', '#3e4254'], glow: '#ffd485' },
  night: { ...LIGHT.night, sky: ['#131736', '#1c244c', '#293568', '#3d4c80'], wall: '#2e2638', wood: '#3b2c32', leaf: ['#284844', '#1a3232'], vine: ['#2c3852', '#1c273e'], glow: '#ffda8c' },
};

const plant = (c, x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">
  <path d="M-16 0L-12 24H12L16 0Z" fill="${c.roof}"/>
  <path d="M0 0Q-24 -34 -8 -54M0 0Q24 -32 10 -52M0 0Q-34 -18 -26 -36M0 0Q34 -18 28 -36" stroke="${c.leaf[0]}" stroke-width="10" stroke-linecap="round" fill="none"/>
  <path d="M0 0Q-12 -24 0 -46" stroke="${c.leaf[1]}" stroke-width="9" stroke-linecap="round" fill="none"/>
</g>`;

const sill = (c, lit) => `<path d="M0 546H1000V690H0Z" fill="${c.wood}"/><path d="M0 538H1000V554H0Z" fill="${c.wall}" opacity=".35"/>
  <g transform="translate(806 520)">${lit ? `<circle cx="0" cy="-10" r="68" fill="url(#lamp)" opacity="${lit}"/>` : ''}<rect x="-18" y="-12" width="36" height="36" rx="8" fill="${c.glow}" opacity="${lit ? 0.9 : 0.4}"/></g>
  ${plant(c, 926, 520, 1.1)}`;

const PLACES = {
  baywindow(c, light) {
    const lit = light === 'day' ? 0 : light === 'dawn' ? 0.35 : 0.85;
    return {
      defs: fade('hill', c.vine[0], c.vine[1]),
      art: `${fill(smooth([[0, 420], [260, 386], [560, 428], [820, 376], [1000, 398]]), 'url(#hill)')}${mist(430, 26, 0.55, c)}
        <path d="M780 0H1000V546H910Q860 120 780 0Z" fill="${c.wall}" opacity=".85"/>${sill(c, lit)}`,
    };
  },
  vines(c, light) {
    const lit = light === 'day' ? 0 : light === 'dawn' ? 0.3 : 0.78;
    const rows = Array.from({ length: 6 }, (_, i) => `<path d="M0 ${454 + i * 24}Q500 ${428 + i * 20} 1000 ${466 + i * 22}" stroke="${c.vine[1]}" stroke-width="5" opacity=".7" fill="none"/>`).join('');
    return {
      defs: fade('hill', c.vine[0], c.vine[1]),
      art: `${fill(smooth([[0, 404], [240, 366], [520, 412], [780, 360], [1000, 384]]), 'url(#hill)')}${rows}
        <g transform="translate(760 330)">${lit ? `<circle cx="34" cy="24" r="95" fill="url(#lamp)" opacity="${lit}"/>` : ''}<path d="M0 16h68v34H0z" fill="${c.wall}"/><path d="M-6 18L34 -12L74 18Z" fill="${c.roof}"/><rect x="26" y="26" width="16" height="16" fill="${c.glow}"/></g>
        ${fill(smooth([[0, 588], [260, 568], [560, 602], [820, 562], [1000, 554]]), c.vine[1])}`,
    };
  },
  teahouse(c, light) {
    const lit = light === 'day' ? 0.2 : 0.9;
    return {
      defs: fade('hill', c.vine[0], c.vine[1]),
      art: `${fill(smooth([[0, 420], [260, 388], [560, 424], [820, 376], [1000, 396]]), 'url(#hill)')}
        <g transform="translate(720 356)">${lit ? `<circle cx="70" cy="40" r="110" fill="url(#lamp)" opacity="${lit}"/>` : ''}
          <rect x="0" y="24" width="140" height="72" fill="${c.wall}"/><path d="M-18 28L70 -16L158 28Z" fill="${c.roof}"/>
          <rect x="28" y="42" width="24" height="32" fill="${c.glow}"/><rect x="88" y="42" width="24" height="32" fill="${c.glow}"/>
        </g>${fill(smooth([[0, 560], [260, 540], [560, 578], [820, 544], [1000, 536]]), c.wood)}`,
    };
  },
  starlight(c, light) {
    const lit = light === 'day' ? 0 : 0.9;
    return {
      defs: fade('hill', c.vine[0], c.vine[1]),
      art: `${fill(smooth([[0, 434], [280, 408], [560, 444], [820, 398], [1000, 416]]), 'url(#hill)')}${sill(c, lit)}`,
    };
  },
};

drawAll(import.meta.url, 'hearth', Object.keys(PLACES), (p, l) => {
  const c = { ...HEARTH_LIGHT[l], at: l === 'day' || l === 'night' ? [820, 114, l === 'night' ? 28 : 36] : [690, 310, 34] };
  return frame(c, l, PLACES[p](c, l));
});
