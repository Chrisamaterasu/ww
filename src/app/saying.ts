// Picks a few gold words for the picture at the top. A picture can bring its own; otherwise they come from sayings.ts, to suit what is on it.
import type { Snapshot } from '../core/types.ts';
import { scramble, TRIPS } from '../core/scene.ts';
import { onNow } from './backdrop.ts';
import { LOOKS, TIMES } from './sayings.ts';
import { theme } from './theme.ts';

/** The words for the picture that is on now. The same all the while it is up. */
export function saying(s: Snapshot): { words: string; means?: string } {
  const { photo, id, light, turn } = onNow(s);
  if (photo?.words) return { words: photo.words, ...(photo.means && { means: photo.means }) };
  const list = [...LOOKS[photo ? photo.set?.look ?? TRIPS : theme.id] ?? [], ...TIMES[light]], [words, means] = list[scramble(`${id} ${turn}`) % list.length]!.split(' = ');
  return { words: words!, ...(means && { means }) };
}
