// A plan typed or said in one line, such as "Dinner with Mia Saturday 7pm". Works out the day, the time, who it is for and what kind it is. What is left is its name.
// Nothing here is sent anywhere: it runs on the phone, and the plan is shown before it is added.
import settings from '../settings.json' with { type: 'json' };
import type { EntryType } from './types.ts';
import { addDays, clock, isDate, minutes, mondayOf, weekday } from './dates.ts';
import { guessType } from './week.ts';

export type Part = 'morning' | 'afternoon' | 'evening';
export interface Heard {
  title: string; type?: EntryType; quick?: string; date: string; until?: string; start?: string; end?: string; allDay: boolean; both: boolean; repeats: boolean;
  /** "Saturday night" says roughly when, which helps to suggest a time. */
  part?: Part;
  /** Too far off to keep, or already over. */
  cant?: 'far' | 'past';
  /** It named another day as well, which one plan can't be on. */
  more?: boolean;
}
/** day: the one it is for when the words don't say. partner: what the other person is called. kinds: this person's own kinds of work. */
export interface Ears { today: string; day?: string; partner?: string; kinds?: EntryType[] }

const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'], MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const COUNT = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const WD = '(mon(?:day)?|tue(?:s(?:day)?)?|wed(?:s|nesday)?|thu(?:rs?(?:day)?)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)';
const MON = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\b\\.?';
const NTH = '(\\d{1,2})(?:st|nd|rd|th)?', YEAR = '(?:,?\\s+(20\\d\\d))?', JOIN = '\\s*(?:-|–|—|\\bto\\b|\\buntil\\b|\\btill?\\b|\\bthrough\\b)\\s*';
const HOUR = `(\\d{1,2}|${COUNT.slice(1).join('|')})(?:[:.](\\d\\d))?\\s*(a\\.?m\\b\\.?|p\\.?m\\b\\.?)?`, DAYPART = '(morning|afternoon|arvo|evening|night)';
const re = (s: string) => new RegExp(s, 'i');
const count = (s: string) => (/^\d/.test(s) ? +s : /^an?$/i.test(s) ? 1 : COUNT.indexOf(s.toLowerCase()));
const partOf = (s?: string): Part | undefined => (!s ? undefined : /morning/i.test(s) ? 'morning' : /afternoon|arvo/i.test(s) ? 'afternoon' : 'evening');

/** Chinese days and times, put the way the rest of this reads them. The name of the plan stays as it was typed. */
function fromChinese(t: string): string {
  if (!/[\u4e00-\u9fff]/.test(t)) return t;
  const digits = '零一二三四五六七八九十', num = (x: string) => (/^\d/.test(x) ? +x : x === '两' ? 2 : x === '十' ? 10 : x.startsWith('十') ? 10 + digits.indexOf(x[1]!) : digits.indexOf(x));
  const wd = (x: string) => WEEKDAYS[x === '日' || x === '天' ? 6 : digits.indexOf(x) - 1]!, H = '(\\d{1,2}|十[一二]|[一二两三四五六七八九十])';
  return t
    .replace(/(?:(20\d\d)年)?(\d{1,2})月(\d{1,2})[日号]?\s*(?:到|至|-|–|~)\s*(\d{1,2})[日号]/g, (_, y, m, a, b) => ` ${a} to ${b} ${MONTHS[+m - 1] ?? ''}${y ? ` ${y}` : ''} `)
    .replace(/(下+)(?:个)?周末/g, ' next weekend ').replace(/(?:这|本)?(?:个)?周末/g, ' this weekend ')
    .replace(/下下(?:个)?(?:周|星期|礼拜)([一二三四五六日天])/g, (_, d) => ` next ${wd(d)} week `)
    .replace(/每(?:个)?(?:周|星期|礼拜)([一二三四五六日天])/g, (_, d) => ` every ${wd(d)} `)
    .replace(/下(?:个)?(?:周|星期|礼拜)([一二三四五六日天])/g, (_, d) => ` next ${wd(d)} `)
    .replace(/(这|本)(?:个)?(?:周|星期|礼拜)([一二三四五六日天])/g, (_, _t, d) => ` this ${wd(d)} `)
    .replace(/(?:周|星期|礼拜)([一二三四五六日天])/g, (_, d) => ` ${wd(d)} `)
    .replace(/(?:(20\d\d)年)?(\d{1,2})月(\d{1,2})[日号]?/g, (_, y, m, d) => ` ${d} ${MONTHS[+m - 1] ?? ''}${y ? ` ${y}` : ''} `)
    .replace(/大后天/g, ' in 3 days ').replace(/后天/g, ' day after tomorrow ').replace(/明早/g, ' tomorrow morning ').replace(/今早/g, ' this morning ').replace(/明晚/g, ' tomorrow night ').replace(/明天/g, ' tomorrow ').replace(/今晚/g, ' tonight ').replace(/今天/g, ' today ')
    .replace(/(\d{1,2})[日号]/g, ' the $1th ')
    .replace(new RegExp(`(凌晨|早上|早晨|上午|中午|下午|傍晚|晚上)?\\s*${H}(?:点|點)(?:(半)|(一刻)|(\\d{1,2})分?)?(?:钟|鐘)?`, 'g'), (_, part, h, half, quarter, m) => {
      const n = num(h), pm = /下午|傍晚|晚上/.test(part ?? '') || (part === '中午' && n < 11), am = /凌晨|早|上午/.test(part ?? '') || (part === '晚上' && n === 12), mm = half ? ':30' : quarter ? ':15' : m ? `:${String(m).padStart(2, '0')}` : ':00';
      return ` at ${n}${mm}${n > 12 ? '' : am ? 'am' : pm || part === '中午' ? 'pm' : ''} `;
    })
    .replace(/中午/g, ' at noon ').replace(/(?:全天|整天|一整天)/g, ' all day ').replace(/(早上|上午)/g, ' in the morning ').replace(/下午/g, ' in the afternoon ').replace(/(晚上|傍晚)/g, ' in the evening ')
    .replace(/(?:我们(?:俩|两个|一起)|我俩|一起)/g, ' both of us ').replace(/(\d|m|[a-z]{2}|tomorrow|today)\s+(?:到|至)\s*(?:at\s+)?/gi, '$1 to ').replace(/\bto\s+at\b/g, 'to');
}

/** What kind it is, from its words. quick: one of the ready-made ones, with its own usual times. */
function kindOf(title: string, kinds: EntryType[]): { type: EntryType; quick?: string; plain?: boolean } {
  const t = title.toLowerCase(), q = settings.add.quick.find(x => re(`\\b${x.label.replace(/s$/, '')}s?\\b`).test(t) || x.also.some(w => t.includes(w)));
  if (q) return { type: q.type as EntryType, quick: q.id, plain: t === q.label.toLowerCase() };
  const own = [...kinds, ...settings.add.choices.map(c => c.type as EntryType)].filter(x => x !== 'other');
  for (const type of own) {
    const words = [settings.add.choices.find(c => c.type === type)?.label, settings.labels[type].under, settings.labels[type].short].filter(Boolean).map(w => w!.toLowerCase());
    if (words.includes(t)) return { type, plain: true };
    if (words.some(w => re(`^${w}\\s+(?:at|in|from|until)\\b`).test(t))) return { type };
  }
  const said = guessType(title); if (said !== 'other') return { type: said };
  for (const [type, words] of Object.entries(settings.add.says)) if (words.some(w => re(`\\b${w}\\b`).test(t) || (/[\u4e00-\u9fff]/.test(w) && t.includes(w)))) return { type: type as EntryType };
  return { type: 'other' };
}
/** The times a plan like this usually starts, the likely ones for that part of the day if it was said. */
export function usualStarts(type: EntryType, quick?: string, part?: Part): string[] {
  const times = settings.add.startTimes as Record<string, string[]>, all = settings.add.quick.find(q => q.id === quick)?.times ?? times[type] ?? times.default!;
  if (!part) return all;
  const [from, to, spare] = { morning: ['05:00', '12:00', ['09:00', '10:00', '11:00']], afternoon: ['12:00', '17:00', ['13:00', '14:00', '15:00']], evening: ['17:00', '24:00', ['18:00', '19:00', '20:00']] }[part] as [string, string, string[]];
  const some = all.filter(t => t >= from && t < to); return some.length > 1 ? some : spare;
}

const GONE = '\uE001', FIRST_DAY = 0xe100, DAY = '([\\uE100-\\uE1FF])', escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const NUMBER = `\\d{1,2}|${COUNT.slice(1).join('|')}`, NOT_TIME = '(?!\\s*(?:[:.]\\d|a\\.?m\\b|p\\.?m\\b))';
/** A number only counts as a time when what follows it could follow a time: "at 7 with Mia", but not "at 7 Mill Street". */
const NEXT = `(?=\\s*(?:$|[,.;!–-]|${GONE}|(?:on|for|with|in|and|until|till?|to|at|this)\\b))`;
const AT = '(?:\\b(?:at|from|by|around|about)\\s+|@\\s*)', IN_THE = `(?:\\s*(?:in the|at)\\s+${DAYPART}\\b)?`;

/** sure: a date, rather than a weekday that could be any week's. rest: a weekend, which is two days. */
interface Day { on: (after: string) => string; sure: boolean; weekend?: boolean }
interface Clock { h: number; m: number; pm?: boolean }
type Match = RegExpExecArray;

export function hear(words: string, { today, day = today, partner = '', kinds = [] }: Ears): Heard | null {
  let t = ` ${fromChinese(words.normalize('NFKC').replace(/[\u2018\u2019]/g, "'").replace(/[\uE000-\uF8FF]/g, '')).replace(/\s+/g, ' ').trim()} `;
  if (!t.trim()) return null;
  let both = false, repeats = false, allDay = false, part: Part | undefined;
  /** Swaps the first thing like this for something else. use: null leaves it where it is and looks further on. */
  const swap = (like: string, use: (m: Match, before: string) => string | null): boolean => {
    const r = new RegExp(like, 'gi');
    for (let m = r.exec(t); m; m = r.exec(t)) {
      const now = use(m, t.slice(0, m.index));
      if (now !== null) { t = `${t.slice(0, m.index)} ${now} ${t.slice(m.index + m[0].length)}`; return true; }
      r.lastIndex = m.index + 1;
    }
    return false;
  };
  const take = (like: string, use: (m: Match, before: string) => unknown = () => true): boolean => swap(like, (m, before) => (use(m, before) === false ? null : GONE));

  // ---- who
  if (swap("^\\s*we(?:'ve got|'re having| have(?: got)?| are having)\\s+(?:an?\\s+)?", () => '')) both = true;
  swap("^\\s*(?:please\\s+)?(?:add|i(?:'ve got| have(?: got)?))\\s+(?:an?\\s+)?", () => '');
  if (partner) {
    const name = `${escape(partner)}${/^[\u4e00-\u9fff]/.test(partner) ? '' : "(?![\\w'])"}`;
    if (swap(`\\bwith\\s+${name}\\s+and\\s+(?!(?:i|me)\\b)`, () => 'with') || swap(`\\s+and\\s+${name}`, (_, before) => (/\bwith\s/i.test(before) ? '' : null)) || take(`(?:\\bwith\\s+|[和跟]\\s*)${name}(?:\\s+and\\s+(?:i|me)\\b)?`) || take(`\\b${name}\\s+and\\s+(?:i|me)\\b|\\b(?:i|me)\\s+and\\s+${name}`)) both = true;
  }
  if (take('(?:\\bfor\\s+)?(?:\\bboth of us\\b|\\bus both\\b|\\bthe two of us\\b)|\\bfor us\\b') || take('\\btogether\\b', (_, before) => !/(?:\b(?:get|gets|getting|put|putting|bring|pull)\s+|-)$/i.test(before))) both = true; // a get together may be with anyone

  swap(`\\b(next|this)\\s+week,?\\s+(?:on\\s+)?${WD}\\b`, m => `${m[1]} ${m[2]}`) || swap(`\\b(?:on\\s+)?${WD},?\\s+(?:of\\s+)?(next|this)\\s+week\\b`, m => `${m[2]} ${m[1]}`);

  // ---- which day. Each one found leaves a mark behind, so that "Friday to Sunday" can be told from two loose days.
  const found: Day[] = [], mark = (d: Day) => String.fromCharCode(FIRST_DAY + found.push(d) - 1), dayOf = (c: string) => found[c.charCodeAt(0) - FIRST_DAY]!;
  const days = (like: string, use: (m: Match, before: string) => Day | null) => { while (found.length < 50 && swap(like, (m, before) => { const d = use(m, before); return d && mark(d); })); };
  const exact = (d: string, m: number, y?: string): Day | null => {
    const on = (year: number) => `${year}-${String(m).padStart(2, '0')}-${d.padStart(2, '0')}`, year = y ? +(y.length === 2 ? `20${y}` : y) : 2028; // 2028 has a 29 February
    return !isDate(on(year)) ? null : { sure: true, on: after => { if (y) return on(year); let n = +after.slice(0, 4); while (n < year + 8 && (!isDate(on(n)) || on(n) < after)) n++; return on(n); } };
  };
  const plain = (on: string): Day => ({ sure: true, on: () => on }), month = (s: string) => MONTHS.indexOf(s.slice(0, 3).toLowerCase()) + 1, nth = (s: string) => WEEKDAYS.indexOf(s.slice(0, 3).toLowerCase());
  /** Said on that very day, a weekday means the one to come: today would be "today", or "this Saturday". */
  const coming = (i: number, how: string | undefined, after: string, same = false) => (/next/i.test(how ?? '') ? addDays(mondayOf(today), 7 + i) : addDays(after, (i - weekday(after) + 7) % 7 || (same || /this/i.test(how ?? '') ? 0 : 7)));
  const pair = (a: string, b: string, m: number, y?: string) => { const from = exact(a, m, y), to = exact(b, m, y); return from && to && +a < +b ? `${mark(from)} to ${mark(to)}` : null; };
  if (swap(`\\b(?:every|each)\\s+(?:week\\s+(?:on\\s+)?)?${WD}s?\\b`, m => mark({ sure: false, on: after => coming(nth(m[1]!), '', after, true) })) || swap('\\b(?:on\\s+)?(mon|tues|wednes|thurs|fri|satur|sun)days\\b', m => mark({ sure: false, on: after => coming(nth(m[1]!), '', after, true) })) || take('\\b(?:every week|each week|weekly)\\b')) repeats = true;
  days('\\b(20\\d\\d)-(\\d\\d)-(\\d\\d)\\b', m => exact(m[3]!, +m[2]!, m[1]));
  swap(`\\b(?:the\\s+)?${NTH}${JOIN}(?:the\\s+)?${NTH}\\s+(?:of\\s+)?${MON}${YEAR}`, m => pair(m[1]!, m[2]!, month(m[3]!), m[4])); // "3 to 6 March": the first number borrows the month
  swap(`\\b${MON}\\s+${NTH}${JOIN}${NTH}\\b${NOT_TIME}${YEAR}`, m => pair(m[2]!, m[3]!, month(m[1]!), m[4]));
  days(`\\b(?:the\\s+)?${NTH}\\s*(?:of\\s+)?${MON}${YEAR}`, m => exact(m[1]!, month(m[2]!), m[3]));
  days(`\\b${MON}\\s+(?:the\\s+)?${NTH}\\b${NOT_TIME}${YEAR}`, m => exact(m[2]!, month(m[1]!), m[3]));
  days('(\\d{1,2})/(\\d{1,2})(?:/(20\\d\\d|\\d\\d))?(?![\\d/])(?!\\s*(?:days?|hours?|hrs?|price|marathon)\\b)', (m, before) => (/[\d/]$/.test(before) ? null : exact(m[1]!, +m[2]!, m[3])));
  days('\\b(?:the\\s+)?day after tomorrow\\b', () => plain(addDays(today, 2)));
  days('\\b(?:tom+or+ow|tmrw?|tmw|tomoz)\\b', () => plain(addDays(today, 1)));
  days(`\\btonight\\b|\\bthis\\s+${DAYPART}\\b`, m => { part = partOf(m[1] ?? 'night'); return plain(today); });
  days('\\btoday\\b', () => plain(today));
  days(`\\bin\\s+(an?|${NUMBER})\\s+(day|week)s?(?:'?\\s+time)?\\b`, m => plain(addDays(today, count(m[1]!) * (/week/i.test(m[2]!) ? 7 : 1))));
  days('\\b(?:(this|next)|the)\\s+weekend\\b', m => ({ weekend: true, ...plain(weekday(today) === 6 && !/next/i.test(m[1] ?? '') ? today : coming(5, m[1] ?? 'this', today)) }));
  days(`\\b(?:(this(?:\\s+coming)?|next|coming)\\s+)?${WD}(\\s+week)?\\b(?!')`, (m, before) => (/\b(?:the|at)\s+$/i.test(before) && m[2]!.length < 6 ? null : { sure: false, on: after => addDays(coming(nth(m[2]!), m[1], after), m[3] ? 7 : 0) })); // "in the sun" and "at Sun Kitchen" are no Sunday
  days("\\bthe\\s+(\\d{1,2})(?:st|nd|rd|th)\\b(?!\\s+(?!(?:at|from|for|with|in|and|to|until|till?)\\b)[a-z])", m => (+m[1]! < 1 || +m[1]! > 31 ? null : { sure: true, on: after => {
    for (let i = 0, mo = after.slice(0, 7); i < 12; i++, mo = addDays(`${mo}-28`, 7).slice(0, 7)) { const d = `${mo}-${m[1]!.padStart(2, '0')}`; if (isDate(d) && d >= after) return d; }
    return after;
  } }));
  while (swap(`${DAY}\\s*,?\\s*(?:the\\s+)?${DAY}`, m => (dayOf(m[1]!).sure || !dayOf(m[2]!).sure ? m[1]! : m[2]!))); // "Saturday 20 June" is one day said twice: the date is the one to go by
  swap(`${DAY}\\s+${DAYPART}\\b(?!\\s+(?:markets?|tea|shift|walk|out)\\b)`, m => { part = partOf(m[2]); return m[1]!; });
  let date = day, until: string | undefined, weekend = false, more = false;
  if (!take(`(?:\\bfrom\\s+)?${DAY}${JOIN}${DAY}`, m => { date = dayOf(m[1]!).on(today); until = dayOf(m[2]!).on(date); })
    && !(new RegExp(`^(?:(?!${DAY})[^])*\\b(?:until|till?)\\s+${DAY}`, 'i').test(t) && take(`\\b(?:until|till?)\\s+${DAY}`, m => { until = dayOf(m[1]!).on(date); })))
    take(DAY, m => { const d = dayOf(m[1]!); date = d.on(today); weekend = !!d.weekend; }); // "away until Friday" begins now
  while (take(DAY)) more = true; // one plan is on one day, so the card says which

  // ---- what time
  if (take('\\b(?:all day|all-day|whole day)\\b')) allDay = true;
  const said: Clock[] = [], hour = (h: string, m?: string, ap?: string): Clock => ({ h: count(h), m: +(m ?? 0), ...(ap ? { pm: /p/i.test(ap) } : /^0/.test(h) && { pm: false }) }), fine = (x: Clock) => x.h < 24 && x.m < 60 && !(x.pm !== undefined && x.h > 12), clean = (before: string) => !/[\d/:.$]$/.test(before);
  t = t.replace(/\b(?:12\s*)?(?:noon|midday)\b/gi, '12pm').replace(/\b(?:12\s*)?midnight\b/gi, '12am').replace(/(\d)(:\d\d)?\s*o'?clock\b/gi, (_, h, m) => `${h}${m ?? ':00'}`)
    .replace(new RegExp(`\\b(?:at\\s+)?(half|quarter)\\s+(past|to)\\s+(${NUMBER})\\b`, 'gi'), (_, what, way, h) => { const n = count(h), to = /to/i.test(way); return `at ${!to ? n : n === 1 ? 12 : n - 1}:${/half/i.test(what) ? '30' : to ? '45' : '15'}`; });
  /** "Saturday 7", with nothing else it could mean. */
  const afterDay = (before: string, m: Match) => new RegExp(`${GONE}\\s*$`).test(before) && new RegExp(`^${NEXT}`, 'i').test(t.slice(m.index + m[0].length));
  /** "Friday at 7 dinner with Mia": straight after a day, or first of all, a number is a time unless it starts an address. */
  const leads = (before: string, m: Match) => new RegExp(`(?:${GONE}|^)\\s*$`).test(before) && !/^\s*[a-z'-]+(?:\s+[a-z'-]+)?\s+(?:st|street|rd|road|ave|avenue|ln|lane|dr|drive|pl|place|ct|court|cres|crescent|way|parade|pde|hwy|highway|tce|terrace|blvd|boulevard)\b/i.test(t.slice(m.index + m[0].length));
  const ranged = take(`(\\bfrom\\s+|\\bbetween\\s+|\\bat\\s+|@\\s*)?\\b${HOUR}(${JOIN}|\\s+and\\s+)${HOUR}(?![\\d/])${IN_THE}`, (m, before) => {
    const a = hour(m[2]!, m[3], m[4]), b = hour(m[6]!, m[7], m[8]), and = /and/i.test(m[5]!);
    if (!(m[1] || m[3] || m[4] || m[7] || m[8] || afterDay(before, m) || new RegExp(`^\\s*${GONE}`).test(t.slice(m.index + m[0].length))) || (and && !/between/i.test(m[1] ?? '')) || !fine(a) || !fine(b) || !clean(before)) return false;
    said.push(a, b); part = partOf(m[9]) ?? part;
  });
  if (!ranged) {
    const one = (m: Match, before: string) => { const a = hour(m[1]!, m[2], m[3]); if (!fine(a) || !clean(before)) return false; said.push(a); part = partOf(m[4]) ?? part; };
    if (take(`${AT}?\\b${HOUR.replace(/\)\?$/, ')')}${IN_THE}`, one) || take(`${AT}?\\b(\\d{1,2})[:.]([0-5]\\d)()(?![\\d:.])${IN_THE}`, one) || take(`${AT}\\b${HOUR}(?![\\d/:])${IN_THE}${NEXT}`, one) || take(`${AT}\\b${HOUR}(?![\\d/:])${IN_THE}(?=\\s+[^\\d\\s])`, (m, before) => leads(before, m) && one(m, before)) || take(`\\b(${NUMBER})()()(?![\\d/:])${IN_THE}`, (m, before) => afterDay(before, m) && one(m, before)))
      take(`\\b(?:until|till?|to)\\s+${HOUR}(?![\\d/:])${NEXT}`, m => { const b = hour(m[1]!, m[2], m[3]); if (!fine(b)) return false; said.push(b); });
  }
  let length = 0; if (said.length === 1) take('\\bfor\\s+half an hour\\b', () => { length = 30; }) || take(`\\bfor\\s+(an?|\\d{3}|${NUMBER})(\\s+and a half|\\.5)?\\s*(hours?|hrs?|minutes?|mins?)(\\s+and a half)?\\b`, m => { length = (/^\d/.test(m[1]!) ? +m[1]! : count(m[1]!)) * (/^h/i.test(m[3]!) ? 60 : 1) + (m[2] || m[4] ? 30 : 0); });
  take(`\\b(?:in the|at)\\s+${DAYPART}\\b`, m => { part ??= partOf(m[1]); });

  // ---- what is left is its name. Small words that led to a day or a time go with it.
  for (let was = ''; was !== t;) { was = t; t = t.replace(new RegExp(`(?:\\b(?:on|at|from|for|by|in|this|until|till?|to|and|starting)|[,;@–—-])\\s*(?=${GONE})`, 'gi'), ' ').replace(new RegExp(`${GONE}\\s*(?=${GONE})`, 'g'), ' '); }
  let title = t.replace(new RegExp(`^\\s*${GONE}\\s*(?:for|is|it's|[:,-])(?=\\s)`, 'i'), ' ').replaceAll(GONE, ' ').replace(/\s+(?=[,.;!?])/g, '').replace(/\s+/g, ' ').replace(/^[\s,.;:–-]+|[\s,.;:–-]+$/g, '').replace(/([\u4e00-\u9fff])\s+(?=[\u4e00-\u9fff])/g, '$1');
  title = [...title].slice(0, settings.add.titleLimit).join('').trim(); title = title.charAt(0).toUpperCase() + title.slice(1);
  const kind = title ? kindOf(title, kinds) : undefined, wholeDay = !!kind && settings.add.startsAllDay.includes(kind.type);
  if (kind?.plain) title = settings.add.quick.find(q => q.id === kind.quick)?.label ?? '';

  // ---- am or pm, when nobody said
  if (/\bbreakfast\b|\bbrekk?ie\b|早饭|早餐|早茶/i.test(title)) part ??= 'morning';
  let start: string | undefined, end: string | undefined;
  if (said.length && !allDay) {
    const [a, b] = said as [Clock, Clock?], at = (x: Clock, pm: boolean) => clock(((x.h % 12) + (pm ? 12 : 0)) * 60 + x.m), sure = (x: Clock) => (x.pm !== undefined ? at(x, x.pm) : x.h > 12 || !x.h ? clock(x.h * 60 + x.m) : '');
    const near = (x: string) => Math.min(...usualStarts(kind?.type ?? 'other', kind?.quick).map(u => Math.abs(minutes(u) - minutes(x)))), known = !!kind?.quick || ['social', 'gaming', 'kids', 'driving'].includes(kind?.type ?? '');
    const likely = (x: Clock) => { const am = at(x, false), pm = at(x, true); return part ? (part === 'morning' ? am : pm) : known && near(am) !== near(pm) ? (near(am) < near(pm) ? am : pm) : x.h < 7 || x.h === 12 ? pm : am; };
    const last = b && sure(b), late = at(a, true);
    start = sure(a) || (last ? (late < last ? late : at(a, false)) : likely(a));
    end = last || (b && [at(b, false), at(b, true)].sort().find(x => x > start!)) || (b && at(b, false));
    if (length) end = clock(minutes(start) + length);
    if (end === start) end = undefined;
    if (start === '00:00' && date === today) date = addDays(date, 1); // midnight is the one to come
  }
  if (weekend && wholeDay && !start && weekday(date) === 5) until = addDays(date, 1);
  if (until && (until <= date || (start && !end))) until = undefined; // a last day means nothing without knowing when it finishes
  if (!start && (until || (wholeDay && !part))) allDay = true;
  const cant = date < today ? 'past' : date > addDays(today, settings.add.daysAhead) ? 'far' : undefined;
  return { title, ...(kind && { type: kind.type, ...(kind.quick && { quick: kind.quick }) }), date, ...(until && { until }), ...(start && { start }), ...(end && { end }), allDay, both, repeats, ...(part && { part }), ...(cant && { cant }), ...(more && { more }) };
}
