// Draws the storybook icon and the day and night scenes behind the countdown. Run "npm run art".
import { writeFileSync } from 'node:fs';
const INK = '#3b2f2a', out = new URL('../themes/storybook/', import.meta.url);

/** One little W: the outer strokes are raised arms, the bottom points are feet, the head sits over the middle peak. */
export const w = (x, y, s, coat, { skin = '#fbe0c6', ink = INK, hair = '#33282a', style = 0, lean = 0 } = {}) => {
  const d = 'M-78-62L-43 78L0-2L43 78L78-62';
  const top = style
    ? `<path d="M-31-70q2-36 31-36t31 36q-8-14-20-16q-22 12-42 16z" fill="${hair}" stroke="${ink}" stroke-width="6"/><circle cx="0" cy="-112" r="11" fill="${hair}" stroke="${ink}" stroke-width="6"/>`
    : `<path d="M-31-68q-2-38 31-38t31 38q-6-12-14-16q-20 6-34-2q-8 6-14 18z" fill="${hair}" stroke="${ink}" stroke-width="6"/>`;
  return `<g transform="translate(${x} ${y}) scale(${s}) rotate(${lean})" fill="none" stroke-linecap="round" stroke-linejoin="round">
<path d="${d}" stroke="${ink}" stroke-width="42"/><path d="${d}" stroke="${coat}" stroke-width="29"/>
<path d="M-78-62l1 3M78-62l-1 3" stroke="${skin}" stroke-width="29"/>
<circle cx="0" cy="-64" r="31" fill="${skin}" stroke="${ink}" stroke-width="7"/>${top}
<g fill="${ink}"><circle cx="-10" cy="-62" r="4.200"/><circle cx="10" cy="-62" r="4.200"/></g><path d="M-9-51q9 10 18 0" stroke="${ink}" stroke-width="4.500"/>
<g fill="#ef8f7c" opacity=".6"><circle cx="-20" cy="-53" r="5"/><circle cx="20" cy="-53" r="5"/></g></g>`;
};
const A = '#3f7893', B = '#c8556c';

writeFileSync(new URL('icon.svg', out), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f9c987"/><stop offset="1" stop-color="#fdeec6"/></linearGradient></defs>
<path d="M0 0h512v512H0z" fill="url(#s)"/><circle cx="256" cy="250" r="150" fill="#fff6d9" opacity=".75"/>
<path d="M0 382q130-62 262-28t250-22v180H0z" fill="#a9c78c"/><path d="M0 420q150-44 280-10t232-20v122H0z" fill="#86ae6c"/>
${w(162, 296, 1.2, A, { lean: -4 })}${w(350, 296, 1.2, B, { style: 1, lean: 4 })}
</svg>\n`);

const tree = (x, y, s, leaf, trunk) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-3 0h6v-18h-6z" fill="${trunk}"/><ellipse cx="0" cy="-34" rx="16" ry="22" fill="${leaf}"/></g>`;
const pine = (x, y, s, leaf, trunk) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-3 0h6v-10h-6z" fill="${trunk}"/><path d="M0-58l16 26h-8l14 24h-44l14-24h-8z" fill="${leaf}"/></g>`;
const cloud = (x, y, s, c, o = 1) => `<path transform="translate(${x} ${y}) scale(${s})" opacity="${o}" fill="${c}" d="M-34 18a16 16 0 0 1 2-31a22 22 0 0 1 40-8a17 17 0 0 1 26 15a12.600 12.600 0 0 1-2 24z"/>`;
const tufts = (list, c) => `<path d="${list.map(([x, y]) => `M${x} ${y}q-1-7-5-10m5 10q0-8 1-13m-1 13q2-7 6-9`).join('')}" fill="none" stroke="${c}" stroke-width="2.500" stroke-linecap="round"/>`;
const flowers = (list, a, b) => list.map(([x, y], i) => `<g transform="translate(${x} ${y})"><circle r="4.500" fill="${i % 2 ? a : b}"/><circle r="1.700" fill="#fff6d9"/></g>`).join('');

function scene(night) {
  const c = night
    ? { top: '#1d1f3d', mid: '#3a3560', low: '#6b4d73', far: '#3c4a6b', mid1: '#2f4a57', mid2: '#28414a', near: '#22363c', page: '#1f1d2b', leaf: '#23424a', pine: '#1f3a42', trunk: '#3a2d33', tuft: '#3d5a5c', wall: '#8d7a86', roof: '#6b3347', glow: '#ffd57a', door: '#4c3440', smoke: '#cfc4e0', path: '#4c5a5f' }
    : { top: '#f8cf95', mid: '#fce3b8', low: '#fdf2d3', far: '#bcd3c4', mid1: '#a5c592', mid2: '#8fb679', near: '#c5d8a4', page: '#f3f0dc', leaf: '#6f9a5d', pine: '#5b8a63', trunk: '#8a5a3c', tuft: '#6f9a5d', wall: '#fff6e3', roof: '#c8556c', glow: '#8dbcdf', door: '#a9714b', smoke: '#fffdf6', path: '#f1dfb4' };
  const stars = [[60, 40], [140, 90], [250, 34], [330, 78], [420, 30], [505, 70], [590, 110], [690, 36], [745, 120], [30, 130], [380, 130], [205, 130], [640, 66]];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 460" preserveAspectRatio="xMidYMax slice">
<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.top}"/><stop offset=".55" stop-color="${c.mid}"/><stop offset=".85" stop-color="${c.low}"/></linearGradient>
<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.near}"/><stop offset="1" stop-color="${c.page}"/></linearGradient></defs>
<path d="M0 0h800v460H0z" fill="url(#s)"/>
${night
    ? stars.map(([x, y], i) => `<path transform="translate(${x} ${y}) scale(${i % 3 ? 0.55 : 0.95})" d="M0-8q1 7 8 8q-7 1-8 8q-1-7-8-8q7-1 8-8z" fill="#ffeec2"/>`).join('') + `<path d="M598 118a46 46 0 1 0 44 66a38 38 0 0 1-44-66z" fill="#ffe7a8"/>`
    : `<circle cx="612" cy="170" r="72" fill="#fff3cd" opacity=".55"/><circle cx="612" cy="170" r="47" fill="#fbcb55"/>${cloud(520, 78, 1.3, '#fffdf6', 0.95)}${cloud(668, 206, 0.85, '#fffdf6', 0.9)}`}
<path d="M0 276q90-72 190-34t190-22q110-60 220 0t200-20v260H0z" fill="${c.far}"/>
<path d="M0 316q120-66 260-24t270-22q130-40 270 22v168H0z" fill="${c.mid1}"/>
${pine(60, 306, 0.9, c.pine, c.trunk)}${pine(92, 300, 1.15, c.pine, c.trunk)}${pine(748, 296, 1.05, c.pine, c.trunk)}${pine(716, 292, 0.8, c.pine, c.trunk)}
<g transform="translate(398 264) scale(.8)"><path d="M58-8q12-7 5-15t8-15" fill="none" stroke="${c.smoke}" stroke-width="8" stroke-linecap="round" opacity=".8"/><path d="M50-14h14v26h-14z" fill="${c.roof}"/><path d="M0 22h76v44q-38 10-76 0z" fill="${c.wall}"/><path d="M-10 26l22-34h52l22 34z" fill="${c.roof}"/><path d="M-1 26h78" stroke="${INK}" opacity=".18" stroke-width="4"/><path d="M31 68v-22a8 8 0 0 1 16 0v22z" fill="${c.door}"/><rect x="9" y="36" width="14" height="14" rx="3" fill="${c.glow}"/><rect x="54" y="36" width="14" height="14" rx="3" fill="${c.glow}"/></g>
<path d="M0 352q160-54 330-18t470-20v146H0z" fill="${c.mid2}"/>
<path d="M427 318q-6 18 8 30t-20 44t-70 70h104q30-44 40-72t-34-44t-14-28z" fill="${c.path}" opacity=".85"/>
<path d="M0 402q190-40 400-10t400-22v90H0z" fill="url(#g)"/>
${tufts([[70, 384], [168, 372], [420, 372], [470, 356], [746, 364], [30, 366]], c.tuft)}
${flowers([[110, 392], [136, 402], [446, 384], [404, 394], [726, 384], [762, 392], [492, 392]], '#d9657a', '#f3a63b')}
${w(546, 326, 0.52, A, { lean: -4 })}${w(632, 326, 0.52, B, { style: 1, lean: 4 })}
</svg>\n`;
}
writeFileSync(new URL('scene.svg', out), scene(false));
writeFileSync(new URL('scene-dark.svg', out), scene(true));
console.log('icon and scenes');
