// Turns the source into plain files for a web server. "npm run build" writes to dist/.
import { build as bundle } from 'esbuild';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_THEME = 'storybook', FIRST = 'travels';

/** The order they are offered in. A phone that has never picked one gets FIRST. The simple drawings are never offered: they stand in when no painted picture can be shown. */
const ORDER = ['travels', 'meadow', 'village', 'crystal', 'garden', 'hearth', 'cove', 'rainbow', 'storybook', 'harbour'], place = id => (ORDER.indexOf(id) + 1 || 99);
/** A theme may leave files out and borrow them from the theme it "extends". Nothing is copied: the theme lists the files it has, and the rest are fetched from the other one. */
export async function assembleThemes(out) {
  const ids = (await readdir(path.join(here, 'themes'))).filter(d => existsSync(path.join(here, 'themes', d, 'theme.json')));
  ids.sort((a, b) => place(a) - place(b) || a.localeCompare(b));
  const list = [], infos = {};
  for (const id of ids) {
    const read = async x => JSON.parse(await readFile(path.join(here, 'themes', x, 'theme.json'), 'utf8'));
    let info = await read(id); const own = await filesIn(path.join(here, 'themes', id)), to = path.join(out, 'themes', id);
    await cp(path.join(here, 'themes', id), to, { recursive: true });
    if (info.extends) {
      info = { ...await read(info.extends), simple: undefined, ...info, own: own.filter(f => !/^theme\./.test(f)) };
      await writeFile(path.join(to, 'theme.css'), (await readFile(path.join(to, 'theme.css'), 'utf8')).replace(/url\("([^"]+)"\)/g, (all, f) => (own.includes(f) ? all : `url("../${info.extends}/${f}")`)));
    }
    await writeFile(path.join(to, 'theme.json'), JSON.stringify(info));
    const first = `scenes/${info.scenes[0].id}-`;
    list.push({ id, name: info.name, about: info.about, ...(id === FIRST && { first: true }), ...(info.simple && { simple: true }), picture: `themes/${!info.extends || own.includes(`${first}day.svg`) ? id : info.extends}/${first}` }); infos[id] = info;
  }
  await writeFile(path.join(out, 'themes/themes.json'), JSON.stringify(list));
  return infos;
}

async function filesIn(dir, base = dir) {
  const out = [];
  for (const f of await readdir(dir, { withFileTypes: true }))
    out.push(...(f.isDirectory() ? await filesIn(path.join(dir, f.name), base) : [path.relative(base, path.join(dir, f.name)).replaceAll('\\', '/')]));
  return out;
}

/** built: when this version was published, shown under Settings. Left out of test copies, so the same source always gives the same files. */
export async function build({ out = path.join(here, 'dist'), plugins = [], built = '' } = {}) {
  await rm(out, { recursive: true, force: true });
  await mkdir(path.join(out, 'widget'), { recursive: true });
  const themes = await assembleThemes(out), t = themes[DEFAULT_THEME];
  const common = { bundle: true, minify: true, format: 'esm', target: ['es2022', 'safari17'], logLevel: 'warning', plugins };
  await bundle({ ...common, entryPoints: [path.join(here, 'src/app/main.ts')], outfile: path.join(out, 'app.js'), define: { BUILT: JSON.stringify(built) } });
  await bundle({ ...common, plugins: [], entryPoints: [path.join(here, 'src/app/layout.css')], outfile: path.join(out, 'app.css') });

  const page = (await readFile(path.join(here, 'index.html'), 'utf8'))
    .replaceAll('{{theme}}', DEFAULT_THEME).replace('{{light}}', t.browserColour.light).replace('{{dark}}', t.browserColour.dark);
  await writeFile(path.join(out, 'index.html'), page);
  await writeFile(path.join(out, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
  await writeFile(path.join(out, '.nojekyll'), '');
  await writeFile(path.join(out, 'manifest.webmanifest'), JSON.stringify({
    name: 'WW', short_name: 'WW', start_url: './', scope: './', id: './', display: 'standalone', orientation: 'portrait', lang: 'en-AU',
    background_color: t.browserColour.light, theme_color: t.browserColour.light,
    icons: [
      { src: `themes/${DEFAULT_THEME}/icon-192.png`, sizes: '192x192', type: 'image/png' },
      { src: `themes/${DEFAULT_THEME}/icon-512.png`, sizes: '512x512', type: 'image/png' },
      { src: `themes/${DEFAULT_THEME}/icon-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }));
  const widget = path.join(here, 'widget/ww-widget.js');
  if (existsSync(widget))
    await writeFile(path.join(out, 'widget/ww-widget.js'), (await readFile(widget, 'utf8')).replace('/*THEME*/ null', JSON.stringify(t.widget))
      .replace('/*RULES*/ null', JSON.stringify(await readFile(path.join(here, 'src/settings.json'), 'utf8').then(s => { const { guessType, ownCalendar, scenes } = JSON.parse(s); return { guessType, poses: scenes.poses, ...ownCalendar }; }))));

  for (const f of ['ww-loader.js', 'setup.js', 'index.html']) await writeFile(path.join(out, 'widget', f), (await readFile(path.join(here, 'widget', f), 'utf8')).replaceAll('{{theme}}', DEFAULT_THEME));

  const files = (await filesIn(out)).filter(f => !/^widget\/|OFL-|png\/.*png$|\.nojekyll|robots/.test(f)).sort();
  const hash = createHash('sha256');
  for (const f of files) hash.update(f).update(await readFile(path.join(out, f)));
  await bundle({ ...common, plugins: [], format: 'iife', entryPoints: [path.join(here, 'src/app/sw.ts')], outfile: path.join(out, 'sw.js'),
    define: { VERSION: JSON.stringify(hash.digest('hex').slice(0, 12)), FILES: JSON.stringify(['./', ...files.filter(f => f !== 'index.html' && (!/\/pair\//.test(f) || /\/pair\/standing-tied-mixed-/.test(f)))]) } }); // the other ways to draw the two of them are kept once they are used
  return files.length;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) console.log(`built ${await build()} files into dist/`);
