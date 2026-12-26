// What the app knows right now, and the only place it is kept on the phone.
import type { Reply, Request, Snapshot } from '../core/types.ts';
import { melbourne } from '../core/dates.ts';
import { ask, type Link } from './api.ts';

const load = <T>(key: string): T | null => { try { return JSON.parse(localStorage.getItem(`ww.${key}`) ?? 'null'); } catch { return null; } };
export const save = (key: string, value: unknown) => {
  try { if (value == null) localStorage.removeItem(`ww.${key}`); else localStorage.setItem(`ww.${key}`, JSON.stringify(value)); } catch { /* storage full or blocked: carry on without */ }
};
export const recall = load;

/** A copy saved by an older version of the app is ignored; a fresh one follows straight away. */
const saved = load<{ state: Snapshot; at: number }>('last');
export const app = {
  link: load<Link>('link'),
  last: saved?.state?.v === 2 ? saved : null,
  offline: false,
  forms: {} as Record<string, string>,
  repaint: () => {},
};

/** A saved copy from yesterday must not show yesterday's feelings. */
export function current(): Snapshot | null {
  const s = app.last?.state;
  if (!s || s.today === melbourne(Date.now()).date) return s ?? null;
  const none = { a: null, b: null };
  return { ...s, today: melbourne(Date.now()).date, feelings: none, battery: none, fun: none, keen: { mine: false, match: false } };
}

let asked = 0, shown = 0;
export async function send(request: Request): Promise<Reply> {
  const link = app.link;
  if (!link) return { ok: false, error: 'key' };
  const turn = ++asked;
  const reply = await ask(link, request);
  if (app.link !== link) return { ok: false, error: 'key' };
  app.offline = reply.error === 'offline';
  // A slow answer to an earlier question must not replace a newer one.
  if (reply.state && turn > shown) { shown = turn; app.last = { state: reply.state, at: Date.now() }; save('last', app.last); }
  return reply;
}

export function pair(link: Link | null): void {
  app.link = link; app.last = null; app.offline = false;
  save('link', link); save('last', null);
}
