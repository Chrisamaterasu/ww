// New versions of WW itself. The offline helper (sw.ts) fetches one and takes over; the page that is open is still the old one until it starts again.
import { melbourne, sayTime, shortDate } from '../core/dates.ts';

declare const BUILT: string; // when this version was published, or nothing on a test copy
const helper = 'serviceWorker' in navigator && isSecureContext ? navigator.serviceWorker : null, HOLD = 2 * 60_000, KEY = 'ww.restarted';
let reg: Promise<ServiceWorkerRegistration> | undefined, asked = 0, looking: Promise<boolean | null> | null = null;

/** ready: a new version is on the phone, waiting for a fresh start. getting: it is on its way. checked: when this one was last found to be the newest. */
export const updates = { ready: false, getting: false, checked: 0 };
export const thisVersion = (): string => { if (!BUILT) return ''; const { date, time } = melbourne(Date.parse(BUILT)); return `${shortDate(date)}, ${sayTime(time)}`; };

/** When that was, on Melbourne's clock, if it was in the last hour. */
export const checkedAt = (): string => (updates.checked && Date.now() - updates.checked < 60 * 60_000 ? sayTime(melbourne(updates.checked).time) : '');

/** changed: called when one has started to arrive, and when it is ready. */
let changed = () => {};
export function watch(f: () => void): void {
  changed = f; if (!helper) return;
  let had = !!helper.controller; // the very first copy is not a new version
  helper.addEventListener('controllerchange', () => { if (had) { updates.ready = true; updates.getting = false; changed(); } had = true; });
  reg = helper.register('sw.js'); reg.catch(() => {});
}

const within = <T>(p: Promise<T>, ms: number): Promise<T> => Promise.race([p, new Promise<never>((_, no) => setTimeout(() => no(new Error('slow')), ms))]);
/** Is there a newer one? true: yes, and it is ready. false: no. null: couldn't find out. */
export const look = (): Promise<boolean | null> => looking ??= find().catch(() => null).finally(() => { looking = null; if (updates.getting) { updates.getting = false; changed(); } });
async function find(): Promise<boolean | null> {
  if (updates.ready) return true;
  if (!reg || !navigator.onLine) return null;
  asked = Date.now(); const r = await within(reg, 8000); await within(r.update(), 8000);
  const next = r.installing ?? r.waiting; if (!next) { if (!updates.ready) updates.checked = Date.now(); return updates.ready; }
  updates.getting = true; changed();
  return within(new Promise<boolean>((yes, no) => { const at = () => { if (next.state === 'activated') { updates.ready = true; yes(true); } else if (next.state === 'redundant') no(new Error('failed')); }; next.addEventListener('statechange', at); at(); }), 60_000);
}
/** For coming back to the app: not every single time. */
export const lookNowAndThen = (): void => { if (Date.now() - asked > 60_000) void look(); };

/** Starts the app again. byItself: nobody asked, so never twice in a row, in case two versions are being handed out for a moment. */
export function restart(byItself = false): boolean {
  try { if (byItself && Date.now() - +(sessionStorage.getItem(KEY) ?? 0) < HOLD) return false; if (updates.ready) sessionStorage.setItem(KEY, String(Date.now())); } catch { if (byItself) return false; }
  location.reload(); return true;
}
/** Has it only just started again with a new version? */
export function justUpdated(): boolean { try { return Date.now() - +(sessionStorage.getItem(KEY) ?? 0) < 20_000; } catch { return false; } }
