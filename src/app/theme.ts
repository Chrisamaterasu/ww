// Loads a theme folder. Nothing here knows what any theme looks like.
import { labelsZh, type Labels } from '../core/words.ts';
import type { Light } from '../core/types.ts';
import type { LookName } from '../core/types.ts';
import { current, recall, save } from './state.ts';
import { html, type Safe } from './html.ts';

interface Theme { name: string; about?: string; labels: Labels; scenes: { id: string; name: string }[]; skies: Record<Light, string>; stickers: { id: string; label: string; in?: string }[]; browserColour: { light: string; dark: string }; extends?: string; own?: string[] }
export const theme = { id: '', name: '', labels: {} as Labels, stickers: [] as Theme['stickers'], scenes: [] as Theme['scenes'], skies: {} as Theme['skies'], all: [] as { id: string; name: string; about?: string; first?: boolean; simple?: true; picture: string }[], extends: undefined as string | undefined, own: undefined as string[] | undefined, browserColour: { light: '', dark: '' } };
/** Where one of the theme's files is. What it doesn't have itself comes from the theme it builds on. */
export const at = (file: string, t: Pick<Theme, 'extends' | 'own'> = theme, id = theme.id) => `themes/${t.extends && !t.own?.includes(file) ? t.extends : id}/${file}`;

export async function loadTheme(id?: string): Promise<void> {
  if (!theme.all.length) theme.all = await (await fetch('themes/themes.json')).json();
  const wanted = id ?? recall<string>('theme') ?? '';
  const pick = theme.all.find(t => t.id === wanted && !t.simple) ?? theme.all.find(t => t.first)!; // one of the simple ones picked long ago gives way to the painted pictures
  const base = `themes/${pick.id}/`;
  const info = await (await fetch(`${base}theme.json`)).json() as Theme;
  const [symbols] = await Promise.all([
    fetch(at('symbols.svg', info, pick.id)).then(r => r.text()),
    new Promise<void>(done => {
      const sheet = document.querySelector<HTMLLinkElement>('#theme')!;
      if (sheet.getAttribute('href') === `${base}theme.css`) return done();
      sheet.onload = sheet.onerror = () => done();
      sheet.href = `${base}theme.css`;
    }),
  ]);
  document.querySelector('#symbols')!.innerHTML = symbols;
  for (const mode of ['light', 'dark'] as const)
    document.querySelector(`meta[name="theme-color"][media*="${mode}"]`)?.setAttribute('content', info.browserColour[mode]);
  Object.assign(theme, { extends: undefined, own: undefined, ...info, labels: info.labels ?? {}, id: pick.id });
  if (id) { save('theme', id); save('swiped', null); picked = Date.now(); }
}
/** What a look is called on this phone, and a few words about it. */
export const lookName = (id: string): LookName => ({ name: id, ...theme.all.find(t => t.id === id), ...current()?.looks?.[id] });
/** Whether trips and photos come in between a look's own pictures. On until someone picks a look, and after that only if they ask for it. */
export const mixing = (): boolean => recall<boolean>('mix') ?? !recall<string>('theme');
let picked = 0;
/** For a while after picking a look, only its own pictures show, so there is no doubt about what was picked. */
export const justPicked = (): boolean => Date.now() - picked < 10 * 60_000;

export const icon = (id: string): Safe => html`<svg class="icon" aria-hidden="true"><use href="#${id}"/></svg>`;
export const sticker = (id: string, spoken = false): Safe => {
  const s = theme.stickers.find(x => x.id === id);
  return s ? html`<img class="sticker" src="${at(`stickers/${id}.svg`)}" alt="${spoken ? s.label : ''}" width="120" height="120" draggable="false">` : html``;
};
/** What kinds of plan are called, in the language this person reads. */
export const inChinese = () => current()?.prefs.reads === 'zh';
export const labels = (): Labels => (inChinese() ? labelsZh : theme.labels);
