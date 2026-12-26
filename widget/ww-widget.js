// ww-widget
// The iPhone widget, run inside the free Scriptable app. The phone holds only a tiny loader; this file is what
// it fetches, so changes made here reach the widget without anyone touching the phone.
// No names, addresses or keys live here. The pairing code is in the phone's Keychain.
const THEME = /*THEME*/ null;
const RULES = /*RULES*/ null;
const KEY = 'ww.pairing';

// ---- layout: takes plain data and draws it. The preview page runs exactly this.

const both = name => Color.dynamic(new Color(THEME.light[name]), new Color(THEME.dark[name]));
const words = (box, text, font, colour, lines) => {
  const t = box.addText(text);
  t.font = font; t.textColor = colour; t.lineLimit = lines; t.minimumScaleFactor = 0.75;
  return t;
};

/** view: { name, level, kind, feeling, line, when, picture } */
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
  words(w, view.when, Font.systemFont(10), both('soft'), 1);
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
  // Yesterday's feelings and busy level are never shown as if they were today's.
  if (!sameDay) return { name: saved.data.name, line: 'Fresh news when your phone next checks', when: `Updated ${then.day}/${then.month}, ${time}` };
  return { ...saved.data, when: `Updated ${time}` };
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

/** A time typed in a title, such as "6:30pm" or "下午3点半". Nothing is guessed: "8点" could be either end of the day. */
function typedTime(title) {
  const say = (h, m) => `${two(h)}:${two(m || 0)}`, clock = '(1[0-2]|0?[1-9])(?:[:.]([0-5]\\d))?\\s*', half = '([ap])\\.?m\\b\\.?';
  const on = (h, m, ap) => say(+h % 12 + (/p/i.test(ap) ? 12 : 0), +m);
  const span = new RegExp(`(?:^|[^\\d:.])${clock}(?:${half})?\\s*(?:-|–|~|to|到|至)\\s*${clock}${half}`, 'i').exec(title);
  if (span) {
    const [text, h, m, ap, h2, m2, ap2] = span, end = on(h2, m2, ap2), same = on(h, m, ap || ap2);
    return { at: ap || same < end ? same : on(h, m, /p/i.test(ap2) ? 'a' : 'p'), end, text }; // "11-1pm" starts in the morning
  }
  const en = new RegExp(`(?:^|[^\\d:.])${clock}${half}`, 'i').exec(title);
  if (en) return { at: on(en[1], en[2], en[3]), text: en[0] };
  const zh = /(早上|上午|中午|下午|傍晚|晚上)?\s*(\d{1,2}|十[一二]?|[一二两三四五六七八九])\s*[点點](?:(半)|([0-5]?\d)分?)?(?!心)/.exec(title);
  if (zh) {
    let h = +zh[2] || { 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10, 十一: 11, 十二: 12 }[zh[2]];
    const m = zh[3] ? 30 : +(zh[4] || 0);
    if (h > 23 || (zh[2] === '一' && !zh[1]) || (h === 12 && zh[1] === '晚上')) return null; // "一点" also means "a little"
    if (h <= 12 && zh[1]) h = /早上|上午/.test(zh[1]) ? h % 12 : zh[1] === '中午' && h > 10 && h < 12 ? h : h % 12 + 12;
    else if (h < 7) h += 12;
    else if (h < 12) return null;
    return { at: say(h, m), text: zh[0] };
  }
  const plain = /(?:^|\s)(1[3-9]|2[0-3]|0\d):([0-5]\d)\b/.exec(title);
  return plain && { at: say(+plain[1], +plain[2]), text: plain[0] };
}
function kindOf(title) {
  const words = ` ${title.toLowerCase().replace(/[^a-z0-9'-]+/g, ' ')} `;
  for (const [type, list] of Object.entries(RULES.guessType)) if (list.some(w => (/^[a-z]/.test(w) ? words.includes(` ${w} `) || words.includes(` ${w}s `) : title.includes(w)))) return type;
  return 'other';
}
const isToDo = title => RULES.toDo.some(w => (/^[a-z]/.test(w) ? new RegExp(`^${w}\\b`, 'i').test(title) : title.startsWith(w)));
/** The same plan keeps the same short name, which says nothing about it. */
const nick = text => { let a = 5381, b = 52711; for (const c of text) { a = (a * 33 ^ c.codePointAt(0)) >>> 0; b = (b * 31 ^ c.codePointAt(0)) >>> 0; } return a.toString(36) + b.toString(36); };

/** What may leave the phone. titles: false sends only what kind of thing it is and when. Places, notes and guests are never even read. */
function plansFrom(events, titles) {
  const plans = []; let left = 0;
  for (const e of events) {
    if (e.calendar.isSubscribed || !e.calendar.allowsContentModifications) continue; // holidays, birthdays, suggestions
    const title = (e.title || '').trim(), typed = e.isAllDay ? typedTime(title) : null;
    const local = d => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`, when = d => { const p = parts(d.getTime()); return { date: `${p.year}-${two(p.month)}-${two(p.day)}`, time: `${two(p.hour)}:${two(p.minute)}` }; };
    const from = e.isAllDay ? { date: local(e.startDate) } : when(e.startDate), to = e.isAllDay ? { date: local(e.endDate) } : when(e.endDate);
    // To-dos, and single days with no clear time, stay here: they are mostly shopping and reminders.
    if (isToDo(title) || (e.isAllDay && !typed && from.date === to.date)) { left++; continue; }
    const plan = { id: `${nick(e.identifier || title)}@${from.date}`, type: kindOf(title), allDay: e.isAllDay && !typed, startDate: from.date, endDate: typed ? from.date : to.date };
    if (typed) { plan.start = typed.at; if (typed.end > typed.at) plan.end = typed.end; }
    else if (!e.isAllDay) { plan.start = from.time; if (to.date !== from.date || to.time !== from.time) plan.end = to.time; }
    if (titles) { const t = (typed ? title.replace(typed.text, ' ') : title).replace(/\s+/g, ' ').replace(/^[\s,:，：-]+|[\s,:，：-]+$/g, ''); if (t) plan.title = [...t].slice(0, 60).join(''); }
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
  const now = { times: 'Your times are shared, without titles.', titles: 'Your times and titles are shared.' }[mode];
  const picked = await ask('Your calendar', now || 'WW can show the plans in this iPhone\'s own calendar, so you don\'t have to type them twice. Nothing is shared unless you choose it here.',
    ['Share times only', 'Share times and titles', ...(mode ? ['Stop sharing'] : [])], mode ? 'Leave it as it is' : 'Not now');
  if (picked === 2) return 'stop';
  if (picked !== 0 && picked !== 1) return null;
  let found;
  try { found = await readCalendar(picked === 1); } catch (e) { await ask('WW can\'t see your calendar', 'To allow it, open the iPhone\'s Settings, then Privacy & Security, Calendars, Scriptable.', [], 'OK'); return null; }
  const today = localToday(), next = found.plans.filter(p => p.endDate >= today), more = next.length - 6;
  const list = next.length ? [...next.slice(0, 6).map(sayPlan), ...(more > 0 ? [`and ${more} more`] : [])].join('\n') : 'No plans with a time in the next five weeks.';
  const kept = found.left ? `\n\n${found.left} to-do${found.left === 1 ? '' : 's'} or plan${found.left === 1 ? '' : 's'} without a clear time stay on this phone.` : '';
  return await ask(`${other || 'The other phone'} would see`, list + kept, ['Share'], 'Not now') === 0 ? ['times', 'titles'][picked] : null;
}
const localToday = () => { const p = parts(Date.now()); return `${p.year}-${two(p.month)}-${two(p.day)}`; };

/** home: the app's address. folder: where the loader keeps its files. */
async function run({ home, folder }) {
  const files = FileManager.local(), store = files.joinPath(folder, 'last.json');
  const known = Keychain.contains(KEY); // one question at a time: the calendar waits until the next time it is opened
  if (config.runsInApp && !known) await askForCode();
  const link = Keychain.contains(KEY) ? openCode(Keychain.get(KEY)) : null, unpaired = () => layout({ name: 'WW', line: 'Open Scriptable and run WW once to pair', when: ' ' }, config.widgetFamily || 'small');
  if (!link) return unpaired();

  let saved = files.fileExists(store) ? JSON.parse(files.readString(store)) : null;
  const choice = files.joinPath(folder, 'calendar.txt'), extra = {};
  // "new" and "stop" wait here until the back end has heard them, so neither is lost without a connection.
  let mode = files.fileExists(choice) ? files.readString(choice) : '';
  if (config.runsInApp && known) {
    const wish = await calendarMenu(mode.split(' ')[0], saved && saved.data.name);
    if (wish) { mode = wish === 'stop' ? wish : `${wish} new`; files.writeString(choice, mode); }
  }
  if (mode === 'stop') extra.calendar = null;
  else if (mode) try { extra.calendar = (await readCalendar(mode.startsWith('titles'))).plans; extra.start = mode.endsWith(' new') || undefined; } catch (e) { /* not allowed any more: what was shared stays until it is stopped */ }
  try {
    const r = new Request(link.url);
    r.method = 'POST'; r.headers = { 'Content-Type': 'text/plain;charset=utf-8' }; r.timeoutInterval = 12;
    r.body = JSON.stringify({ key: link.key, action: 'widget', ...extra });
    const reply = await r.loadJSON();
    // The key was replaced, so this phone forgets everything it had.
    if (reply.error === 'key') { Keychain.remove(KEY); for (const f of [store, choice]) if (files.fileExists(f)) files.remove(f); return unpaired(); }
    if (reply.ok && mode && (reply.stopped || mode === 'stop')) files.remove(choice);
    else if (reply.ok && extra.start) files.writeString(choice, mode.split(' ')[0]);
    if (reply.ok && reply.widget) { saved = { data: reply.widget, at: Date.now() }; files.writeString(store, JSON.stringify(saved)); }
  } catch (e) { /* the last good copy is used instead */ }

  const view = saved ? viewOf(saved, Date.now()) : { name: 'WW', line: 'Fresh news when your phone next checks', when: ' ' };
  if (view.sticker && /^[a-z0-9-]+$/.test(view.sticker)) view.picture = await sticker(files, folder, home, view.sticker);
  const w = layout(view, config.widgetFamily || 'small');
  w.refreshAfterDate = new Date(Date.now() + 20 * 60 * 1000);
  return w;
}

async function sticker(files, folder, home, id) {
  const at = files.joinPath(folder, `${id}.png`);
  try {
    if (!files.fileExists(at)) files.writeImage(at, await new Request(`${home}themes/storybook/stickers/png/${id}.png`).loadImage());
    return files.readImage(at);
  } catch (e) { return null; }
}

async function askForCode() {
  const a = new Alert();
  a.title = 'Pair the widget'; a.message = 'Paste your pairing code. It stays in this phone\'s Keychain.';
  a.addTextField('WW1...'); a.addAction('Pair'); a.addCancelAction('Not now');
  if (await a.presentAlert() === 0 && openCode(a.textFieldValue(0))) Keychain.set(KEY, a.textFieldValue(0).trim());
}

module.exports = { run, layout, viewOf, plansFrom, typedTime, sayPlan };
// end ww-widget
