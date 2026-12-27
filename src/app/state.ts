// What the app knows right now, and the only place it is kept on the phone.
import type { Reply, Request, Snapshot } from '../core/types.ts';
import settings from '../settings.json' with { type: 'json' };
import { melbourne } from '../core/dates.ts';
import { nextCountdown } from '../core/week.ts';
import { labelsFor, labelsZh } from '../core/words.ts';
import { ask, type Link } from './api.ts';
import { guess, slot } from './guess.ts';

const load = <T>(key: string): T | null => { try { return JSON.parse(localStorage.getItem(`ww.${key}`) ?? 'null'); } catch { return null; } };
export const save = (key: string, value: unknown) => {
  try { if (value == null) localStorage.removeItem(`ww.${key}`); else localStorage.setItem(`ww.${key}`, JSON.stringify(value)); } catch { /* storage full or blocked: carry on without */ }
};
export const recall = load;

/** A copy saved by an older version of the app is ignored; a fresh one follows straight away. */
const saved = load<{ state: Snapshot; at: number }>('last');
export const app = {
  link: load<Link>('link'),
  last: saved?.state?.v === 5 ? saved : null,
  offline: false,
  forms: {} as Record<string, string>,
  repaint: () => {},
};

/** A saved copy from yesterday must not show yesterday's feelings, evenings that have passed, or a countdown to something that is over. */
export function current(): Snapshot | null {
  const s = app.last?.state; if (!s) return null;
  const { date, time } = melbourne(Date.now()), open = s.open.filter(d => d > date || (d === date && time < settings.evening.end));
  if (s.today === date) return open.length === s.open.length ? s : { ...s, open };
  const none = { a: null, b: null }, next = nextCountdown([...s.entries, ...s.later], date);
  const countdown = next && { id: next.id, date: next.startDate, title: next.translated?.title || next.title || labelsFor(next, s.prefs.reads === 'zh' ? labelsZh : {}).under };
  return { ...s, today: date, open, countdown, feelings: none, battery: none, fun: none, keen: { mine: false, match: false } };
}

const READS = ['state', 'picture', 'suggestions', 'record', 'widget'];
interface Waiting { request: Request; slot: string | null; answer: Promise<Reply>; done: (r: Reply) => void }
let asked = 0, shown = 0, sure = app.last, saving = false;
const queue: Waiting[] = [];
/** True while something tapped has not been saved yet. */
export const pending = () => saving || queue.length > 0;

async function talk(request: Request): Promise<Reply> {
  const link = app.link;
  if (!link) return { ok: false, error: 'key' };
  const turn = ++asked;
  const reply = await ask(link, request);
  if (app.link !== link) return { ok: false, error: 'key' };
  app.offline = reply.error === 'offline';
  // A slow answer to an earlier question must not replace a newer one. The answer to a save always counts, and
  // makes any refresh already on its way too old: that refresh may have been answered before the save went in.
  const change = !READS.includes(request.action);
  if (reply.state && (change || turn > shown)) { shown = change ? asked : turn; sure = { state: reply.state, at: Date.now() }; save('last', sure); }
  return reply;
}

/** Changes go one at a time, in the order they were tapped. */
async function work(): Promise<void> {
  if (saving) return;
  saving = true;
  for (let next = queue.shift(); next; next = queue.shift()) {
    const reply = await talk(next.request);
    // While more taps are waiting, the screen keeps showing them rather than jumping back.
    if (!queue.length) { saving = false; app.last = sure; }
    next.done(reply);
  }
  saving = false;
}

export async function send(request: Request): Promise<Reply> {
  if (READS.includes(request.action)) {
    const reply = await talk(request);
    if (!pending()) app.last = sure;
    return reply;
  }
  const s = current(), now = s && guess(s, request);
  if (now) app.last = { state: now, at: app.last!.at };
  const same = slot(request), waiting = same && queue.find(w => w.slot === same);
  if (waiting) { waiting.request = request; app.repaint(); return waiting.answer; }
  let done!: (r: Reply) => void;
  const answer = new Promise<Reply>(f => { done = f; });
  queue.push({ request, slot: same, answer, done });
  void work();
  if (now) app.repaint(); // after it has joined the queue, so that the top of the screen says "Saving..."
  return answer;
}

/** Called with every new pairing, so that nothing private stays behind for the next one. */
export const onPair: (() => void)[] = [];
export function pair(link: Link | null): void {
  app.link = link; app.last = sure = null; app.offline = false;
  for (const w of queue.splice(0)) w.done({ ok: false, error: 'key' });
  save('link', link); save('last', null);
  for (const f of onPair) f();
}
