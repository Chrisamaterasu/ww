// Draws the two of them: "npm run art". Three styles, five times of day, and for the one on the right two ways to wear their hair and two sets of clothes.
// Each drawing is a list of shapes, so a pale paper edge can be cut around the whole figure, which keeps it clear of any picture behind.
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const INK = '#2a2634', HAIR = '#1a1922', SHINE = '#565a76', SKIN = '#f7d3b2', PAPER = '#fffaf0', CREAM = '#f6e8cc', WHITE = '#fffdf8', FOLD = '#d6cfe2';
const BLUE = '#2f6fd0', GOLD = '#d9a441', YELLOW = '#f4c430', NAVY = '#2f3f6e', COAL = '#3b3a47', CORAL = '#e0718a', KHAKI = '#c2a878', TAN = '#9a6237', SKY = '#8cc4e6', LILAC = '#c3b1e4', JEANS = '#7386a8', RED = '#e0574f', DARK = '#33323d';
const line = (d, stroke, w, more = {}) => ({ d, stroke, w, ...more });
const fill = (d, colour, w = 4.5, more = {}) => ({ d, fill: colour, stroke: INK, w, ...more });
const soft = (d, colour, o = 1) => ({ d, fill: colour, o, inside: true });
const mark = (d, stroke, w, more = {}) => ({ d, stroke, w, inside: true, ...more });
const oval = (x, y, a, b = a) => `M${x - a} ${y}a${a} ${b} 0 1 0 ${2 * a} 0a${a} ${b} 0 1 0 ${-2 * a} 0z`;
const limb = (d, colour, w) => [line(d, INK, w + 9), line(d, colour, w)];
const fist = (x, y, a = 9.5, b = 8.5) => fill(oval(x, y, a, b), SKIN, 4);
const at = (t, shapes) => shapes.map(s => ({ ...s, at: s.at ? `${t} ${s.at}` : t }));
const put = (s, edge) => {
  if (edge && s.inside) return '';
  const w = edge ? (s.w ?? 0) + 11 : s.w, stroke = edge ? PAPER : s.stroke;
  return `<path${s.at ? ` transform="${s.at}"` : ''} d="${s.d}" fill="${s.fill ? (edge ? PAPER : s.fill) : 'none'}"${stroke ? ` stroke="${stroke}" stroke-width="${+w.toFixed(1)}"` : ''}${!edge && s.dash ? ` stroke-dasharray="${s.dash}"` : ''}${!edge && s.cap ? ` stroke-linecap="${s.cap}"` : ''}${!edge && s.o ? ` opacity="${s.o}"` : ''}/>`;
};
const drawn = shapes => `<g stroke-linecap="round" stroke-linejoin="round">${[true, false].map(edge => shapes.map(s => put(s, edge)).join('')).join('')}</g>`;
const shade = list => list.map(([x, y, a, b]) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="#1b1830" opacity=".26"/>`).join('');

/** What the one on the right wears: a bit of everything, or greens from mint to forest. */
const WEARS = {
  mixed: { gym: CORAL, seam: '#c4536d', trim: '#f7b6c4', pale: '#ffe3ea', gymDots: '#f2a3b4', band: CORAL, night: LILAC, legs: '#e9e0f7', nightDots: '#e3d8f5', top: SKY, topDots: WHITE, dress: WHITE, fold: FOLD, bloom: '#c9b9e0', neck: '#d9cdea' },
  green: { gym: '#63ab7c', seam: '#3f7d58', trim: '#cdebd2', pale: '#eefaf0', gymDots: '#9ad0aa', band: '#7fcb97', night: '#a5d9b6', legs: '#e2f4e6', nightDots: '#d6f1de', top: '#3d7a58', topDots: '#6fae88', dress: '#a9d3b0', fold: '#74a883', bloom: WHITE, neck: '#e4f3e6' },
};

// ---- faces, around the middle of the face
const FACE = 'M-35-8C-36-38 36-38 35-8C35 20 19 36 0 36S-35 20-35-8Z';
const CHEEKS = soft(`${oval(-24, 11, 6, 4)}${oval(24, 11, 6, 4)}`, '#ee8a78', 0.55);
const OPEN = [soft(`${oval(-14, 0, 4.2, 5)}${oval(14, 0, 4.2, 5)}`, INK), soft(`${oval(-12.6, -2, 1.5)}${oval(15.4, -2, 1.5)}`, PAPER)];
const LASHES = [mark('M-19-3l-4-2.500M19-3l4-2.500', INK, 2.8)];
const LAUGH = [{ d: 'M-13 13q13 4 26 0q-1 15-13 15t-13-15z', fill: '#8c2f45', stroke: INK, w: 3.4, inside: true }, soft('M-10.500 15q10.500 2.600 21 0l-1 4.200q-9.500 2-19 0z', WHITE), soft('M-6 25q6-4 12 0q-6 4-12 0z', '#f08a8a')];
const SMILE = [{ d: 'M-11 14q11 3 22 0q-2 10-11 10t-11-10z', fill: WHITE, stroke: INK, w: 3.4, inside: true }];
const LOOKS = {
  bright: [...OPEN, ...LAUGH], warm: [...OPEN, ...LASHES, ...SMILE], glad: [mark('M-20 2q6-8 12 0M8 2q6-8 12 0', INK, 3.8), ...SMILE],
  sleepy: [mark('M-20-2h13M7-2h13', INK, 3.8), soft('M-18-1q5 7 9 0zM9-1q4 7 9 0z', INK), mark('M-7 17q7 5 14 0', INK, 3.8)],
  yawn: [mark('M-20-1q6 4 12 0M8-1q6 4 12 0', INK, 3.8), { d: oval(0, 18, 6, 7.5), fill: '#8c2f45', stroke: INK, w: 3.4, inside: true }],
  asleep: [mark('M-20-1q6 6 12 0M8-1q6 6 12 0', INK, 3.8), mark('M-5 17q5 4 10 0', INK, 3.8)],
};
const GLASSES = [mark('M-26-6v5q0 9 11 9t11-9l1-4M26-6v5q0 9-11 9t-11-9l-1-4', BLUE, 2.2), mark('M-27-7q12-4 24 0q3-2 6 0q12-4 24 0', BLUE, 4.6), mark('M-27-7l-8 2M27-7l8 2', '#7db4ff', 4.6)];
const SPIKES = [fill('M-37-3C-41-18-40-30-36-39L-36-49L-27-47L-23-58L-14-52L-7-62L1-54L10-61L15-52L25-56L27-46L36-46L36-37C40-28 41-16 37-3C35-12 33-19 29-25C20-31 10-27 0-29C-11-31-21-28-29-25C-33-19-35-12-37-3Z', HAIR, 4), mark('M-22-42q8-5 17-4M7-46q9 0 15 6', SHINE, 3.2)];
const FLAT = [fill('M-37-3C-41-20-39-36-30-44H30C39-36 41-20 37-3C35-12 33-19 29-25C20-31 10-27 0-29C-11-31-21-28-29-25C-33-19-35-12-37-3Z', HAIR, 4)];
const NIGHTCAP = [fill('M-40-19C-36-60 10-72 42-50C58-39 64-20 61-5C49-25 38-29 29-25C8-36-20-32-40-19Z', '#6f86c9', 4.8), fill(oval(61, 0, 8.5), CREAM, 4.3), fill('M-43-17Q-6-41 36-24L33-13Q-6-28-40-6Z', CREAM, 4.3), mark('M-10-50l4 15M13-55l4 18M35-49l-2 16', CREAM, 3.6, { o: 0.75 })];
/** The one on the left: short black hair that stands up, and blue glasses. */
const left = (look = 'bright', { wear = [], hair = SPIKES, glasses = true } = {}) => [
  fill(`${oval(-35, 1, 6.5, 7.5)}${oval(35, 1, 6.5, 7.5)}`, SKIN, 4.5), fill(FACE, SKIN, 5), CHEEKS, mark('M-22-15q7-5 14-2M8-17q7-3 14 2', INK, 3.4), ...LOOKS[look], ...(glasses ? GLASSES : []), ...hair, ...wear];

const TAIL = [fill('M18 6C44 2 58 20 53 44C51 58 43 68 37 64C41 50 37 36 18 30Z', HAIR, 4), mark('M44 24q4 12 1 26', SHINE, 3), mark('M33 14q7 3 9 9', GOLD, 5)];
const CUTS = {
  tied: { back: side => (side < 0 ? TAIL.map(s => ({ ...s, at: 'scale(-1 1)' })) : TAIL), front: [fill('M-37 2C-46-42-22-60 0-60S46-42 37 2C35-9 31-17 24-22C14-26 4-26-6-31C-10-23-24-21-30-12C-33-8-35-4-37 2Z', HAIR, 4), mark('M-33 0q-4 11-1 22M34 0q3 9 1 17', HAIR, 3.4)] },
  short: { back: () => [fill('M-36-16C-49 0-48 20-42 31Q-30 37-20 28V0H20V28Q30 37 42 31C48 20 49 0 36-16Z', HAIR, 4)], front: [fill('M-42 22C-48 2-47-24-37-40C-27-56-12-60 0-60S27-56 37-40C47-24 48 2 42 22C36 26 31 23 31 16C33 4 32-8 25-19C13-21 3-25-5-31C-10-22-22-19-27-11C-32-1-33 6-31 16C-31 23-36 26-42 22Z', HAIR, 4), mark('M-39-6q-3 12-1 23', SHINE, 3)] },
};
const TOP = [mark('M8-50q14 4 20 16', SHINE, 3)];
const SHADES = [mark('M-12-55q12-4 23 0', SHINE, 3), mark('M-29-37q-8 6-9 17M29-37q8 6 9 17', INK, 9), mark('M-29-37q-8 6-9 17M29-37q8 6 9 17', CREAM, 4.5), fill('M-28-47Q-15-52-3-47Q0-49 3-47Q15-52 28-47Q32-38 26-30Q16-26 7-31Q2-36 0-40Q-2-36-7-31Q-16-26-26-30Q-32-38-28-47Z', CREAM, 3.8), soft('M-24-43Q-15-46-6-43Q-5-37-10-34Q-17-31-23-34Q-26-38-24-43ZM24-43Q15-46 6-43Q5-37 10-34Q17-31 23-34Q26-38 24-43Z', '#3b3550'), mark('M-20-40l5-1M11-41l5 0', '#9a93b8', 2.4)];
const BAND = c => [line('M-39-24Q0-62 39-24', INK, 12), line('M-39-24Q0-62 39-24', c.band, 5.5)];
const MASK = [fill('M-36-29Q0-40 36-29Q39-12 21-12Q9-12 0-20Q-9-12-21-12Q-39-12-36-29Z', '#e8c4d8', 4.4), mark('M-21-23q5 4 10 0M11-23q5 4 10 0', '#8a4b6d', 3)];
/** The one on the right. cut: how the hair is worn. side: which way it hangs when it is tied back. */
const right = (cut, look = 'warm', { wear = TOP } = {}) => [fill(FACE, SKIN, 5), CHEEKS, mark('M-22-14q7-5 13-3M9-17q7-2 13 3', INK, 3), ...LOOKS[look], ...CUTS[cut].front, ...wear];
const behind = (cut, side = 1) => CUTS[cut].back(side);
/** A paper hat each, for the day itself. */
const hat = (colour, dots, tilt = 0) => at(`translate(0-46) rotate(${tilt})`, [fill('M-21 2Q0-6 21 2L2-46Z', colour, 4.8), soft([[-8, -7], [7, -8], [0, -21], [-3, -33]].map(p => oval(...p, 3.2)).join(''), dots), fill(oval(2, -47, 7), PAPER, 4)]);
const HEADSET = [line('M-39 2C-49-68 49-68 39 2', INK, 12), line('M-39 2C-49-68 49-68 39 2', '#eeeaf6', 6), fill('M-49-10h11v25h-11q-6-12 0-25zM49-10h-11v25h11q6-12 0-25z', GOLD, 4.5), line('M-44 14Q-40 30-22 28', INK, 7), line('M-44 14Q-40 30-22 28', '#eeeaf6', 2.8)];
const zed = (x, y) => at(`translate(${x} ${y})`, [mark('M0 24h13l-13 14h13M22 0h10l-10 11h10', PAPER, 5)]);

// ---- what is on their shirts
const flower = (x, y, c = '#c9b9e0') => [soft([0, 72, 144, 216, 288].map(a => oval(+(x + 3.2 * Math.cos(a * Math.PI / 180)).toFixed(1), +(y + 3.2 * Math.sin(a * Math.PI / 180)).toFixed(1), 2.1)).join(''), c), soft(oval(x, y, 1.7), GOLD)];
const BADGE = {
  /** A yellow mouse with pointy ears, a big grin, a cream tummy and a curly tail. The ears and the tail are tipped with black. */
  mouse: (() => {
    const on = (d, colour, w = 2.4) => ({ d, fill: colour, stroke: INK, w, inside: true }), TAIL = 'M8 17C21 20 27 11 23 3Q20-5 27-9', EARS = 'M-15-10Q-20.500-21-18-33Q-7.500-28-3.500-16ZM15-10Q20.500-21 18-33Q7.500-28 3.500-16Z', TORSO = 'M-11 5Q-18 21 0 21T11 5Z', HEAD = oval(0, -5, 16.5, 13.5), FEET = `${oval(-8, 20, 5, 3)}${oval(8, 20, 5, 3)}`;
    return [mark(TAIL, CREAM, 15), mark(EARS + TORSO + HEAD + FEET, CREAM, 7), mark(TAIL, INK, 9.6), mark(TAIL, YELLOW, 5), mark('M21.800-3Q23-7 27-9', INK, 7), on(EARS, YELLOW), soft('M-13.500-15Q-16.500-19-15.800-23Q-11-21-8-16.500ZM13.500-15Q16.500-19 15.800-23Q11-21 8-16.500Z', '#f2a08a'), soft('M-18.700-24.500Q-19-28.500-18-33Q-13.500-31-10-28Q-13.500-24.800-18.700-24.500ZM18.700-24.500Q19-28.500 18-33Q13.500-31 10-28Q13.500-24.800 18.700-24.500Z', INK), on(TORSO, YELLOW), soft(oval(0, 14.5, 7, 5), CREAM), on(HEAD, YELLOW), on(FEET, YELLOW, 2),
      soft(`${oval(-6.5, -8, 2.5, 3.2)}${oval(6.5, -8, 2.5, 3.2)}`, INK), soft(`${oval(-5.7, -9.2, 0.9)}${oval(7.3, -9.2, 0.9)}`, WHITE), soft(`${oval(-11, -1, 3, 2)}${oval(11, -1, 3, 2)}`, '#f2a08a'), { d: 'M-4.500-2.500Q0-1 4.500-2.500Q4 4 0 4T-4.500-2.500Z', fill: '#a83a4a', stroke: INK, w: 1.7, inside: true }];
  })(),
  /** A small golden sheep with a dark face, huge eyes and rosy horns. */
  sheep: (() => {
    const HORNS = 'M-12-14C-24-20-31-9-28 0C-26 7-19 8-17 3C-22 3-22-4-13-3ZM12-14C24-20 31-9 28 0C26 7 19 8 17 3C22 3 22-4 13-3Z', HEAD = 'M-17-4C-18-16-9-19-5-17Q0-15 5-17C9-19 18-16 17-4C16 6 8 9 0 9S-16 6-17-4Z', WOOL = 'M-11 4Q-16 9-12 13Q-13 18-9 18V22H-4V18H4V22H9V18Q13 18 12 13Q16 9 11 4Z';
    return [mark(HORNS + HEAD + WOOL, CREAM, 7.5), { d: WOOL, fill: '#f0b93a', stroke: INK, w: 2.4, inside: true }, mark('M-9 21.500h5M4 21.500h5', INK, 3.4, { cap: 'butt' }), mark('M-7 13q2 2 4 0M2 14q2 2 4 0', '#b97f1c', 1.8), { d: HORNS, fill: '#e5808a', stroke: INK, w: 2.4, inside: true }, mark('M-19-15l1 10M-26-9l5 5M-27 1l5-2M19-15l-1 10M26-9l-5 5M27 1l-5-2', '#9c3f4f', 1.6), { d: HEAD, fill: '#6a5560', stroke: INK, w: 2.4, inside: true }, soft('M-10-14q5-3 9-1', '#8d7683'), soft(`${oval(-7, -2, 5, 6)}${oval(7, -2, 5, 6)}`, WHITE), soft(`${oval(-6.2, -1.6, 3.3, 4.4)}${oval(6.2, -1.6, 3.3, 4.4)}`, INK), soft(`${oval(-7.2, -3.6, 1.3)}${oval(5.200, -3.6, 1.3)}`, WHITE)];
  })(),
  /** A red and white ball with a star for a button. */
  ball: [{ d: oval(0, 0, 18), fill: WHITE, stroke: INK, w: 2.8, inside: true }, { d: 'M-18 0a18 18 0 0 1 36 0z', fill: RED, stroke: INK, w: 2.8, inside: true }, mark('M-17.500 0H17.500', INK, 4.6), mark('M-10-9q3-4 7-4.500', '#f7b3ab', 2.6), { d: 'M0-9L2.700-3.400L8.800-2.600L4.300 1.600L5.400 7.700L0 4.800L-5.400 7.700L-4.300 1.600L-8.800-2.600L-2.700-3.400Z', fill: YELLOW, stroke: INK, w: 2.2, inside: true }],
  /** Three triangles, as on old family crests. */
  triangles: [{ d: 'M0-17L9.900 0H-9.900ZM-9.900 0L0 17H-19.800ZM9.900 0L19.800 17H0Z', fill: YELLOW, stroke: '#b98412', w: 1.7, inside: true }],
  /** A white duck in a sailor's scarf. */
  duck: [{ d: 'M-9 8C-20-2-14-20 1-20C15-20 19-4 9 7Q12 17 0 18T-9 8Z', fill: WHITE, stroke: INK, w: 2.6, inside: true }, { d: 'M2-7Q14-12 23-5Q24 2 14 3Q4 4 1-1Z', fill: '#f29a2e', stroke: INK, w: 2.4, inside: true }, soft(`${oval(-4, -9, 2.3, 3)}${oval(5, -11, 2.1, 2.8)}`, INK), mark('M-2-20q-1-6 5-6', INK, 2.6), { d: 'M-11 9Q0 14 11 8L9 14Q0 18-10 15Z', fill: BLUE, stroke: INK, w: 2.2, inside: true }, { d: 'M0 13l-6 7h5l1-3l2 3h5z', fill: RED, stroke: INK, w: 2, inside: true }],
  /** A soft pink bear with a heart on its tummy. */
  bear: [{ d: `${oval(-11, -16, 5)}${oval(11, -16, 5)}`, fill: '#f59ab5', stroke: INK, w: 2.4, inside: true }, { d: 'M-12 4Q-19 20 0 20T12 4Z', fill: '#f59ab5', stroke: INK, w: 2.4, inside: true }, { d: oval(0, -7, 15, 13), fill: '#f59ab5', stroke: INK, w: 2.4, inside: true }, soft(oval(0, -2, 7, 5), '#fde3ea'), soft(`${oval(-6, -9, 1.9, 2.3)}${oval(6, -9, 1.9, 2.3)}${oval(0, -4, 2.4, 1.7)}`, INK), soft(oval(0, 13, 7.5, 6), '#fde3ea'), soft('M0 17.500c-7-5-5-10-1.800-9q1.300.300 1.800 2q.500-1.700 1.800-2c3.200-1 5.200 4-1.800 9z', RED)],
};
const badge = (what, x, y, s = 1) => at(`translate(${x} ${y}) scale(${s})`, BADGE[what]);

// ---- things to hold, drawn around the hand at 0,0
const CAMERA = [fill('M-9-19l4-8h13l4 8z', '#c9ced8', 4), fill('M-24-19h46q4 0 4 4v26q0 4-4 4h-46q-4 0-4-4v-26q0-4 4-4z', COAL, 4.5), mark('M-28-9H26', '#c9ced8', 3.4, { cap: 'butt' }), fill(oval(1, 0, 12), '#dfe4ec', 3.8), soft(oval(1, 0, 7.5), '#27344f'), soft(oval(-1.5, -2.5, 2.4), '#9cc3ec'), soft(oval(18, -14, 2.2), RED), mark('M-36-24l-7-6M-27-31l-3-9M-39-14l-9-1', YELLOW, 4)];
const PAD = [fill('M-19-27Q0-34 19-27Q31-22 29-4Q26 7 17 1L10-6H-10L-17 1Q-26 7-29-4Q-31-22-19-27Z', '#eeeaf6'), mark('M-14-21v9M-18.500-16.500h9', INK, 3.6), soft(oval(12, -20, 2.7), RED), soft(oval(18, -14, 2.7), BLUE), soft(oval(10, -13, 2.2), YELLOW)];
const PIECE = (c = '#7fb7a4') => [fill('M-19-42h11a7.500 7.500 0 1 1 14 0h12v13a7.500 7.500 0 1 1 0 14v13h-37v-13a7.500 7.500 0 1 0 0-14z', c), soft('M-1-14c-10-8-9-15-4-16q3 0 4 3q1-3 4-3c5 1 6 8-4 16z', PAPER, 0.95)];
const WEIGHT = [line('M-22 0H22', INK, 11), line('M-22 0H22', '#c9ced8', 5), fill('M-31-14h9q3 0 3 3v22q0 3-3 3h-9q-3 0-3-3v-22q0-3 3-3zM31-14h-9q-3 0-3 3v22q0 3 3 3h9q3 0 3-3v-22q0-3-3-3z', CORAL, 4), mark('M-29-8v16M29-8v16', '#f7b6c4', 2.6)];
const MUG = [fill('M-15-30h27v24q0 7-7 7h-13q-7 0-7-7z', '#f4b65a', 4.6), line('M12-24q11 0 11 8t-11 8', INK, 11), line('M12-24q11 0 11 8t-11 8', '#f4b65a', 4), mark('M-9-13h15', CREAM, 4), fill('M-17-33q0-6 6-6h19q6 0 6 6q0 4-5 4q-1 7-5 7t-5-6h-11q-5 0-5-5z', '#6b3b2a', 4), fill('M-13-46l10-2 2 9-10 2zM1-47l10 1-1 9-10-1z', PAPER, 3.6), mark('M-7-55q-5-5 0-10t0-9M7-55q-5-5 0-10t0-9', PAPER, 4, { o: 0.9 })];
const BALLOON = (c = '#e58a3c') => [line('M0 2Q7-12-2-26', INK, 7), line('M0 2Q7-12-2-26', PAPER, 2.6), fill('M-2-30C-26-38-32-64-20-78C-8-91 14-88 21-73C28-56 18-35-2-30Z', c, 4.6), fill('M-8-25L-2-32L5-26Z', c, 4), mark('M-17-64q3-10 12-12', PAPER, 4.5, { o: 0.6 })];
const CAKE = [fill('M-25-14L24-29V-3H-25Z', '#f7e0b6', 4.6), mark('M-23-6H22', '#c8556c', 5, { cap: 'butt' }), fill('M-25-14L24-29Q28-39 17-42Q-14-40-25-22Z', '#f3a9b8', 4.6), fill(oval(6, -44, 6.5), '#c9334c', 4), mark('M8-50q2-6 8-7', '#3f7a4c', 3.4), fill('M-31-3H30L25 5H-26Z', PAPER, 4.4)];
const HEART = (x, y) => [soft(`M${x} ${y}c-9-12-24 1-12 12l12 11l12-11c12-11-3-24-12-12z`, RED), mark(`M${x} ${y}c-9-12-24 1-12 12l12 11l12-11c12-11-3-24-12-12z`, INK, 3.6)];
/** On the belt. */
const BLACK = '#26252e', POUCH = at('scale(.86)', [fill('M-7 2l-5-15q-1-4 3-4h11q3 0 4 3l3 16z', COAL, 3.8), mark('M-6-11l3 9M-2-11l2.500 9', '#74788c', 2), fill('M-10 0h20l-3 25q-1 5-6 5t-6-5z', BLACK, 3.6), mark('M-5 7l2 16', '#4b4a58', 2)]);
const CONFETTI = (...spots) => spots.map(([x, y, a], i) => ({ d: 'M-4 0h8', stroke: [YELLOW, CORAL, SKY, '#8fcf9a', LILAC][i % 5], w: 5, at: `translate(${x} ${y}) rotate(${a})`, inside: true }));

// ---- 1. two letters, with arms for tops and boots for feet
const LETTER = 'M-78-60L-43 74L0 2L43 74L78-60';
const letter = ({ coat, trim, neck = trim, print, dots, boots, sole, head, back = [], hold }) => [...at('translate(0-62)', back), line(LETTER, INK, 38), line(LETTER, coat, 29), ...(dots ? [mark('M-73-38L-60 10M73-38L60 10M-24 42L-8 14M24 42L8 14', dots, 6, { dash: '0 17' })] : []), ...[-50, 50].flatMap(x => print(x)),
  mark('M-78-60l1.500 5M78-60l-1.500 5', SKIN, 29), mark('M-88-41l27-7M88-41l-27-7', INK, 10, { cap: 'butt' }), mark('M-88-41l27-7M88-41l-27-7', trim, 6, { cap: 'butt' }),
  ...[-43, 43].flatMap(x => [fill(`M${x - 19} 62h38v18q9 2 9 11v3h-52v-13q5-5 5-19z`, boots), mark(`M${x - 23} 92h49`, sole, 4.5, { cap: 'butt' })]),
  mark('M-13-24Q0-12 13-24', INK, 17), mark('M-13-24Q0-12 13-24', neck, 9), ...at('translate(0-62) scale(.97)', head), ...(hold ?? [])];
const COATS = c => ({
  mouse: { coat: COAL, trim: YELLOW, neck: '#eef2ee', print: x => badge('mouse', x - 1, 37, 0.62), dots: '#cfd6dc', boots: NAVY, sole: '#eef2ee' },
  sheep: { coat: COAL, trim: '#d9717c', neck: '#eef2ee', print: x => badge('sheep', x, 36, 0.66), dots: '#8a7f9c', boots: '#6b4631', sole: CREAM },
  ball: { coat: COAL, trim: RED, neck: '#eef2ee', print: x => badge('ball', x, 37, 0.74), dots: '#cfd6dc', boots: NAVY, sole: '#eef2ee' },
  crest: { coat: COAL, trim: YELLOW, neck: '#eef2ee', print: x => badge('triangles', x, 38, 0.72), dots: '#5d5c6e', boots: '#6b4631', sole: CREAM },
  dress: { coat: c.dress, trim: GOLD, neck: c.neck, print: x => [mark(x < 0 ? 'M-72 2l22-6M-61 40l24-6' : 'M72 2l-22-6M61 40l-24-6', c.fold, 3), ...[[1.32, -22], [1.04, 20], [0.4, 32]].flatMap(([k, y]) => flower(+(x * k).toFixed(1), y, c.bloom))], boots: '#4a3a3a', sole: GOLD },
  gym: { coat: c.gym, trim: c.pale, print: x => flower(x, 36, c.pale), dots: c.gymDots, boots: WHITE, sole: c.gym },
  duck: { coat: c.top, trim: WHITE, print: x => badge('duck', x, 36, 0.66), dots: c.topDots, boots: NAVY, sole: WHITE },
  bear: { coat: c.night, trim: WHITE, print: x => badge('bear', x, 36, 0.66), dots: c.nightDots, boots: '#f59ab5', sole: WHITE },
});
const wave = { day: ['crest', 'bright', at('translate(-85-74) rotate(-10)', CAMERA)], dawn: ['mouse', 'sleepy', at('translate(-84-76) rotate(-8)', MUG)], dusk: ['sheep', 'bright', at('translate(-86-76) rotate(-12)', PAD)], night: ['mouse', 'asleep'], party: ['ball', 'bright', at('translate(-84-72) rotate(-6)', BALLOON())], icon: ['crest', 'bright'] };
const reply = { day: ['gym', 'warm', at('translate(80-74) rotate(12)', WEIGHT)], dawn: ['bear', 'yawn'], dusk: ['duck', 'glad', at('translate(86-76) rotate(12)', PIECE())], night: ['bear', 'asleep'], party: ['dress', 'glad', at('translate(84-76) rotate(6)', CAKE)], icon: ['dress', 'warm'] };
const ON_LEFT = { dusk: { wear: HEADSET }, night: { hair: FLAT, wear: NIGHTCAP, glasses: false }, party: { wear: hat('#e6a23c', CREAM, -5) } };
const ON_RIGHT = c => ({ day: { wear: [...TOP, ...BAND(c)] }, night: { wear: [...TOP, ...MASK, ...zed(46, -78)] }, party: { wear: [...TOP, ...hat('#4f97a8', '#ffe9d2', 6)] }, icon: { wear: SHADES } });
const letters = (pose, cut, c, { x = [139, 327], y = 180, s = 1 } = {}) => {
  const [a, b] = [wave, reply].map(w => w[pose]), turn = pose === 'night' ? 6 : -4;
  return { shapes: [...at(`translate(${x[0]} ${y}) scale(${s}) rotate(${turn})`, letter({ ...COATS(c)[a[0]], head: left(a[1], ON_LEFT[pose]), hold: a[2] })), ...at(`translate(${x[1]} ${y}) scale(${s}) rotate(${-turn})`, letter({ ...COATS(c)[b[0]], back: behind(cut), head: right(cut, b[1], ON_RIGHT(c)[pose]), hold: b[2] }))], shadows: x.map(q => [q, y + 94 * s, 84 * s, 9 * s]) };
};

// ---- 2. the two of them, standing, sitting, or curled up
const trainer = x => [fill(`M${x - 11} 119h20q3 7 13 9q4 2 4 9h-38q-2-9 1-18z`, DARK, 4), mark(`M${x - 11} 135h35`, '#c9ccd6', 3, { cap: 'butt' }), mark(`M${x + 1} 124h7`, '#c9ccd6', 2.4)];
const runner = (x, c) => [fill(`M${x - 11} 116h20q3 8 11 9q4 2 4 9h-36q-2-9 1-18z`, WHITE, 4), mark(`M${x - 11} 132h33`, c.gym, 3.4, { cap: 'butt' }), mark(`M${x} 122l7 2`, c.gym, 2.6)];
const slipper = (x, c) => [fill(`M${x - 11} 122q0-9 10-9t13 9q10 2 10 11q0 4-5 4h-23q-5 0-5-5z`, c, 4), mark(`M${x - 8} 121q8-4 17 0`, WHITE, 4)];
const NECK = mark('M-15-2Q0 8 15-2', '#24232d', 5);
const sit = (c, foot) => [fill('M-52 82Q-54 60-24 56H24Q54 60 52 82Q50 97 22 95Q0 88-22 95Q-50 97-52 82Z', c), mark('M-24 92Q4 82 30 74M24 92Q8 86-2 84', INK, 3, { o: 0.45 }), fill('M-40 84q14-3 18 5q0 8-14 8q-13-1-12-8zM40 84q-14-3-18 5q0 8 14 8q13-1 12-8z', foot, 4)];
const tee = (c, bottom = 66) => fill(`M-31 6Q0-8 31 6L36 ${bottom}H-36Z`, c);
const people = {
  day: (cut, c) => {
    const a = [...[-18, 18].flatMap(x => [...limb(`M${x} 88V118`, SKIN, 14), mark(`M${x} 111V119`, NAVY, 14, { cap: 'butt' })]), ...trainer(-24), ...trainer(16), fill('M-34 58H34L38 98H5L0 84L-5 98H-38Z', KHAKI), mark('M-30 78h12v11h-13', '#9c8357', 2.8), tee(COAL, 60), NECK, ...badge('triangles', 0, 35), fill('M-37 58H37V67H-37Z', BLACK, 3.6), soft('M-5 60h10v5h-10z', '#8f94a3'), ...at('translate(37 64) rotate(6)', POUCH), ...limb('M-52 35Q-64 30-64 14', SKIN, 11), ...limb('M-29 15Q-46 22-51 33', COAL, 17), ...limb('M52 33Q66 26 64 6', SKIN, 11), ...limb('M29 15Q46 20 51 31', COAL, 17)];
    const thumb = [fill('M54 2q-1-8 5-9q3-10 8-7q3 3 1 8q8 0 8 6q0 11-10 12q-12 0-12-10z', SKIN, 4), mark('M68-2h6M68 3h6', INK, 2, { o: 0.5 })], strap = [line('M-86-6Q-96 26-72 34Q-56 40-44 24', INK, 7), line('M-86-6Q-96 26-72 34Q-56 40-44 24', RED, 3)];
    const b = [...[-13, 13].flatMap(x => limb(`M${x} 62L${x * 1.2} 112`, NAVY, 18)), mark('M-15 84l-1 22M15 84l1 22', '#5a6da3', 3), ...runner(-18, c), ...runner(14, c), fill('M-24 7Q0-7 24 7L25 40L30 70Q0 78-30 70L-25 40Z', c.gym), mark('M-24 41Q0 47 24 41', c.seam, 3), soft('M-9-3Q0 14 9-3Z', SKIN), mark('M-11-3Q0 17 11-3', c.trim, 3.6), ...flower(0, 27, c.pale), ...limb('M-46 36Q-48 52-32 56', SKIN, 10), ...limb('M-23 15Q-40 22-45 33', c.gym, 15), ...limb('M47 32Q68 28 66 0', SKIN, 10), ...limb('M23 15Q40 20 46 30', c.gym, 15), fist(-31, 57)];
    return { shapes: [...at('translate(156 118)', a), ...at('translate(156 78) rotate(-3)', left()), ...at('translate(156 118)', [...strap, ...at('translate(-68-2) rotate(-8)', CAMERA), fist(-62, 15), ...thumb]), ...at('translate(326 88) rotate(4) scale(.96)', behind(cut, -1)), ...at('translate(326 126) scale(.96)', b), ...at('translate(326 88) rotate(4) scale(.96)', right(cut, 'warm', ON_RIGHT(c).day)), ...at('translate(326 126) scale(.96)', [...at('translate(69-9) rotate(-10)', WEIGHT), fist(66, -7)])], shadows: [[156, 258, 62, 8], [326, 257, 54, 8]] };
  },
  dawn: (cut, c) => {
    const a = [...[-17, 17].flatMap(x => limb(`M${x} 70V112`, JEANS, 20)), mark('M-22 78v30M-13 78v30M12 78v30M21 78v30', '#93a4c2', 2.6), ...slipper(-20, '#b98a5a'), ...slipper(15, '#b98a5a'), tee(COAL, 70), NECK, ...badge('mouse', 0, 43, 0.76), ...limb('M-52 36Q-64 32-62 16', SKIN, 11), ...limb('M-29 15Q-46 22-51 34', COAL, 17), ...limb('M44 40Q46 56 26 60', SKIN, 11), ...limb('M30 15Q46 24 45 40', COAL, 17), fist(24, 60)];
    const b = [...[-14, 14].flatMap(x => limb(`M${x} 66V112`, c.legs, 19)), ...[[-14, 82], [-13, 100], [14, 90]].map(([x, y]) => soft(`M${x} ${y + 5}c-6-4-5-8-2-8q1.500 0 2 1.500q.500-1.500 2-1.500c3 0 4 4-2 8z`, '#f59ab5')), ...slipper(-18, '#f59ab5'), ...slipper(13, '#f59ab5'), fill('M-28 7Q0-7 28 7L34 70Q0 78-34 70Z', c.night), mark('M-13-3Q0 7 13-3', WHITE, 5), ...badge('bear', 0, 40, 1.05)];
    const up = [...limb('M-28 14Q-54 4-50-22', c.night, 15), ...limb('M28 14Q54 4 50-22', c.night, 15), fist(-49, -33), fist(49, -33)];
    return { shapes: [...at('translate(152 118)', a), ...at('translate(152 78) rotate(5)', left('sleepy', { wear: [fill('M4-52q-4-13 8-15q-3 8 6 14z', HAIR, 4)] })), ...at('translate(152 118)', [...at('translate(-62 12) rotate(-6)', MUG), fist(-60, 12)]), ...at('translate(324 88) scale(.96)', behind(cut, -1)), ...at('translate(324 126) scale(.96)', b), ...at('translate(324 126) scale(.96)', up), ...at('translate(324 88) scale(.96)', right(cut, 'yawn'))], shadows: [[152, 257, 58, 8], [324, 258, 54, 8]] };
  },
  dusk: (cut, c) => {
    const a = [...sit(JEANS, '#eeeaf6'), fill('M-32 6Q0-8 32 6L36 66Q0 74-36 66Z', COAL), NECK, ...badge('sheep', 0, 24, 0.72), ...limb('M-42 40Q-42 60-24 62', SKIN, 11), ...limb('M-30 15Q-46 24-43 40', COAL, 17), ...limb('M42 40Q42 60 24 62', SKIN, 11), ...limb('M30 15Q46 24 43 40', COAL, 17), ...at('translate(0 78) scale(1.1)', PAD), fist(-27, 64), fist(27, 64)];
    const b = [...sit(CREAM, SKIN), fill('M-29 7Q0-7 29 7L33 66Q0 74-33 66Z', c.top), ...badge('duck', -1, 38, 1.05), fill('M-19-4Q0 5 19-4L16 9L0 20L-16 9Z', WHITE, 3.4), mark('M-13 7L0 15L13 7', BLUE, 2.4), ...limb('M-40 42Q-38 58-20 62', SKIN, 10), ...limb('M-27 15Q-43 26-40 42', c.top, 16), ...limb('M44 26Q54 20 55 8', SKIN, 10), ...limb('M27 15Q42 20 44 27', c.top, 16), fist(-17, 63)];
    const board = [fill('M172 238H300L318 272H154Z', '#8fc0d6'), soft('M154 272L163 255H309L318 272Z', '#9ccf9a'), soft('M210 257q26-20 52 0z', YELLOW, 0.9), mark('M214 238l-7 34M258 238l7 34M163 255H309', INK, 2.6, { o: 0.55 }), fill('M262 240h36l8 15h-41z', '#f1e4cc', 3), ...at('translate(134 280) rotate(-20) scale(.5)', PIECE('#e58a3c')), ...at('translate(338 282) rotate(24) scale(.5)', PIECE('#c98bd0'))];
    return { shapes: [...at('translate(142 146)', a), ...at('translate(142 106) rotate(4)', left('bright', ON_LEFT.dusk)), ...at('translate(328 114) rotate(-5) scale(.95)', behind(cut, -1)), ...at('translate(328 152) scale(.95)', b), ...at('translate(328 114) rotate(-5) scale(.95)', right(cut, 'glad')), ...at('translate(328 152) scale(.95)', [...at('translate(62 0) rotate(14) scale(.92)', PIECE()), fist(55, 2)]), ...board], shadows: [[142, 243, 66, 8], [328, 246, 62, 8]] };
  },
  night: (cut, c) => {
    const quilt = [fill('M96 262Q86 196 142 186Q236 170 330 188Q388 198 376 262Q236 278 96 262Z', '#6f7fb8'), mark('M108 214Q236 196 366 216M101 240Q236 224 374 242', '#8f9dd0', 4), mark('M164 186L154 268M236 178V272M306 184L318 268', '#8f9dd0', 4), ...[[134, 228], [196, 220], [274, 220], [342, 230], [178, 254], [296, 254]].map(([x, y]) => soft(`M${x}-6l2 4.500l5 .500l-3.700 3.300l1.100 4.900l-4.400-2.600l-4.400 2.600l1.100-4.900l-3.700-3.300l5-.500z`.replace(`M${x}-6`, `M${x} ${y - 6}`), YELLOW, 0.85)), fill('M92 194Q236 164 380 196Q386 208 378 214Q236 186 96 212Q88 204 92 194Z', CREAM, 4.2), fist(186, 196), fist(288, 197)];
    return { shapes: [...at('translate(290 142) rotate(-12) scale(.98)', behind(cut)), fill('M112 236Q112 176 176 174H300Q362 178 362 236Z', c.night), ...at('translate(182 134) rotate(11) scale(1.04)', left('asleep', { ...ON_LEFT.night })), ...at('translate(290 142) rotate(-12) scale(.98)', right(cut, 'asleep', { wear: [...TOP, ...MASK] })), ...quilt, ...zed(350, 44)], shadows: [[236, 266, 150, 9]] };
  },
  party: (cut, c) => {
    const X = 194, Y = 118, x = 268, y = 134, s = 0.93, sandal = q => [fill(`M${q - 9} 117h17l5 13q0 5-6 5h-17q-5 0-5-5z`, SKIN, 4), mark(`M${q - 11} 134h22`, DARK, 4), mark(`M${q - 7} 122l7 6l8-6`, GOLD, 3.4)];
    const a = [...[-18, 18].flatMap(q => [...limb(`M${q} 88V118`, SKIN, 14), mark(`M${q} 111V119`, NAVY, 14, { cap: 'butt' })]), ...trainer(-24), ...trainer(16), fill('M-34 58H34L38 98H5L0 84L-5 98H-38Z', NAVY), ...limb('M-29 14Q-46 40-38 56', COAL, 16), tee(COAL), NECK, ...badge('ball', -3, 31, 0.92)], over = [...limb('M-41 44Q-38 64 44 66', SKIN, 11), ...limb('M-31 15Q-43 26-41 42', COAL, 17)];
    const b = [...sandal(-16), ...sandal(14), fill('M-23 6Q0-6 23 6L25 42Q42 82 48 116Q24 124 0 122T-48 116Q-42 82-25 42Z', c.dress), mark('M-25 42Q0 48 25 42M-36 70Q0 78 36 70M-43 95Q0 104 43 95', c.fold, 3.2), mark('M-14 76l-3 18M12 77l3 20M-22 101l-3 14M4 104v14M26 100l4 13', c.fold, 2.4), ...[[-10, 60], [14, 62], [-26, 86], [2, 90], [28, 88], [-34, 108], [-8, 112], [20, 111]].flatMap(p => flower(...p, c.bloom)), soft('M-9-3L0 16L9-3Z', SKIN), mark('M-11-3L0 17L11-3', c.fold, 3.6), mark('M-7 2q7 7 14 0', GOLD, 1.8)], sleeve = [...limb('M6 53L-14 57', SKIN, 9), ...limb('M24 17Q44 40 32 48Q22 54 10 53', c.dress, 14), mark('M10 45l-1 15', c.fold, 3), mark('M0 48l1.500 11', GOLD, 3.6)];
    const group = [...at(`translate(${X} ${Y})`, a), ...at(`translate(${X} ${Y})`, limb('M29 14Q60 16 86 34', COAL, 16)), ...at(`translate(${x} ${y - 36}) rotate(-7) scale(${s})`, behind(cut)), ...at(`translate(${x} ${y}) scale(${s})`, b), ...at(`translate(${X - 2} ${Y - 40}) rotate(6)`, left('bright', { wear: hat('#e6a23c', CREAM, -10) })), ...at(`translate(${x} ${y - 37}) rotate(-7) scale(${s})`, right(cut, 'glad', { wear: [...TOP, ...hat('#4f97a8', '#ffe9d2', 14)] })), ...at(`translate(${X} ${Y})`, over), ...at(`translate(${x} ${y}) scale(${s})`, sleeve),
      fill(`M${x + 17} ${y + 7}q3-5 8-3q5-2 8 2q6 0 6 6q0 6-6 6l-13 1q-7-2-3-12z`, SKIN, 4), mark(`M${x + 24} ${y + 9}l1 7M${x + 31} ${y + 9}v7`, INK, 2, { o: 0.55 }), fist(245, y + 51, 10.5, 9), mark(`M239 ${y + 48}l10-1M239 ${y + 53}l10-1`, INK, 2, { o: 0.55 })];
    const string = (from, to) => [line(`M${from}Q${to}`, INK, 6.5), line(`M${from}Q${to}`, PAPER, 2.4)];
    return { shapes: [...string('96 262', '84 220 98 176'), ...string('112 262', '136 220 128 192'), ...at('translate(100 202) rotate(-6) scale(1.04)', BALLOON(CORAL).slice(2)), ...at('translate(132 216) rotate(10) scale(.84)', BALLOON('#5fae9c').slice(2)), ...at('translate(38 44) scale(.86)', group), ...at('translate(360 256) scale(1.15)', CAKE), ...CONFETTI([66, 80, 30], [150, 40, -20], [330, 60, 50], [372, 110, -35], [312, 24, 10], [398, 168, 70], [180, 16, 60], [60, 150, -50])], shadows: [[236, 266, 90, 8], [104, 264, 22, 5], [360, 264, 34, 6]] };
  },
};

// ---- 3. little round ones
const round = (c, on, feet, head, back = []) => {
  const grow = shapes => at('translate(0-8) scale(1.36)', shapes), bare = head.filter(s => s.d !== FACE && !(s.fill === SKIN && s.d.startsWith('M-41.5')));
  return [...grow(back), fill('M-34 72h24v8q0 6-6 6h-14q-6 0-6-6zM34 72h-24v8q0 6 6 6h14q6 0 6-6z', feet, 4), fill('M-50 58V-14C-50-66 50-66 50-14V58Q50 76 32 76H-32Q-50 76-50 58Z', SKIN, 5.5), fill('M-50 28Q0 38 50 28V58Q50 76 32 76H-32Q-50 76-50 58Z', c), ...on, ...grow(bare)];
};
const shorts = (c, belt) => [fill('M-50 60Q0 66 50 60Q50 76 32 76H-32Q-50 76-50 60Z', c, 4), ...(belt ? [mark('M-49 61Q0 67 49 61', BLACK, 6, { cap: 'butt' }), soft('M-5 61.500h10v5h-10z', '#8f94a3')] : [])];
const DRESS = c => [mark('M-46 56Q0 66 46 56', c.fold, 3.4), ...[[-28, 46], [0, 50], [28, 46], [-16, 67], [16, 67]].flatMap(p => flower(...p, c.bloom)), mark('M-12 32q12 9 24 0', GOLD, 2.4)];
const rounds = {
  day: (cut, c) => ({ shapes: [...at('translate(156 172) rotate(-2)', [...round(COAL, [...shorts(KHAKI, true), ...badge('triangles', 0, 46, 0.6)], DARK, left()), ...limb('M-46 46Q-62 50-66 38', SKIN, 10), ...at('translate(-68 20) rotate(-8) scale(.95)', CAMERA), fist(-64, 38), ...limb('M46 42Q62 38 64 20', SKIN, 10), fist(64, 18)]), ...at('translate(312 182) rotate(3) scale(.92)', [...round(c.gym, [...shorts(NAVY), ...flower(0, 48, c.pale)], WHITE, right(cut, 'warm', ON_RIGHT(c).day), behind(cut, -1)), ...limb('M-46 46Q-60 52-54 62', SKIN, 10), ...limb('M46 46Q76 50 78 30', SKIN, 10), ...at('translate(84 23) rotate(-8)', WEIGHT), fist(80, 26)])], shadows: [[156, 260, 58, 8], [312, 263, 54, 8]] }),
  dawn: (cut, c) => ({ shapes: [...at('translate(160 172) rotate(4)', [...round(COAL, [...shorts(JEANS), ...badge('mouse', -1, 50, 0.6)], '#b98a5a', left('sleepy', { wear: [fill('M4-52q-4-13 8-15q-3 8 6 14z', HAIR, 4)] })), ...limb('M46 46Q58 52 52 62', SKIN, 10), ...limb('M-46 46Q-68 50-68 36', SKIN, 10), ...at('translate(-68 34) rotate(-6)', MUG), fist(-67, 34)]), ...at('translate(314 182) rotate(-3) scale(.92)', [...round(c.night, [...shorts(c.legs), ...badge('bear', 0, 47, 0.72)], '#f59ab5', right(cut, 'yawn'), behind(cut)), ...limb('M-46 42Q-66 36-66 14', SKIN, 10), ...limb('M46 42Q66 36 66 14', SKIN, 10), fist(-66, 10), fist(66, 10)])], shadows: [[160, 260, 58, 8], [314, 263, 54, 8]] }),
  dusk: (cut, c) => ({ shapes: [...at('translate(140 172) rotate(2)', [...round(COAL, [...shorts(JEANS), ...badge('sheep', 0, 42, 0.6)], '#eeeaf6', left('bright', ON_LEFT.dusk)), ...limb('M-47 50Q-54 72-30 74', SKIN, 10), ...limb('M47 50Q54 72 30 74', SKIN, 10), ...at('translate(0 92)', PAD), fist(-26, 78), fist(26, 78)]), ...at('translate(322 182) rotate(-3) scale(.92)', [...round(c.top, [...shorts(CREAM), ...badge('duck', -2, 47, 0.68)], SKIN, right(cut, 'glad'), behind(cut, -1)), ...limb('M-46 46Q-60 52-54 62', SKIN, 10), ...limb('M46 46Q62 46 62 34', SKIN, 10), ...at('translate(66 36) rotate(12)', PIECE()), fist(62, 34)]), ...at('translate(226 276) rotate(-24) scale(.5)', PIECE('#e58a3c')), ...at('translate(252 268) rotate(16) scale(.5)', PIECE('#c98bd0')), ...at('translate(404 276) rotate(-10) scale(.5)', PIECE('#8fc0d6'))], shadows: [[140, 260, 58, 8], [322, 263, 54, 8]] }),
  night: (cut, c) => ({ shapes: [...at('translate(172 176) rotate(7)', [...round(COAL, [...shorts(JEANS), ...badge('mouse', -1, 50, 0.6)], '#b98a5a', left('asleep', ON_LEFT.night)), ...limb('M-46 46Q-58 52-52 62', SKIN, 10)]), ...at('translate(290 184) rotate(-7) scale(.92)', [...round(c.night, [...shorts(c.legs), ...badge('bear', 0, 47, 0.72)], '#f59ab5', right(cut, 'asleep', { wear: [...TOP, ...MASK] }), behind(cut)), ...limb('M46 46Q58 52 52 62', SKIN, 10)]), ...zed(356, 70)], shadows: [[172, 264, 58, 8], [290, 265, 54, 8]] }),
  party: (cut, c) => ({ shapes: [...at('translate(160 182) rotate(4) scale(.92)', [...round(COAL, [...shorts(NAVY), ...badge('ball', 0, 46, 0.62)], DARK, left('bright', { wear: hat('#e6a23c', CREAM, -8) })), ...limb('M-46 46Q-66 46-66 30', SKIN, 10), ...at('translate(-67 28) rotate(-8) scale(1.05)', BALLOON(CORAL)), fist(-66, 30)]), ...at('translate(290 194) rotate(-5) scale(.85)', [...round(c.dress, DRESS(c), '#4a3a3a', right(cut, 'glad', { wear: [...TOP, ...hat('#4f97a8', '#ffe9d2', 8)] }), behind(cut)), ...limb('M46 46Q66 52 72 42', SKIN, 10), ...at('translate(84 34) scale(1.1)', CAKE), fist(76, 40)]), ...limb('M206 220Q222 234 238 224', SKIN, 10), ...HEART(232, 92), ...CONFETTI([70, 60, 30], [128, 40, -20], [340, 70, 50], [386, 120, -35], [44, 190, 70], [236, 40, 10], [404, 190, 60])], shadows: [[160, 262, 56, 8], [290, 266, 52, 8]] }),
};

// ---- 4. chunky miniature toy figurines ("Toy minis"): softly beveled square-chibi heads, glossy eyes, stubby toy limbs
const TOY_HEAD = 'M-40-12C-40-40 40-40 40-12V6C40 28 24 36 0 36S-40 28-40 6Z';
const TOY_FACE = (look, glasses = false) => [
  fill(TOY_HEAD, SKIN, 5),
  soft('M-30-26Q0-34 30-26Q22-18 0-20T-30-26Z', '#ffe7cf', 0.55),
  soft(`${oval(-27, 13, 8, 5)}${oval(27, 13, 8, 5)}`, '#f29082', 0.65),
  soft(`${oval(-25, 11, 2.6, 1.8)}${oval(29, 11, 2.6, 1.8)}`, WHITE, 0.5),
  mark('M-22-15q7-4 13-1M9-16q6-3 13 1', INK, 3.6),
  ...(look === 'asleep' ? [mark('M-21 1q6 6 12 0M9 1q6 6 12 0', INK, 4), mark('M-5 19q5 4 10 0', INK, 3.8)]
    : look === 'glad' ? [mark('M-21 3q6-9 12 0M9 3q6-9 12 0', INK, 4.2), ...SMILE]
    : look === 'yawn' ? [mark('M-21-1q6 4 12 0M9-1q6 4 12 0', INK, 4), { d: oval(0, 19, 6.5, 8), fill: '#8c2f45', stroke: INK, w: 3.4, inside: true }]
    : look === 'sleepy' ? [mark('M-21-1h13M8-1h13', INK, 4), soft('M-19 0q5 7 9 0zM10 0q4 7 9 0z', INK), mark('M-7 19q7 4 14 0', INK, 3.8)]
    : [soft(`${oval(-14, 1, 6.2, 7.2)}${oval(14, 1, 6.2, 7.2)}`, INK), soft(`${oval(-12.2, -1.8, 2.4)}${oval(15.8, -1.8, 2.4)}`, PAPER), soft(`${oval(-15.6, 3.6, 1.3)}${oval(12.4, 3.6, 1.3)}`, PAPER, 0.8), ...(look === 'warm' ? [...LASHES, ...SMILE] : LAUGH)]),
  ...(glasses ? [mark('M-29-6v8q0 9 12 9t12-9l2-5M29-6v8q0 9-12 9t-12-9l-2-5', BLUE, 2.8), mark('M-30-7q13-5 27 0q3-2 6 0q13-5 27 0', BLUE, 5.2), mark('M-30-7l-8 2M30-7l8 2', '#7db4ff', 5)] : []),
];
const TOY_SPIKES = [fill('M-42-5C-46-22-44-34-39-44L-37-55L-26-50L-19-62L-8-54L2-63L12-54L24-58L29-48L40-47L41-35C45-23 46-12 42-5C38-15 34-21 29-26C19-30 9-27 0-29C-10-31-20-28-29-26C-34-21-38-15-42-5Z', HAIR, 4.6), mark('M-24-44q9-6 18-4M8-46q9 0 16 6', SHINE, 3.6)];
const toyBody = (shirt, bottom, feet, belt, on) => [
  fill('M-36 52Q-36 30-16 28H16Q36 30 36 52V78Q36 90 22 90H-22Q-36 90-36 78Z', shirt, 5),
  soft('M-28 36H28Q24 44 0 42T-28 36Z', PAPER, 0.16),
  fill('M-36 68Q0 74 36 68V78Q36 90 22 90H-22Q-36 90-36 78Z', bottom, 4.2),
  ...(belt ? [mark('M-35 69Q0 75 35 69', BLACK, 6.2, { cap: 'butt' }), soft('M-6 69.5h12v5h-12z', '#9ea4b4')] : []),
  fill('M-31 86h23v11q0 8-8 8h-10q-8 0-8-8v-5q0-6 3-6zM31 86h-23v11q0 8 8 8h10q8 0 8-8v-5q0-6-3-6z', feet, 4.5),
  mark('M-27 101h18M9 101h18', '#eef2ee', 3, { cap: 'butt', o: 0.7 }),
  ...on,
];
const toyArm = (d, colour) => [line(d, INK, 21), line(d, colour, 12)];
const toyMan = (look, shirt, pants, feet, on, { wear = [], glasses = true, belt = false, hair = TOY_SPIKES } = {}) => [
  ...toyBody(shirt, pants, feet, belt, on),
  ...at('translate(0-8) scale(1.04)', [fill(`${oval(-40, 1, 7, 8)}${oval(40, 1, 7, 8)}`, SKIN, 4.6), ...TOY_FACE(look, glasses), ...hair, ...wear]),
];
const toyWoman = (cut, look, shirt, pants, feet, on, { wear = TOP } = {}) => [
  ...at('translate(0-8) scale(1.04)', behind(cut, -1)),
  ...toyBody(shirt, pants, feet, false, on),
  ...at('translate(0-8) scale(1.04)', [...TOY_FACE(look, false), ...CUTS[cut].front, ...wear]),
];
const toys = {
  day: (cut, c) => ({
    shapes: [
      ...at('translate(154 156) rotate(-2)', [...toyArm('M-34 48Q-58 46-64 30', COAL), ...toyArm('M34 46Q58 38 62 16', COAL), ...toyMan('bright', COAL, KHAKI, DARK, [...badge('triangles', 0, 52, 0.68), ...at('translate(36 74) rotate(6)', POUCH)], { belt: true }), ...at('translate(-68 18) rotate(-8)', CAMERA), fist(-60, 32), fist(62, 14)]),
      ...at('translate(316 164) rotate(3) scale(.94)', [...toyArm('M-34 48Q-56 54-52 66', c.gym), ...toyArm('M34 46Q68 48 74 28', c.gym), ...toyWoman(cut, 'warm', c.gym, NAVY, WHITE, flower(0, 54, c.pale), ON_RIGHT(c).day), ...at('translate(80 22) rotate(-8)', WEIGHT), fist(74, 26)]),
    ],
    shadows: [[154, 262, 58, 9], [316, 264, 54, 9]],
  }),
  dawn: (cut, c) => ({
    shapes: [
      ...at('translate(158 156) rotate(3)', [...toyArm('M-34 48Q-62 46-64 32', COAL), ...toyArm('M34 48Q56 54 48 66', COAL), ...toyMan('sleepy', COAL, JEANS, '#b98a5a', badge('mouse', 0, 54, 0.66), { wear: [fill('M4-55q-4-14 9-16q-3 8 6 15z', HAIR, 4)] }), ...at('translate(-64 32) rotate(-6)', MUG), fist(-62, 32)]),
      ...at('translate(316 164) rotate(-3) scale(.94)', [...toyArm('M-34 44Q-58 34-58 10', c.night), ...toyArm('M34 44Q58 34 58 10', c.night), ...toyWoman(cut, 'yawn', c.night, c.legs, '#f59ab5', badge('bear', 0, 52, 0.78)), fist(-58, 8), fist(58, 8)]),
    ],
    shadows: [[158, 262, 58, 9], [316, 264, 54, 9]],
  }),
  dusk: (cut, c) => ({
    shapes: [
      ...at('translate(142 156) rotate(2)', [...toyArm('M-34 50Q-48 74-24 78', COAL), ...toyArm('M34 50Q48 74 24 78', COAL), ...toyMan('bright', COAL, JEANS, '#eeeaf6', badge('sheep', 0, 50, 0.66), ON_LEFT.dusk), ...at('translate(0 86) scale(1.05)', PAD), fist(-24, 78), fist(24, 78)]),
      ...at('translate(320 164) rotate(-3) scale(.94)', [...toyArm('M-34 50Q-54 56-48 66', c.top), ...toyArm('M34 48Q58 46 60 32', c.top), ...toyWoman(cut, 'glad', c.top, CREAM, SKIN, badge('duck', -1, 52, 0.72)), ...at('translate(64 34) rotate(12)', PIECE()), fist(60, 32)]),
      ...at('translate(230 268) rotate(-20) scale(.52)', PIECE('#e58a3c')), ...at('translate(258 260) rotate(14) scale(.52)', PIECE('#c98bd0')),
    ],
    shadows: [[142, 262, 58, 9], [320, 264, 54, 9]],
  }),
  night: (cut, c) => ({
    shapes: [
      ...at('translate(172 160) rotate(7)', [...toyArm('M-34 50Q-50 56-44 66', COAL), ...toyMan('asleep', COAL, JEANS, '#b98a5a', badge('mouse', 0, 54, 0.66), ON_LEFT.night)]),
      ...at('translate(292 166) rotate(-7) scale(.94)', [...toyArm('M34 50Q50 56 44 66', c.night), ...toyWoman(cut, 'asleep', c.night, c.legs, '#f59ab5', badge('bear', 0, 52, 0.78), { wear: [...TOP, ...MASK] })]),
      ...zed(358, 56),
    ],
    shadows: [[172, 265, 58, 9], [292, 265, 54, 9]],
  }),
  party: (cut, c) => ({
    shapes: [
      ...toyArm('M184 210Q206 236 228 230', COAL), ...toyArm('M272 212Q250 236 228 230', c.dress), fist(228, 231),
      ...at('translate(162 166) rotate(4) scale(.93)', [...toyArm('M-34 48Q-62 46-64 26', COAL), ...toyMan('bright', COAL, NAVY, DARK, badge('ball', 0, 52, 0.66), { wear: hat('#e6a23c', CREAM, -8) }), ...at('translate(-65 24) rotate(-8) scale(1.05)', BALLOON(CORAL)), fist(-64, 26)]),
      ...at('translate(294 174) rotate(-5) scale(.88)', [...toyArm('M34 48Q64 52 70 40', c.dress), ...toyWoman(cut, 'glad', c.dress, c.dress, '#4a3a3a', [mark('M-33 60Q0 67 33 60', c.fold, 3.4), ...DRESS(c).slice(1)], { wear: [...TOP, ...hat('#4f97a8', '#ffe9d2', 8)] }), ...at('translate(80 34) scale(1.1)', CAKE), fist(72, 38)]),
      ...HEART(232, 74), ...CONFETTI([64, 58, 30], [126, 36, -20], [344, 68, 50], [388, 120, -35], [46, 186, 70], [234, 34, 10], [404, 188, 60]),
    ],
    shadows: [[162, 264, 56, 9], [294, 266, 52, 9]],
  }),
};

// Round shapes fill less of the frame, so these are drawn a little larger about the ground they stand on.
const LARGER = 1.14, nearer = ({ shapes, shadows }) => ({ shapes: at(`translate(234 276) scale(${LARGER}) translate(-234-276)`, shapes), shadows: shadows.map(([x, y, a, b]) => [234 + (x - 234) * LARGER, 276 + (y - 276) * LARGER, a * LARGER, b * LARGER].map(n => +n.toFixed(1))) });
const DRAW = { standing: (pose, cut, c) => people[pose](cut, c), round: (pose, cut, c) => nearer(rounds[pose](cut, c)), letters, toys: (pose, cut, c) => nearer(toys[pose](cut, c)) };
export const STYLES = Object.keys(DRAW), WORN = Object.keys(CUTS), CLOTHES = Object.keys(WEARS), POSES = ['dawn', 'day', 'dusk', 'night', 'party'];
/** The two letters alone, for the app's icon. */
export const icon = where => drawn(letters('icon', 'tied', WEARS.mixed, where).shapes);
export const pairFile = (style, cut, wears, pose) => { const { shapes, shadows } = DRAW[style](pose, cut, WEARS[wears]); return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 472 288">${shade(shadows)}${drawn(shapes)}</svg>\n`; };

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const out = new URL('../themes/storybook/pair/', import.meta.url); mkdirSync(out, { recursive: true }); let n = 0;
  for (const f of readdirSync(out)) if (f.endsWith('.svg')) rmSync(new URL(f, out));
  for (const s of STYLES) for (const h of WORN) for (const c of CLOTHES) for (const p of POSES) { writeFileSync(new URL(`${s}-${h}-${c}-${p}.svg`, out), pairFile(s, h, c, p)); n++; }
  console.log(`${n} pairs`);
}
