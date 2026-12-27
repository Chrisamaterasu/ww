// ww-widget
// The iPhone widget, run inside the free Scriptable app. The phone holds only a tiny loader; this file is what
// it fetches, so changes made here reach the widget without anyone touching the phone.
// No names, addresses or keys live here. The pairing code is in the phone's Keychain.
const THEME = {"light":{"top":"#fce3b8","bottom":"#fffcf2","ink":"#3b2f2a","soft":"#6a574b"},"dark":{"top":"#3a3560","bottom":"#24213a","ink":"#f6ecdd","soft":"#cbbfd0"},"levels":{"free":["#cfe5b8","#2f4422"],"light":["#f1e4a0","#4a3d10"],"steady":["#f6cf80","#4a330a"],"busy":["#ef9f4c","#4a2a08"],"flat":["#bd4b17","#ffffff"],"leave":["#cdd6f2","#2c3563"],"away":["#c0e0e4","#1d454c"]},"round":10};
const RULES = {"guessType":{"exercise":["pilates","gym","yoga","健身","瑜伽","普拉提","跑步","打球","羽毛球"],"appointment":["doctor","dentist","dental","physio","appointment","gp","dr","specialist","psychologist","psychology","counselling","counsellor","therapy","therapist","scan","ultrasound","x-ray","blood test","check-up","checkup","optometrist","vaccination","看牙","牙医","医生","看病","体检","产检","复诊","复查","心理","验血","抽血","看诊"],"kids":["violin","swimming","琴课","游泳课"],"social":["dinner","lunch","brunch","reservation","party","birthday","hotpot","hot pot","yum cha","date night","吃饭","晚饭","晚餐","午饭","午餐","聚会","聚餐","火锅","早茶","饮茶","生日","派对","约会"],"driving":["mum","drop-off","drop off","pick-up","pick up","接机","送机","接妈妈","送妈妈","接爸爸","送爸爸","接孩子","送孩子"]},"poses":{"dawn":"05:00","day":"09:00","dusk":"17:00","night":"22:00"},"back":7,"ahead":35,"most":120,"toDo":["buy","call","contact","email","text","pay","order","remember","remind","买","联系","打电话","付","提醒","记得","给"],"notToDo":["contact lens","call with","家长会","过生日","庆生","庆祝","接风","送行"]};
const KEY = 'ww.pairing';

// ---- layout: takes plain data and draws it. The preview page runs exactly this.

const both = name => Color.dynamic(new Color(THEME.light[name]), new Color(THEME.dark[name]));
const words = (box, text, font, colour, lines) => {
  const t = box.addText(text);
  t.font = font; t.textColor = colour; t.lineLimit = lines; t.minimumScaleFactor = 0.75;
  return t;
};

/** view: { name, level, kind, feeling, line, when, picture, pair } */
function layout(view, family) {
  const w = new ListWidget(), wide = family === 'medium';
  const g = new LinearGradient();
  g.colors = [both('top'), both('bottom')]; g.locations = [0, 1];
  w.backgroundGradient = g;
  w.setPadding(14, 14, 12, 14);

  const top = w.addStack();
  top.centerAlignContent();
  words(top, view.name, Font.boldRoundedSystemFont(wide ? 20 : 17), both('ink'), 1);
  top.addSpacer();
  if (view.level) {
    const [fill, ink] = THEME.levels[view.kind] || THEME.levels.free, pill = top.addStack();
    pill.backgroundColor = new Color(fill); pill.cornerRadius = THEME.round; pill.setPadding(3, 8, 3, 8);
    words(pill, view.level, Font.boldRoundedSystemFont(11), new Color(ink), 1);
  }
  w.addSpacer(6);

  const middle = w.addStack();
  middle.centerAlignContent();
  middle.spacing = wide ? 12 : 8;
  if (view.picture) {
    const i = middle.addImage(view.picture), size = wide ? 62 : 42;
    i.imageSize = new Size(size, size);
  }
  // With no feeling set the plan simply takes the main spot. Nothing says a feeling is missing.
  words(middle, view.feeling || view.line, Font.semiboldRoundedSystemFont(wide ? 17 : 13), both('ink'), view.picture && !wide ? 4 : 3);
  middle.addSpacer();
  w.addSpacer();

  if (view.feeling) { words(w, view.line, Font.systemFont(11), both('ink'), wide ? 1 : 2); w.addSpacer(3); }
  if (!view.pair) { words(w, view.when, Font.systemFont(10), both('soft'), 1); return w; }
  const low = w.addStack();
  low.bottomAlignContent(); low.spacing = 4;
  words(low, view.when, Font.systemFont(10), both('soft'), 3);
  low.addSpacer();
  low.addImage(view.pair).imageSize = wide ? new Size(118, 72) : new Size(74, 45);
  return w;
}

// ---- getting the data, and what to do when it cannot be had

const two = n => String(n).padStart(2, '0');
function parts(ms) {
  const f = new Intl.DateTimeFormat('en-AU', { timeZone: 'Australia/Melbourne', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' });
  return Object.fromEntries(f.formatToParts(new Date(ms)).map(p => [p.type, +p.value]));
}
function viewOf(saved, now) {
  const then = parts(saved.at), today = parts(now), sameDay = then.day === today.day && then.month === today.month && then.year === today.year;
  const time = `${then.hour % 12 || 12}:${two(then.minute)} ${then.hour < 12 ? 'am' : 'pm'}`;
  // The two of them keep the same hours as in the app, drawn the way this person chose there. They stand where a feeling would be, so nothing looks missing.
  const clock = `${two(today.hour)}:${two(today.minute)}`, part = Object.keys(RULES.poses).filter(p => clock >= RULES.poses[p]).pop() || 'night';
  const drawn = p => `${/^[a-z]+(-[a-z]+){2}$/.test(saved.data.couple) ? saved.data.couple : 'standing-tied-mixed'}-${p}`;
  // Yesterday's feelings and busy level are never shown as if they were today's.
  if (!sameDay) return { pose: drawn(part), name: saved.data.name, line: 'Fresh news when your phone next checks', when: `Updated ${then.day}/${then.month}, ${time}` };
  return { ...saved.data, when: `Updated ${time}`, ...(!saved.data.feeling && { pose: drawn(saved.data.party && part !== 'night' ? 'party' : part) }) };
}

function openCode(text) {
  const packed = /WW1\.([\w-]+)/.exec(text || '');
  if (!packed) return null;
  let b = packed[1].replace(/-/g, '+').replace(/_/g, '/');
  while (b.length % 4) b += '=';
  const [url, key] = Data.fromBase64String(b).toRawString().split('|');
  return url && key ? { url, key } : null;
}

// ---- this phone's own calendar, only if its owner switches it on here

/** A time typed in a title. rest: the title without it. When it could mean two things, nothing. */
function typedTime(raw) {
  const title = raw.replace(/：/g, ':'), pad = (h, m) => `${two(h)}:${two(m || 0)}`; // the Chinese keyboard's colon
  const cut = (m, skip) => (raw.slice(0, m.index + skip) + ' ' + raw.slice(m.index + m[0].length)); // never takes the letter before it
  const clock = '(1[0-2]|0?[1-9])(?:[:.]([0-5]\\d))?\\s*', half = '([ap])\\.?m\\b\\.?', lead = '(^|[^\\d:.])';
  const on = (h, m, ap) => pad(+h % 12 + (/p/i.test(ap) ? 12 : 0), +m);
  const span = new RegExp(`${lead}${clock}(?:${half})?(\\s*(?:-|–|—|~|to|till?|until|到|至)\\s*)${clock}${half}`, 'i').exec(title);
  if (span) {
    const [, before, h, m, ap, , h2, m2, ap2] = span, end = on(h2, m2, ap2), same = on(h, m, ap || ap2);
    if (!ap && before && /^[^-–—~]*\s[-–—~]\s/.test(span[0])) return null; // "Term 4 - 9am", "Fri 5 - 9am"
    return { at: ap || same < end ? same : on(h, m, /p/i.test(ap2) ? 'a' : 'p'), end, rest: cut(span, before.length) };
  }
  const en = new RegExp(`${lead}${clock}${half}`, 'i').exec(title);
  if (en) return /(?:\b(?:until|till?|by|before|and|or|for|to)|[&/])\s*$/i.test(title.slice(0, en.index + en[1].length)) ? null : { at: on(en[2], en[3], en[4]), rest: cut(en, en[1].length) };
  const early = '凌晨|清晨|早晨|清早|早上|上午|今早|明早|早', part = `(${early}|半夜|午夜|深夜|夜里|中午|下午|傍晚|晚上|今晚|明晚|晚)?\\s*`, num = '(\\d{1,2}|二十[一二三]?|十[一二三四五六七八九]?|[一二两三四五六七八九])\\s*', min = '(半|[一三]刻|[0-5]?\\d分?|[二三四五]?十[一二三四五六七八九]?分?)?';
  const DIGIT = '零一二三四五六七八九', count = s => { if (/^\d+$/.test(s)) return +s; if (s === '两') return 2; const [t, u] = s.includes('十') ? s.split('十') : ['零', s]; return (s.includes('十') ? (t ? DIGIT.indexOf(t) : 1) * 10 : 0) + (u ? DIGIT.indexOf(u) : 0); };
  const mins = s => (!s ? 0 : s === '半' ? 30 : s === '一刻' ? 15 : s === '三刻' ? 45 : count(s.replace('分', '')));
  const hour = (h, p) => { // null when it could be either end of the day
    if (h > 23) return null;
    if (!p) return h === 0 || h >= 12 ? h : h < 5 ? h + 12 : null;
    if (new RegExp(`^(?:${early})$`).test(p)) return h < 12 ? h : null;
    if (h > 12) return h;
    if (/夜/.test(p)) return h < 6 ? h : h < 12 ? h + 12 : null;
    return p === '中午' ? (h > 10 ? h : h + 12) : h === 12 ? (p === '下午' ? 12 : null) : h + 12;
  };
  const zlead = '(^|[^周期拜有第初\\d.:])', zspan = new RegExp(`${zlead}${part}${num}(?:[点點]${min})?\\s*(?:-|–|—|~|到|至)\\s*${part}${num}[点點]${min}`).exec(title);
  const zone = zspan ? null : new RegExp(`${zlead}${part}${num}[点點](?!心|名|评|餐)${min}`).exec(title);
  if (zspan || zone) {
    const [, before, p, h, m, p2, h2, m2] = zspan || zone, start = hour(count(h), p); if (start === null || (h === '一' && !p)) return null;
    let stop = zspan ? hour(count(h2), p2 || p) ?? hour(count(h2)) : null; if (stop !== null && !p2 && stop <= start && stop < 12) stop += 12; // "上午10-12点", "上午11-1点"
    const at = pad(start, mins(m)), end = stop === null ? undefined : pad(stop, mins(m2));
    return { at, ...(end > at && { end }), rest: cut(zspan || zone, before.length) };
  }
  const zh = new RegExp(`(^|[^\\d.:])${part.replace(')?', ')')}(\\d{1,2}):([0-5]\\d)(?!\\d)`).exec(title), h = zh && hour(+zh[3], zh[2]);
  if (zh) return h === null ? null : { at: pad(h, +zh[4]), rest: cut(zh, zh[1].length) };
  const plain = /(^|\s)(1[3-9]|2[0-3]|0\d):([0-5]\d)(?:\s*[-–—~]\s*(1[0-9]|2[0-3]|0\d):([0-5]\d))?\b/.exec(title);
  return plain && { at: pad(+plain[2], +plain[3]), ...(plain[4] && { end: `${plain[4]}:${plain[5]}` }), rest: cut(plain, plain[1].length) };
}
function kindOf(title) {
  const words = ` ${title.toLowerCase().replace(/[^a-z0-9'-]+/g, ' ')} `;
  for (const [type, list] of Object.entries(RULES.guessType)) if (list.some(w => (/^[a-z]/.test(w) ? words.includes(` ${w} `) || words.includes(` ${w}s `) : title.includes(w)))) return type;
  return 'other';
}
const isToDo = title => !RULES.notToDo.some(w => title.toLowerCase().includes(w)) && RULES.toDo.some(w => (/^[a-z]/.test(w) ? new RegExp(`^${w}\\b`, 'i').test(title) : title.startsWith(w)));
/** The same plan keeps the same short name, which says nothing about it. */
const nick = text => { let a = 5381, b = 52711; for (const c of text) { a = (a * 33 ^ c.codePointAt(0)) >>> 0; b = (b * 31 ^ c.codePointAt(0)) >>> 0; } return a.toString(36) + b.toString(36); };

/** What may leave the phone. titles: false sends only what kind of thing it is and when. Places, notes and guests are never even read. */
function plansFrom(events, titles) {
  const plans = []; let left = 0;
  for (const e of events) {
    if (e.calendar.isSubscribed || !e.calendar.allowsContentModifications) continue; // holidays, birthdays, suggestions
    const title = (e.title || '').trim(), one = e.isAllDay && e.endDate - e.startDate < 90000000, typed = one ? typedTime(title) : null; // a time in a trip's title is only one part of it
    const local = d => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`, when = d => { const p = parts(d.getTime()); return { date: `${p.year}-${two(p.month)}-${two(p.day)}`, time: `${two(p.hour)}:${two(p.minute)}` }; };
    const from = e.isAllDay ? { date: local(e.startDate) } : when(e.startDate), to = e.isAllDay ? { date: local(e.endDate) } : when(e.endDate);
    // To-dos, and single days with no clear time, stay here: they are mostly shopping and reminders.
    if (isToDo(title) || (e.isAllDay && !typed && from.date === to.date)) { left++; continue; }
    const plan = { id: `${nick(e.identifier || title)}@${from.date}`, type: titles ? kindOf(title) : 'other', allDay: e.isAllDay && !typed, startDate: from.date, endDate: typed ? from.date : to.date };
    if (typed) { plan.start = typed.at; if (typed.end > typed.at) plan.end = typed.end; }
    else if (!e.isAllDay) { plan.start = from.time; if (to.date !== from.date || to.time !== from.time) plan.end = to.time; }
    if (titles) { const t = (typed ? typed.rest : title).replace(/\s+/g, ' ').replace(/^[\s,:，：-]+|[\s,:，：-]+$/g, ''); if (t) plan.title = [...t].slice(0, 60).join(''); }
    plans.push(plan);
  }
  plans.sort((a, b) => (a.startDate + (a.start || '')).localeCompare(b.startDate + (b.start || '')));
  return { plans: plans.slice(0, RULES.most), left };
}
async function readCalendar(titles) {
  const day = 86400000, from = new Date(Date.now() - RULES.back * day), to = new Date(Date.now() + RULES.ahead * day);
  return plansFrom(await CalendarEvent.between(from, to, await Calendar.forEvents()), titles);
}

const NAMES = { appointment: 'Appointment', exercise: 'Exercise', social: 'Going out', driving: 'Driving family', kids: "Kids' activity", other: 'Something on' };
function sayPlan(p) {
  const [y, m, d] = p.startDate.split('-').map(Number), day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  const clock = p.start && `${+p.start.slice(0, 2) % 12 || 12}${p.start.endsWith(':00') ? '' : p.start.slice(2)} ${+p.start.slice(0, 2) < 12 ? 'am' : 'pm'}`;
  return `${day} ${d}/${m}${clock ? `, ${clock}` : ''}: ${p.title || NAMES[p.type]}`;
}
async function ask(title, message, actions, cancel) {
  const a = new Alert();
  a.title = title; a.message = message;
  for (const x of actions) a.addAction(x);
  a.addCancelAction(cancel);
  return a.presentAlert();
}
/** Shown when WW is opened inside Scriptable. Returns what to do about the calendar: a mode to start, 'stop', or nothing. */
async function calendarMenu(mode, other) {
  if (mode === 'stop') mode = '';
  const now = { times: 'Only your times are shared.', titles: 'Your times and titles are shared.' }[mode];
  const picked = await ask('Your calendar', now || 'WW can show the plans in this iPhone\'s own calendar, so you don\'t have to type them twice. Nothing is shared unless you choose it here.',
    ['Share times only', 'Share times and titles', ...(mode ? ['Stop sharing'] : [])], mode ? 'Leave it as it is' : 'Not now');
  if (picked === 2) return 'stop';
  if (picked !== 0 && picked !== 1) return null;
  let found;
  try { found = await readCalendar(picked === 1); } catch (e) { await ask('WW can\'t see your calendar', 'To allow it, open the iPhone\'s Settings, then Privacy & Security, Calendars, Scriptable.', [], 'OK'); return null; }
  // Every one that would be sent is listed, including the past week, which the battery uses.
  const list = found.plans.length ? found.plans.map(sayPlan).join('\n') : 'No plans with a time between last week and five weeks from now.';
  const kept = found.left ? `\n\n${found.left} to-do${found.left === 1 ? '' : 's'} or plan${found.left === 1 ? '' : 's'} without a clear time stay on this phone.` : '';
  return await ask(`${other || 'The other phone'} would see`, list + kept, ['Share'], 'Not now') === 0 ? ['times', 'titles'][picked] : null;
}

/** home: the app's address. folder: where the loader keeps its files. */
async function run({ home, folder }) {
  const files = FileManager.local(), store = files.joinPath(folder, 'last.json');
  if (config.runsInApp && !Keychain.contains(KEY)) await askForCode();
  const link = Keychain.contains(KEY) ? openCode(Keychain.get(KEY)) : null, unpaired = () => layout({ name: 'WW', line: 'Open Scriptable and run WW once to pair', when: ' ' }, config.widgetFamily || 'small');
  if (!link) return unpaired();

  let saved = null;
  try { if (files.fileExists(store)) saved = JSON.parse(files.readString(store)); if (!(saved && saved.data && saved.at)) saved = null; } catch (e) { saved = null; /* half-written: the next answer replaces it */ }
  const choice = files.joinPath(folder, 'calendar.txt'), extra = {};
  // "new" (with a name for this time it was switched on) and "stop" wait here until the back end has heard them, so neither is lost without a connection.
  let mode = files.fileExists(choice) ? files.readString(choice) : '', chosen = false, heard = false;
  if (config.runsInApp) {
    const wish = await calendarMenu(mode.split(' ')[0], saved && saved.data.name);
    if (wish) { mode = wish === 'stop' ? wish : `${wish} new ${[0, 0].map(() => Math.random().toString(36).slice(2, 12)).join('').padEnd(8, '0')}`; files.writeString(choice, mode); chosen = true; }
  }
  if (mode === 'stop') extra.calendar = null;
  else if (mode) try { extra.calendar = (await readCalendar(mode.startsWith('titles'))).plans; extra.start = mode.split(' ')[2]; } catch (e) { /* not allowed any more: what was shared stays until it is stopped */ }
  try {
    const r = new Request(link.url);
    r.method = 'POST'; r.headers = { 'Content-Type': 'text/plain;charset=utf-8' }; r.timeoutInterval = 12;
    r.body = JSON.stringify({ key: link.key, action: 'widget', ...extra });
    const reply = await r.loadJSON(); heard = reply.ok === true;
    // The key was replaced, so this phone forgets everything it had.
    if (reply.error === 'key') { Keychain.remove(KEY); for (const f of [store, choice]) if (files.fileExists(f)) files.remove(f); return unpaired(); }
    if (reply.ok && mode && (reply.stopped || mode === 'stop')) files.remove(choice);
    else if (reply.ok && extra.start) files.writeString(choice, mode.split(' ')[0]);
    if (reply.ok && reply.widget) { saved = { data: reply.widget, at: Date.now() }; files.writeString(store, JSON.stringify(saved)); }
  } catch (e) { /* the last good copy is used instead */ }
  if (chosen && config.runsInApp) {
    const n = (extra.calendar || []).length;
    if (!heard) await ask('Nearly there', 'WW couldn\'t be reached just now. Your choice is saved and goes across the next time the widget refreshes.', [], 'OK');
    else if (mode === 'stop') await ask('Stopped', 'Your calendar\'s plans have been taken out of WW.', [], 'OK');
    else await ask('Your calendar is in', `${n} plan${n === 1 ? '' : 's'} went across. Keep the WW widget on your home screen and new ones follow by themselves.`, [], 'OK');
  }

  const view = saved ? viewOf(saved, Date.now()) : { name: 'WW', line: 'Fresh news when your phone next checks', when: ' ' };
  if (view.sticker && /^[a-z0-9-]+$/.test(view.sticker)) view.picture = await picture(files, folder, home, 'stickers', view.sticker);
  if (view.pose) view.pair = await picture(files, folder, home, 'pair', view.pose);
  const w = layout(view, config.widgetFamily || 'small');
  w.refreshAfterDate = new Date(Date.now() + 20 * 60 * 1000);
  return w;
}

async function picture(files, folder, home, kind, id) {
  const at = files.joinPath(folder, `${kind === 'pair' ? 'pair-' : ''}${id}.png`);
  try {
    if (!files.fileExists(at)) files.writeImage(at, await new Request(`${home}themes/storybook/${kind}/png/${id}.png`).loadImage());
    return files.readImage(at);
  } catch (e) { return null; }
}

async function askForCode() {
  // A code that has just been copied is filled in already. Anything else on the clipboard is left alone.
  let copied = ''; try { const c = Pasteboard.pasteString() || ''; if (openCode(c)) copied = c.trim(); } catch (e) { /* not allowed: it can be pasted by hand */ }
  for (let message = 'Paste your pairing code. It stays in this phone\'s Keychain.'; ; message = 'That doesn\'t look like a whole pairing code. It starts with WW1. Copy it again from the message it came in, then paste it here.') {
    const a = new Alert();
    a.title = 'Pair the widget'; a.message = message;
    a.addTextField('WW1...', copied); a.addAction('Pair'); a.addCancelAction('Not now');
    if (await a.presentAlert() !== 0) return;
    if (openCode(a.textFieldValue(0))) return Keychain.set(KEY, a.textFieldValue(0).trim());
  }
}

module.exports = { run, layout, viewOf, plansFrom, typedTime, sayPlan };
// end ww-widget
