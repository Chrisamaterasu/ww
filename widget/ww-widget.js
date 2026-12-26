// ww-widget
// The iPhone widget, run inside the free Scriptable app. The phone holds only a tiny loader; this file is what
// it fetches, so changes made here reach the widget without anyone touching the phone.
// No names, addresses or keys live here. The pairing code is in the phone's Keychain.
const THEME = /*THEME*/ null;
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

/** home: the app's address. folder: where the loader keeps its files. */
async function run({ home, folder }) {
  const files = FileManager.local(), store = files.joinPath(folder, 'last.json');
  if (config.runsInApp && !Keychain.contains(KEY)) await askForCode();
  const link = Keychain.contains(KEY) ? openCode(Keychain.get(KEY)) : null, unpaired = () => layout({ name: 'WW', line: 'Open Scriptable and run WW once to pair', when: ' ' }, config.widgetFamily || 'small');
  if (!link) return unpaired();

  let saved = files.fileExists(store) ? JSON.parse(files.readString(store)) : null;
  try {
    const r = new Request(link.url);
    r.method = 'POST'; r.headers = { 'Content-Type': 'text/plain;charset=utf-8' }; r.timeoutInterval = 12;
    r.body = JSON.stringify({ key: link.key, action: 'widget' });
    const reply = await r.loadJSON();
    // The key was replaced, so this phone forgets everything it had.
    if (reply.error === 'key') { Keychain.remove(KEY); if (files.fileExists(store)) files.remove(store); return unpaired(); }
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

module.exports = { run, layout, viewOf };
// end ww-widget
