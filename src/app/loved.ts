// What this phone keeps about the pictures at the top: the ones with a heart, and which have been up here. It stays on this phone and is never sent.
import type { ScenePhoto, Snapshot } from '../core/types.ts';
import { onPair, recall, save } from './state.ts';

/** On the first day there is nothing to go by, so the last few that were added count as new. */
const LATELY = 19;
const list = (key: string): string[] | null => { const x = recall<unknown>(key); return Array.isArray(x) ? x.filter((i): i is string => typeof i === 'string') : null; };

export const loved = (): string[] => list('loved') ?? [];
/** Gives a picture a heart, or takes it back. true: it has one now. */
export function love(id: string): boolean { const all = loved(), on = !all.includes(id); save('loved', on ? [id, ...all] : all.filter(x => x !== id)); return on; }

/** Whether only the ones with a heart take turns at the top. It rests while there are none. */
export const onlyLoved = (): boolean => !!recall<boolean>('only') && loved().length > 0;
export const setOnly = (on: boolean): void => save('only', on || null);

const met = (s: Snapshot): Set<string> => { let all = list('met'); if (!all) save('met', all = s.scenes.photos.slice(LATELY).map(p => p.id)); return new Set(all); };
/** The ones that haven't been up on this phone, latest first. */
export function unmet(s: Snapshot): ScenePhoto[] { const seen = met(s), off = new Set(s.scenes.off); return s.scenes.photos.filter(p => !seen.has(p.id) && !off.has(p.id)); }
/** It has been up, so it isn't new any more. */
export function meet(s: Snapshot, id: string): void {
  const seen = met(s); if (seen.has(id) || !s.scenes.photos.some(p => p.id === id)) return;
  save('met', s.scenes.photos.filter(p => p.id === id || seen.has(p.id)).map(p => p.id));
}
onPair.push(() => { for (const k of ['loved', 'only', 'met']) save(k, null); });
