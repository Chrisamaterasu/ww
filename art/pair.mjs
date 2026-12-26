// Draws the two W's: "npm run art". Each is a list of shapes, so a pale paper edge can be cut around the whole figure,
// which keeps them clear of any picture behind. What they wear and hold changes with the time of day.
import { mkdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const INK = '#2a2634', HAIR = '#16151d', SHINE = '#4b4f69', SKIN = '#f7d5b5', PAPER = '#fffaf0', CREAM = '#fff3dc';
const BODY = 'M-78-60L-43 74L0 2L43 74L78-60';
const line = (d, stroke, w, more = {}) => ({ d, stroke, w, ...more });
const fill = (d, colour, w = 5) => ({ d, fill: colour, stroke: INK, w });
const soft = (d, colour, o = 1) => ({ d, fill: colour, o, inside: true });
const mark = (d, stroke, w, more = {}) => ({ d, stroke, w, inside: true, ...more });
const disc = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
const oval = (x, y, a, b) => `M${x - a} ${y}a${a} ${b} 0 1 0 ${2 * a} 0a${a} ${b} 0 1 0 ${-2 * a} 0z`;

// ---- things to hold, drawn around the hand at 0,0
const HOLD = {
  mug: [fill('M-15-30h27v24q0 7-7 7h-13q-7 0-7-7z', '#f4b65a'), line('M12-24q11 0 11 8t-11 8', INK, 11), line('M12-24q11 0 11 8t-11 8', '#f4b65a', 4), mark('M-9-13h15', CREAM, 4), fill('M-17-33q0-6 6-6h19q6 0 6 6q0 4-5 4q-1 7-5 7t-5-6h-11q-5 0-5-5z', '#6b3b2a', 4), fill('M-13-46l10-2 2 9-10 2zM1-47l10 1-1 9-10-1z', PAPER, 3.6), mark('M-7-55q-5-5 0-10t0-9M7-55q-5-5 0-10t0-9', PAPER, 4, { o: 0.9 })],
  violin: [line('M4 24L-3-12', INK, 11), line('M4 24L-3-12', '#4a2b20', 5), fill('M-12-86C2-90 9-79 6-71C4-66 5-63 10-60C22-52 21-34 5-29C-12-24-24-36-20-50C-18-56-19-59-23-61C-31-66-26-82-12-86Z', '#c06a32', 5), soft('M-13-80C-5-83 0-78-1-72C-9-76-17-72-22-68C-24-73-20-78-13-80Z', '#e59a5c', 0.9), mark('M-4-30L-11-74', '#3a221a', 3.2), mark('M-14-62q-3 5 1 10M3-65q4 4 2 10', '#3a221a', 2.6), mark('M-10-44l10-2', CREAM, 3)],
  pad: [fill('M-19-27Q0-34 19-27Q31-22 29-4Q26 7 17 1L10-6H-10L-17 1Q-26 7-29-4Q-31-22-19-27Z', '#e9e4f2'), mark('M-14-21v9M-18.500-16.500h9', INK, 3.6), soft(`${disc(12, -20, 2.7)}${disc(18, -14, 2.7)}`, '#c8556c')],
  puzzle: [fill('M-19-42h11a7.500 7.500 0 1 1 14 0h12v13a7.500 7.500 0 1 1 0 14v13h-37v-13a7.500 7.500 0 1 0 0-14z', '#7fb7a4'), soft('M-14-37h9v5h-9z', '#c9e8da', 0.9)],
  tea: [line('M4-34L10-60', INK, 9), line('M4-34L10-60', '#c8556c', 4.5), fill('M-16-36h32l-5 34q-1 5-6 5h-10q-5 0-6-5z', '#f1d3ae'), fill('M-19-41h38v7h-38z', PAPER, 4), soft([[-6, -4], [1, -2], [7, -5], [-3, -10], [5, -11]].map(p => disc(...p, 2.9)).join(''), '#3a221a')],
  balloon: [line('M0 2Q7-12-2-26', INK, 7), line('M0 2Q7-12-2-26', PAPER, 2.6), fill('M-2-30C-26-38-32-64-20-78C-8-91 14-88 21-73C28-56 18-35-2-30Z', '#e58a3c', 5), fill('M-8-25L-2-32L5-26Z', '#e58a3c', 4), mark('M-17-64q3-10 12-12', '#fbd3a4', 4.5)],
  cake: [fill('M-25-14L24-29V-3H-25Z', '#f7e0b6', 5), mark('M-23-6H22', '#c8556c', 5, { cap: 'butt' }), fill('M-25-14L24-29Q28-39 17-42Q-14-40-25-22Z', '#f3a9b8', 5), fill(disc(6, -44, 6.5), '#c9334c', 4), mark('M8-50q2-6 8-7', '#3f7a4c', 3.4), fill('M-31-3H30L25 5H-26Z', PAPER, 4.5)],
};
const held = (what, x, y, turn = 0) => HOLD[what].map(s => ({ ...s, at: `translate(${x} ${y}) rotate(${turn})` }));

// ---- faces
const FACE = {
  // One eyebrow up and a crooked grin.
  cheeky: [soft(`${oval(-12, -58, 4.6, 5.6)}${oval(13, -58, 4.6, 5.6)}`, INK), soft(`${disc(-10.500, -60.500, 1.6)}${disc(14.500, -60.500, 1.6)}`, PAPER), mark('M-19-69q6-4 12-1M7-73q7-5 14 0', INK, 3.6), mark('M-8-45q9 8 19-2', INK, 4)],
  // A wink and an open laugh.
  wink: [soft(oval(-13, -58, 4.6, 5.8), INK), soft(disc(-11.500, -60.500, 1.7), PAPER), mark('M7-57q6-6 13 0', INK, 4), mark('M-20-60l-5-3M-19-64l-4-4', INK, 2.6), { d: 'M-9-47q9 2.500 19 0q-1 12-9.500 12t-9.500-12z', fill: '#8c2f45', stroke: INK, w: 3.4, inside: true }, soft('M-4-38.500q4.500-3 9 0q-4 4-9 0z', '#f08a8a')],
  yawn: [mark('M-19-58q6 4 12 0M7-58q6 4 12 0', INK, 4), { d: oval(0, -42, 5.5, 6.5), fill: '#8c2f45', stroke: INK, w: 3.4, inside: true }],
  sleepy: [mark('M-19-58h12M7-58h12', INK, 4), soft('M-17-57q4 6 8 0zM9-57q4 6 8 0z', INK), mark('M-6-44q6 5 13 0', INK, 4)],
  asleep: [mark('M-19-59q6 6 12 0M7-59q6 6 12 0', INK, 4), mark('M-5-44q5 4 10 0', INK, 4)],
  happy: [mark('M-19-56q6-8 12 0M7-56q6-8 12 0', INK, 4), mark('M-9-47q9 9 19 0', INK, 4)],
};
const cheeks = soft(`${oval(-22, -48, 5.5, 3.8)}${oval(23, -48, 5.5, 3.8)}`, '#ee8a78', 0.62);

function figure({ coat, trim, pattern, boots, face, hair, wear = [], hold = [], back = [] }) {
  return [...back,
    line(BODY, INK, 38), line(BODY, coat, 29),
    ...(pattern === 'stripes' ? [mark('M-71-33L-50 47M71-33L50 47', trim, 29, { dash: '6 11', cap: 'butt' })] : [mark('M-73-38L-49 52M73-38L49 52M-30 52L-8 14M30 52L8 14', trim, 7, { dash: '0 17' })]),
    // hands, cuffs and boots
    line('M-78-60l1.500 5M78-60l-1.500 5', SKIN, 29, { inside: true }), mark('M-88-41l27-7M88-41l-27-7', INK, 10, { cap: 'butt' }), mark('M-88-41l27-7M88-41l-27-7', trim, 6, { cap: 'butt' }),
    ...[-43, 43].flatMap(x => [fill(`M${x - 19} 62h38v18q9 2 9 11v3h-52v-13q5-5 5-19z`, boots), mark(`M${x - 23} 92h49`, CREAM, 4.5, { cap: 'butt' })]),
    // collar, head, hair
    line('M-13-22Q0-10 13-22', INK, 17, { inside: true }), line('M-13-22Q0-10 13-22', trim, 9, { inside: true }),
    fill(`${disc(-34, -55, 6)}${disc(34, -55, 6)}`, SKIN, 5), fill(disc(0, -59, 34), SKIN, 5.5), cheeks, ...FACE[face], ...hair, ...wear, ...hold];
}

const SHORT = [fill('M-36-58C-42-88-24-106-4-102C2-110 14-110 18-104C36-102 42-82 36-58C34-66 31-72 27-76C22-73 15-74 11-79C7-73-3-72-9-78C-13-71-21-69-27-73C-31-70-34-65-36-58Z', HAIR, 4), mark('M-19-91q7-6 15-5M8-99q9 0 14 7', SHINE, 3.6)];
const MESSY = [...SHORT.slice(0, 1), fill('M-6-101q-7-12 3-17q-2 9 7 15zM12-104q3-13 15-10q-8 4-7 13z', HAIR, 4), mark('M-19-91q7-6 15-5M8-97q9 0 14 7', SHINE, 3.6)];
const BOB_BACK = [fill('M-34-74C-46-56-48-38-43-24Q-31-17-21-26L-20-62ZM34-74C46-56 48-38 43-24Q31-17 21-26L20-62Z', HAIR, 4)];
const FRINGE = [fill('M-37-54C-42-86-22-102 0-102S42-86 37-54C33-62 30-70 25-76C12-68-8-68-19-80C-27-74-34-66-37-54Z', HAIR, 4), mark('M-21-90q9-6 20-6', SHINE, 3.6), mark('M12-93q9 3 14 11', SHINE, 3)];
const CLIP = [mark('M20-86l13 9', '#e6a23c', 6.5)];
const GLASSES = [mark(`${oval(-13, -58, 11.5, 10.5)}${oval(13, -58, 11.5, 10.5)}`, '#2f6fd0', 4.4), mark('M-20-63q2-3 5-3.500M6-63q2-3 5-3.500', PAPER, 2.4), mark('M-2-60q2-2.500 4 0M-24.500-60l-8-2M24.500-60l8-2', '#2f6fd0', 4.4)];
const PHONES = [line('M-38-58C-42-122 42-122 38-58', INK, 11), line('M-38-58C-42-122 42-122 38-58', '#e9e4f2', 5.5), fill('M-47-70h11v24h-11q-6-12 0-24zM47-70h-11v24h11q6-12 0-24z', '#e6a23c', 4.5)];
const CAP = [fill('M-37-74C-34-112 8-124 40-104C54-94 60-76 57-62C46-80 36-84 28-80C8-90-18-86-37-74Z', '#6f86c9', 5), fill(disc(57, -58, 8), CREAM, 4.5), fill('M-40-72Q-6-94 34-78L31-68Q-6-82-37-62Z', CREAM, 4.5), mark('M-10-104l4 16M12-108l3 18M32-102l-2 16', CREAM, 3.6, { o: 0.75 })];
const MASK = [fill('M-33-84Q0-94 33-84Q36-68 20-68Q8-68 0-76Q-8-68-20-68Q-36-68-33-84Z', '#e8c4d8', 4.5), mark('M-20-78q5 4 10 0M10-78q5 4 10 0', '#8a4b6d', 3)];
/** A paper hat each, for the day itself. */
const hat = (colour, dots, x = 0) => [fill(`M${x - 21}-94Q${x}-102 ${x + 21}-94L${x + 2}-142Z`, colour, 5), soft([[-8, -103], [7, -104], [0, -117], [-3, -129]].map(p => disc(p[0] + x, p[1], 3.2)).join(''), dots), fill(disc(x + 2, -143, 7), PAPER, 4)];
const ZED = [mark('M52-122h13l-13 14h13M74-146h10l-10 11h10', PAPER, 5)];

const A = { coat: '#3b7a98', trim: '#ffe3ad', pattern: 'stripes', boots: '#5b3a34' }, B = { coat: '#c9536c', trim: '#ffe9d2', pattern: 'dots', boots: '#d99a3d' };
const PAIRS = {
  dawn: [{ ...A, face: 'sleepy', hair: MESSY, wear: GLASSES, hold: held('mug', -84, -76, -8) }, { ...B, face: 'yawn', hair: FRINGE, back: BOB_BACK }],
  day: [{ ...A, face: 'cheeky', hair: SHORT, wear: GLASSES, hold: held('violin', -84, -66, -16) }, { ...B, face: 'wink', hair: [...FRINGE, ...CLIP], back: BOB_BACK, hold: held('puzzle', 86, -76, 12) }],
  dusk: [{ ...A, face: 'happy', hair: SHORT, wear: [...GLASSES, ...PHONES], hold: held('pad', -86, -78, -12) }, { ...B, face: 'happy', hair: [...FRINGE, ...CLIP], back: BOB_BACK, hold: held('tea', 86, -74, 8) }],
  // The day they've been counting down to.
  party: [{ ...A, face: 'happy', hair: SHORT, wear: [...GLASSES, ...hat('#e6a23c', '#fff3dc', -4)], hold: held('balloon', -84, -72, -6) }, { ...B, face: 'wink', hair: [...FRINGE, ...CLIP], back: BOB_BACK, wear: hat('#4f97a8', '#ffe9d2', 4), hold: held('cake', 86, -76, 6) }],
  icon: [{ ...A, face: 'cheeky', hair: SHORT, wear: GLASSES }, { ...B, face: 'wink', hair: [...FRINGE, ...CLIP], back: BOB_BACK }],
  night: [{ ...A, face: 'asleep', hair: SHORT, wear: CAP }, { ...B, face: 'asleep', hair: FRINGE, back: BOB_BACK, wear: [...MASK, ...ZED] }],
};

const put = (s, edge) => {
  if (edge && s.inside) return '';
  const stroke = edge ? PAPER : s.stroke, w = edge ? (s.w ?? 0) + 11 : s.w;
  return `<path${s.at ? ` transform="${s.at}"` : ''} d="${s.d}"${s.fill ? ` fill="${edge ? PAPER : s.fill}"` : ' fill="none"'}${stroke ? ` stroke="${stroke}" stroke-width="${w}"` : ''}${!edge && s.dash ? ` stroke-dasharray="${s.dash}"` : ''}${!edge && s.cap ? ` stroke-linecap="${s.cap}"` : ''}${!edge && s.o ? ` opacity="${s.o}"` : ''}/>`;
};
export function pair(light, { x = [150, 322], y = 178, s = 1, shadow = true } = {}) {
  const both = PAIRS[light].map((p, i) => ({ shapes: figure(p), at: `translate(${x[i]} ${y}) scale(${s}) rotate(${light === 'night' ? (i ? -5 : 6) : i ? 4 : -4})` }));
  return `${shadow ? both.map((_, i) => `<ellipse cx="${x[i]}" cy="${y + 94 * s}" rx="${84 * s}" ry="${9 * s}" fill="#1b1830" opacity=".26"/>`).join('') : ''}<g stroke-linecap="round" stroke-linejoin="round">${[true, false].map(edge => both.map(b => `<g transform="${b.at}">${b.shapes.map(q => put(q, edge)).join('')}</g>`).join('')).join('')}</g>`;
}
export const pairFile = light => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 472 288">${pair(light)}</svg>\n`;
export const pairLights = Object.keys(PAIRS).filter(l => l !== 'icon');

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const out = new URL('../themes/storybook/pair/', import.meta.url); mkdirSync(out, { recursive: true });
  for (const l of pairLights) writeFileSync(new URL(`${l}.svg`, out), pairFile(l));
  console.log(`${pairLights.length} pairs`);
}
