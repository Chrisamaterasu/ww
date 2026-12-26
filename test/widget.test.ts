// Runs the real loader and widget code against a small stand-in for Scriptable.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const here = new URL('../', import.meta.url), text = (f: string) => readFileSync(new URL(f, here), 'utf8');
const HOME = 'https://example.test/ww/', loader = text('widget/ww-loader.js').replace('HOME_ADDRESS', HOME), theme = JSON.parse(text('themes/storybook/theme.json')).widget;
const good = text('widget/ww-widget.js').replace('/*THEME*/ null', JSON.stringify(theme)), CODE = 'WW1.' + Buffer.from('https://script.google.com/macros/s/abc/exec|' + 'k'.repeat(64)).toString('base64url');
const NEWS = { v: 1, name: 'Kit', today: '2026-06-17', level: 'Busy', kind: 'busy', line: 'Out and about', feeling: 'Tough day, need space', sticker: 'drizzle' };

class Phone {
  files = new Map<string, unknown>(); keys = new Map<string, string>([['ww.pairing', CODE]]); site: string | null = good; status = 200; reply: unknown = { ok: true, widget: NEWS }; now = Date.parse('2026-06-17T17:42:00+10:00');
  asked: { url: string; body?: string }[] = []; typed: string | null = null;
  async run(where: 'widget' | 'app' = 'widget'): Promise<string> {
    const phone = this, words: string[] = []; let shown: any = null;
    class Box { setPadding() {} centerAlignContent() {} addSpacer() {} addStack() { return new Box(); } addText(t: string) { words.push(t); return {}; } addImage() { words.push('[picture]'); return {}; } presentSmall() { shown = this; } }
    class Req { url: string; body?: string; response = { statusCode: 200 }; constructor(url: string) { this.url = url; }
      go() { phone.asked.push({ url: this.url, body: this.body }); }
      async loadString() { this.go(); if (phone.site === null) throw new Error('offline'); this.response.statusCode = phone.status; return phone.site; }
      async loadJSON() { this.go(); if (phone.reply === null) throw new Error('offline'); return phone.reply; }
      async loadImage() { this.go(); if (phone.site === null) throw new Error('offline'); return 'image'; } }
    const f = { libraryDirectory: () => '/lib', joinPath: (a: string, b: string) => `${a}/${b}`, fileExists: (p: string) => phone.files.has(p), createDirectory: (p: string) => phone.files.set(p, 1), readString: (p: string) => phone.files.get(p), writeString: (p: string, s: string) => phone.files.set(p, s), writeImage: (p: string, i: unknown) => phone.files.set(p, i), readImage: (p: string) => phone.files.get(p), remove: (p: string) => phone.files.delete(p) };
    class D extends Date { constructor(...a: any[]) { super(...(a.length ? a : [phone.now]) as [number]); } static override now() { return phone.now; } }
    class Alert { addTextField() {} addAction() {} addCancelAction() {} async presentAlert() { return phone.typed ? 0 : -1; } textFieldValue() { return phone.typed; } }
    const world = vm.createContext({ FileManager: { local: () => f }, Request: Req, ListWidget: Box, LinearGradient: class {}, Size: class {}, Color: Object.assign(class {}, { dynamic: () => ({}) }), Font: new Proxy({}, { get: () => () => ({}) }), Date: D, Alert,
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
test('no connection at all: the last code and the last news', async () => {
  const p = new Phone(); await p.run(); p.site = null; p.reply = null; p.now += 3_600_000; const out = await p.run(); assert.match(out, /Kit.*Updated 5:42 pm/);
  p.now += 86_400_000; const later = await p.run(); assert.match(later, /Kit.*Fresh news when your phone next checks/); assert.doesNotMatch(later, /Tough|Busy/, "yesterday's feelings are not shown as today's");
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
  const p = new Phone(); p.keys.clear(); assert.match(await p.run(), /run WW once to pair/); p.typed = 'nonsense'; assert.match(await p.run('app'), /to pair/); assert.equal(p.keys.size, 0);
  p.typed = ` ${CODE}\n`; assert.match(await p.run('app'), /Kit/); assert.equal(p.keys.get('ww.pairing'), CODE);
  p.reply = { ok: false, error: 'key' }; const out = await p.run(); assert.match(out, /to pair/); assert.doesNotMatch(out, /Kit/); assert.equal(p.keys.size, 0); assert.ok(!p.files.has('/lib/ww/last.json'));
});
