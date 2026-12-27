// Runs the real loader and widget code against a small stand-in for Scriptable.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const here = new URL('../', import.meta.url), text = (f: string) => readFileSync(new URL(f, here), 'utf8');
const HOME = 'https://example.test/ww/', loader = text('widget/ww-loader.js').replace('HOME_ADDRESS', HOME), theme = JSON.parse(text('themes/storybook/theme.json')).widget;
const settings = JSON.parse(text('src/settings.json')), RULES = { guessType: settings.guessType, poses: settings.scenes.poses, ...settings.ownCalendar };
const good = text('widget/ww-widget.js').replace('/*THEME*/ null', JSON.stringify(theme)).replace('/*RULES*/ null', JSON.stringify(RULES)), CODE = 'WW1.' + Buffer.from('https://script.google.com/macros/s/abc/exec|' + 'k'.repeat(64)).toString('base64url');
const NEWS = { v: 1, name: 'Kit', today: '2026-06-17', level: 'Busy', kind: 'busy', line: 'Out and about', feeling: 'Tough day, need space', sticker: 'drizzle' };

class Phone {
  files = new Map<string, unknown>(); keys = new Map<string, string>([['ww.pairing', CODE]]); site: string | null = good; status = 200; reply: unknown = { ok: true, widget: NEWS }; now = Date.parse('2026-06-17T17:42:00+10:00');
  asked: { url: string; body?: string }[] = []; typed: string[] = []; told: string[] = [];
  /** Buttons pressed, in order, on the calendar questions; then what those questions said. */
  taps: number[] = []; said: string[] = []; clip: string | null = ''; filled: string[] = []; diary: unknown[] | null = [];
  async run(where: 'widget' | 'app' = 'widget'): Promise<string> {
    const phone = this, words: string[] = []; let shown: any = null;
    class Box { setPadding() {} centerAlignContent() {} bottomAlignContent() {} addSpacer() {} addStack() { return new Box(); } addText(t: string) { words.push(t); return {}; } addImage() { words.push('[picture]'); return {}; } presentSmall() { shown = this; } }
    class Req { url: string; body?: string; response = { statusCode: 200 }; constructor(url: string) { this.url = url; }
      go() { phone.asked.push({ url: this.url, body: this.body }); }
      async loadString() { this.go(); if (phone.site === null) throw new Error('offline'); this.response.statusCode = phone.status; return phone.site; }
      async loadJSON() { this.go(); if (phone.reply === null) throw new Error('offline'); return phone.reply; }
      async loadImage() { this.go(); if (phone.site === null) throw new Error('offline'); return 'image'; } }
    const f = { libraryDirectory: () => '/lib', joinPath: (a: string, b: string) => `${a}/${b}`, fileExists: (p: string) => phone.files.has(p), createDirectory: (p: string) => phone.files.set(p, 1), readString: (p: string) => phone.files.get(p), writeString: (p: string, s: string) => phone.files.set(p, s), writeImage: (p: string, i: unknown) => phone.files.set(p, i), readImage: (p: string) => phone.files.get(p), remove: (p: string) => phone.files.delete(p) };
    class D extends Date { constructor(...a: any[]) { super(...(a.length ? a : [phone.now]) as [number]); } static override now() { return phone.now; } }
    class Alert { title = ''; message = ''; field = false; addTextField(_: string, text = '') { this.field = true; phone.filled.push(text); } addAction() {} addCancelAction() {} async presentAlert() { if (this.field) { phone.told.push(this.message); return phone.typed.length ? 0 : -1; } phone.said.push(`${this.title}\n${this.message}`); return phone.taps.shift() ?? -1; } textFieldValue() { return this.value ??= phone.typed.shift() ?? ''; } value?: string; }
    const world = vm.createContext({ Pasteboard: { pasteString: () => { if (phone.clip === null) throw new Error('not allowed'); return phone.clip; } }, FileManager: { local: () => f }, Request: Req, ListWidget: Box, LinearGradient: class {}, Size: class {}, Color: Object.assign(class {}, { dynamic: () => ({}) }), Font: new Proxy({}, { get: () => () => ({}) }), Date: D, Alert, Calendar: { forEvents: async () => [] }, CalendarEvent: { between: async () => { if (!phone.diary) throw new Error('not allowed'); return phone.diary; } },
      Keychain: { contains: (k: string) => phone.keys.has(k), get: (k: string) => phone.keys.get(k), set: (k: string, v: string) => phone.keys.set(k, v), remove: (k: string) => phone.keys.delete(k) },
      Data: { fromBase64String: (s: string) => ({ toRawString: () => Buffer.from(s, 'base64').toString() }) }, config: { runsInWidget: where === 'widget', runsInApp: where === 'app', widgetFamily: where === 'widget' ? 'small' : null }, Script: { setWidget: (w: unknown) => { shown = w; }, complete() {} } });
    await vm.runInContext(`(async () => {${loader}\n})()`, world); // Scriptable allows await at the top level
    assert.ok(shown, 'something is always shown'); return words.join(' | ');
  }
}

test('the widget shows the other person, how they feel, one line and the time', async () => {
  const p = new Phone(), out = await p.run(); for (const w of ['Kit', 'Busy', '[picture]', 'Tough day, need space', 'Out and about', 'Updated 5:42 pm']) assert.ok(out.includes(w), w);
  assert.ok(p.asked.every(a => !a.url.includes('kkkk') && !a.url.includes('WW1'))); assert.ok(![...p.files.values()].some(v => String(v).includes('kkkk')), 'the key stays in the Keychain');
});
test("with no feeling set, the two W's stand in for it, awake or asleep, dressed up on the day", async () => {
  const p = new Phone(), asked = () => p.asked.map(a => a.url).filter(u => u.endsWith('.png')).map(u => u.slice(HOME.length)); await p.run(); assert.deepEqual(asked(), ['themes/storybook/stickers/png/drizzle.png']);
  const { feeling, sticker, ...calm } = NEWS; for (const [at, party, pose] of [['17:42', false, 'dusk'], ['23:10', true, 'night'], ['11:00', true, 'party'], ['03:00', false, 'night'], ['06:00', false, 'dawn']] as const) {
    const q = new Phone(); q.now = Date.parse(`2026-06-17T${at}:00+10:00`); q.reply = { ok: true, widget: { ...calm, couple: 'round-short-green', ...(party && { party }) } }; const out = await q.run(); assert.match(out, /Kit.*Out and about.*Updated.*\[picture\]/, at); assert.ok(q.asked.some(a => a.url === `${HOME}themes/storybook/pair/png/round-short-green-${pose}.png`), `${at} ${pose}`);
    const before = q.asked.length; await q.run(); assert.ok(!q.asked.slice(before).some(a => a.url.endsWith('.png')), 'fetched once'); q.site = null; q.reply = null; assert.match(await q.run(), /\[picture\]/, 'and there with no connection');
  }
});
test('no connection at all: the last code and the last news', async () => {
  const p = new Phone(); await p.run(); p.site = null; p.reply = null; p.now += 3_600_000; const out = await p.run(); assert.match(out, /Kit.*Updated 5:42 pm/);
  p.now += 86_400_000; const later = await p.run(); assert.match(later, /Kit.*Fresh news when your phone next checks/); assert.doesNotMatch(later, /Tough|Busy/, "yesterday's feelings are not shown as today's");
});
test('a saved copy that was only half written is replaced, not tripped over', async () => {
  for (const broken of ['{"data":{"name":"Ki', '', 'null', '7', '{"data":null}', '{"data":{"name":"Kit"}}']) {
    const p = new Phone(); p.files.set('/lib/ww/last.json', broken); p.reply = null; assert.match(await p.run(), /WW.*Fresh news/, broken); assert.match(await p.run('app'), /WW.*Fresh news/, broken);
    p.reply = { ok: true, widget: NEWS }; assert.match(await p.run(), /Kit.*Tough day/, broken); p.reply = null; assert.match(await p.run(), /Kit.*Tough day/, broken);
  }
});
test('the widget draws the two of them the way they were chosen in the app, and never fetches a strange file name', async () => {
  const { feeling, sticker, ...calm } = NEWS; for (const [couple, file] of [['letters-tied-green', 'letters-tied-green'], [undefined, 'standing-tied-mixed'], ['../../x', 'standing-tied-mixed']] as const) {
    const q = new Phone(); q.now = Date.parse('2026-06-17T11:00:00+10:00'); q.reply = { ok: true, widget: { ...calm, ...(couple && { couple }) } }; await q.run(); assert.ok(q.asked.some(a => a.url === `${HOME}themes/storybook/pair/png/${file}-day.png`), String(couple)); assert.ok(!q.asked.some(a => a.url.includes('..')));
  }
});
test('a bad update is ignored, not kept, and never seen', async () => {
  const p = new Phone(); await p.run(); const kept = p.files.get('/lib/ww/widget.js');
  for (const [bad, status] of [['<html>Not found</html>', 404], [good.slice(0, 900), 200], ['// ww-widget\nthrow new Error("x")\n// end ww-widget', 200], ['// ww-widget\nmodule.exports = { run: () => { throw 1 } }\n// end ww-widget', 200], [good, 500]] as const) {
    p.site = bad; p.status = status; assert.match(await p.run(), /Kit.*Tough day/); assert.equal(p.files.get('/lib/ww/widget.js'), kept);
  }
  p.status = 200; p.site = good.replace('Updated ${time}', 'As of ${time}'); assert.match(await p.run(), /As of 5:42/); assert.notEqual(p.files.get('/lib/ww/widget.js'), kept);
});
test('first run with no connection, and a busy back end, still show something calm', async () => {
  const p = new Phone(); p.site = null; p.reply = null; assert.match(await p.run(), /WW.*Fresh news/); p.site = good; p.reply = { ok: false, error: 'busy' }; assert.match(await p.run(), /WW.*Fresh news/);
});
test('pairing happens once inside Scriptable, and a replaced key forgets everything', async () => {
  const p = new Phone(); p.keys.clear(); assert.match(await p.run(), /run WW once to pair/); p.typed = ['nonsense']; assert.match(await p.run('app'), /to pair/); assert.equal(p.keys.size, 0); assert.match(p.told[1]!, /doesn't look like a whole pairing code/, 'it says so, and asks again');
  p.typed = ['const code = 1', ` ${CODE}\n`]; assert.match(await p.run('app'), /Kit/); assert.equal(p.keys.get('ww.pairing'), CODE); assert.equal(p.said.length, 1, 'the calendar is asked about straight after pairing, and only that'); assert.match(p.said[0]!, /^Your calendar\n/);
  // A code copied in WW is filled in already. Anything else on the clipboard is not.
  const q = new Phone(); q.keys.clear(); q.clip = `${CODE}\n`; q.typed = [CODE]; await q.run('app'); assert.deepEqual(q.filled, [CODE]); const z = new Phone(); z.keys.clear(); z.clip = 'my shopping list'; await z.run('app'); assert.deepEqual(z.filled, ['']); const n = new Phone(); n.keys.clear(); n.clip = null; await n.run('app'); assert.deepEqual(n.filled, ['']);
  p.reply = { ok: false, error: 'key' }; const out = await p.run(); assert.match(out, /to pair/); assert.doesNotMatch(out, /Kit/); assert.equal(p.keys.size, 0); assert.ok(!p.files.has('/lib/ww/last.json'));
});

// ---- the phone's own calendar

const { plansFrom, typedTime } = (() => { const m: any = { exports: {} }; new Function('module', good)(m); return m.exports; })();
const own = { isSubscribed: false, allowsContentModifications: true };
const event = (title: string, from: string, to = from, extra = {}) => { const isAllDay = from.length === 10; return { identifier: `id-${title}`, title, isAllDay, startDate: new Date(isAllDay ? `${from}T00:00:00` : `${from}:00+10:00`), endDate: new Date(isAllDay ? `${to}T23:59:59` : `${to}:00+10:00`), calendar: own, get location() { throw new Error('places are never read'); }, get notes() { throw new Error('notes are never read'); }, ...extra }; };

test('times typed in a title are read in both languages, and unclear ones are not guessed', () => {
  for (const [title, at, end] of [['6:30pm Jo and Sam', '18:30'], ['11am', '11:00'], ['Haircut 12.15 p.m.', '12:15'], ['12am', '00:00'], ['3-4pm piano', '15:00', '16:00'], ['11-1pm market', '11:00', '13:00'], ['9am to 10:30am', '09:00', '10:30'], ['2点半看医生', '14:30'], ['下午3点琴课', '15:00'], ['晚上8点15分', '20:15'], ['早上9点', '09:00'], ['中午12点吃饭', '12:00'], ['两点', '14:00'], ['上午十一点', '11:00'], ['13:15 train', '13:15'], ['19点', '19:00']] as const) {
    const t = typedTime(title); assert.deepEqual([t?.at, t?.end], [at, end], title);
  }
  for (const title of ['8点 online class', '买一点水果', '点心', 'Room 12', '7:30 something', '晚上12点', 'Flat 3a', '25点', 'Team 4 party', '13pm']) assert.equal(typedTime(title), null, title);
});
test('a celebration is a plan, buying the cake is a to-do, and everyday Chinese words find their kind', () => {
  const kind = (title: string) => plansFrom([event(title, '2026-06-18T18:00', '2026-06-18T19:00')], true).plans[0]?.type ?? 'stays';
  for (const [title, want] of [['给妈妈过生日', 'social'], ['给朋友接风', 'other'], ['买生日蛋糕', 'stays'], ['给老师发邮件', 'stays'], ['吃火锅', 'social'], ['接孩子放学', 'driving'], ['普拉提', 'exercise'], ['看牙医', 'appointment'], ['Yum cha', 'social'], ["Jo's birthday", 'social']] as const) assert.equal(kind(title), want, title);
});
test('only plans leave the phone: no to-dos, holidays, places or notes', () => {
  const diary = [event('Dentist', '2026-06-18T10:30', '2026-06-18T11:00'), event('4点琴课', '2026-06-19'), event('买牛奶', '2026-06-18'), event('Call the plumber', '2026-06-18T09:00'), event('Buy socks 3pm', '2026-06-18'), event('Something vague', '2026-06-18'), event('Holiday', '2026-06-18', '2026-06-18', { calendar: { isSubscribed: true, allowsContentModifications: false } }), event('Birthday', '2026-06-18', '2026-06-18', { calendar: { isSubscribed: false, allowsContentModifications: false } }), event('Camp', '2026-06-20', '2026-06-22'), event('Night train', '2026-06-20T22:00', '2026-06-21T06:00')];
  const quiet = plansFrom(diary, false), full = plansFrom(diary, true);
  assert.equal(quiet.left, 4); assert.doesNotMatch(JSON.stringify(quiet.plans), /title|Dentist|琴|Camp|train/i, 'without titles, no words from the calendar at all');
  assert.deepEqual(quiet.plans.map(({ id, ...p }: any) => p), [
    { type: 'other', allDay: false, startDate: '2026-06-18', endDate: '2026-06-18', start: '10:30', end: '11:00' }, { type: 'other', allDay: false, startDate: '2026-06-19', endDate: '2026-06-19', start: '16:00' },
    { type: 'other', allDay: true, startDate: '2026-06-20', endDate: '2026-06-22' }, { type: 'other', allDay: false, startDate: '2026-06-20', endDate: '2026-06-21', start: '22:00', end: '06:00' }]);
  assert.deepEqual(full.plans.slice(0, 2).map((p: any) => p.type), ['appointment', 'kids']); assert.deepEqual(full.plans.map((p: any) => p.title), ['Dentist', '琴课', 'Camp', 'Night train']);
  assert.ok(full.plans.every((p: any) => /^[a-z0-9]{1,16}@\d{4}-\d\d-\d\d$/.test(p.id))); assert.deepEqual(plansFrom([event('Gym', '2026-06-18T09:00', '2026-06-18T10:00'), event('Gym', '2026-06-25T09:00', '2026-06-25T10:00')], false).plans.map((p: any) => p.id.split('@')[0]).filter((x: string, i: number, all: string[]) => all.indexOf(x) === i).length, 1, 'repeats share a name');
});
test('the calendar is not touched until its owner says so, sees what would be sent, and can stop', async () => {
  const p = new Phone(), last = () => JSON.parse(p.asked.filter(a => a.body).at(-1)!.body!); p.diary = null; await p.run(); assert.ok(!('calendar' in last())); assert.equal(p.said.length, 0, 'the widget itself never asks');
  p.taps = [-1]; await p.run('app'); assert.match(p.said[0]!, /Nothing is shared unless you choose/); assert.ok(!('calendar' in last()));
  p.taps = [0]; await p.run('app'); assert.match(p.said.at(-1)!, /can't see your calendar/); assert.ok(!('calendar' in last()));
  p.diary = [event('Dentist', '2026-06-18T10:30', '2026-06-18T11:00'), event('Buy milk', '2026-06-18')];
  p.taps = [0, -1]; await p.run('app'); assert.match(p.said.at(-1)!, /Kit would see\nThu 18\/6, 10:30 am: Something on\n\n1 to-do or plan without a clear time stay/); assert.ok(!('calendar' in last()), 'looking is not agreeing');
  p.taps = [0, 0]; await p.run('app'); assert.match(p.said.at(-1)!, /^Your calendar is in\n1 plan went across/); const once = last().start; assert.match(once, /^[a-z0-9]{8,40}$/); assert.equal(last().calendar.length, 1); assert.doesNotMatch(JSON.stringify(last()), /Dentist/);
  await p.run(); assert.equal(last().start, undefined); assert.equal(last().calendar[0].start, '10:30', 'then it keeps itself up to date');
  p.taps = [1, 0]; await p.run('app'); assert.match(p.said.at(-2)!, /10:30 am: Dentist/); assert.equal(last().calendar[0].title, 'Dentist'); assert.notEqual(last().start, once, 'a new name each time');
  p.diary = Array.from({ length: 9 }, (_, i) => event(`Dentist ${i}`, `2026-06-${10 + i}T10:30`, `2026-06-${10 + i}T11:00`)); p.taps = [1, 0]; await p.run('app'); assert.deepEqual(last().calendar.map((x: any) => p.said.at(-2)!.includes(x.title)), Array(last().calendar.length).fill(true), 'every one that is sent was on the list');
  p.reply = null; p.taps = [2]; await p.run('app'); assert.equal(last().calendar, null); assert.match(p.said.at(-1)!, /^Nearly there/); await p.run(); assert.equal(last().calendar, null, 'a stop without a connection is sent again'); p.reply = { ok: true, widget: NEWS }; await p.run(); await p.run(); assert.ok(!('calendar' in last()));
  p.taps = [0, 0]; await p.run('app'); p.reply = { ok: true, widget: NEWS, stopped: true }; await p.run(); p.reply = { ok: true, widget: NEWS }; await p.run(); assert.ok(!('calendar' in last()), 'stopped from the app');
});

test('times are read from titles only when they can mean one thing', () => {
  const at = (t: string) => { const x = typedTime(t); return x ? x.at + (x.end ? `-${x.end}` : '') : ''; };
  for (const [title, want] of Object.entries({
    '下午3点半': '15:30', '晚上七点': '19:00', '3-4pm': '15:00-16:00', '10:30 a.m.': '10:30', '早上9点到11点': '09:00-11:00', 'Flight QF93 22:15': '22:15', '上午10-12点开会': '10:00-12:00', '下午2-5点': '14:00-17:00', '下午1到3点': '13:00-15:00',
    '凌晨2点到机场': '02:00', '早晨6点跑步': '06:00', '早6点飞机': '06:00', '晚上七点四十': '19:40', '下午3点三刻': '15:45', '5：10pm 看牙': '17:10', '5:30 till 7pm': '17:30-19:00', 'Plumber between 2 and 4pm': '', '11-1pm lunch': '11:00-13:00', '0点30分起飞': '00:30',
    '午夜12点跨年': '', '凌晨12点': '', '5点半去机场': '', '6点起床': '', 'Work until 5pm': '', '周三点心': '', 'Room 3': '', '30th birthday': '', 'Lunch 12.30': '', '9:30 dentist': '', 'Year 5 assembly 9am': '09:00', '0412 345 678': '', 'Home by 6pm': '',
  })) assert.equal(at(title), want, title);
  for (const t of ['Term 4 - 9am start', 'Dentist 10/12 - 9am', 'Dinner for 2 - 7.30pm']) assert.ok(['', '09:00', '19:30'].includes(at(t)), `${t}: ${at(t)}`);
  const day = (t: string, to?: string) => plansFrom([event(t, '2026-06-18', to)], true).plans[0]; assert.deepEqual([day('看牙3pm').title, day('晚餐7pm').title, day('开会2-3pm').title], ['看牙', '晚餐', '开会']);
  const trip = day('Sydney trip, flight 7am', '2026-06-20'); assert.deepEqual([trip.allDay, trip.endDate, trip.title], [true, '2026-06-20', 'Sydney trip, flight 7am'], 'a time in a trip is not the whole trip');
  assert.equal(day('Contact lens fitting 2pm').type, 'other'); assert.equal(day('Dinner with Mum 6pm').type, 'social'); assert.equal(day('Pick up Mum 6pm').type, 'driving');
});
