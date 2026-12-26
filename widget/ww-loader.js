// WW widget. Paste this into Scriptable once; it fetches everything else, so it never needs changing.
const HOME = 'HOME_ADDRESS';
const files = FileManager.local(), folder = files.joinPath(files.libraryDirectory(), 'ww');
if (!files.fileExists(folder)) files.createDirectory(folder, true);
const kept = files.joinPath(folder, 'widget.js');
const start = async code => { const m = { exports: {} }; new Function('module', code)(m); return await m.exports.run({ home: HOME, folder }); };

let widget = null;
try {
  const r = new Request(HOME + 'widget/ww-widget.js');
  r.timeoutInterval = 10;
  const code = await r.loadString();
  if (r.response.statusCode === 200 && code.startsWith('// ww-widget') && code.trimEnd().endsWith('// end ww-widget')) {
    widget = await start(code);
    files.writeString(kept, code); // only code that has just worked is kept
  }
} catch (e) { /* no connection, or a bad update: use the last one that worked */ }
if (!widget && files.fileExists(kept)) try { widget = await start(files.readString(kept)); } catch (e) { /* below */ }
if (!widget) { widget = new ListWidget(); widget.addText('WW'); widget.addText('Fresh news when your phone next checks'); }

if (config.runsInWidget) Script.setWidget(widget); else await widget.presentSmall();
Script.complete();
