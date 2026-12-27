// Talking to the back end. The key travels only in the body of the request: never in an address or a log.
import type { Reply, Request } from '../core/types.ts';

export interface Link { url: string; key: string }

export const randomId = () => [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join('');

/** Plain text keeps this a "simple" request, so the browser does not send a preflight check first. */
async function post(link: Link, body: string, last = false): Promise<Reply> {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 25_000);
  try {
    const r = await fetch(link.url, {
      method: 'POST', body, headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', signal: stop.signal,
      keepalive: !last && body.length < 20_000, // a tap just before the app is closed still gets there
    });
    return r.ok ? await r.json() as Reply : { ok: false, error: 'offline' };
  } catch {
    return { ok: false, error: 'offline' };
  } finally { clearTimeout(timer); }
}

/** A retry carries the same id, so the back end can tell it is the same save. A new plan or photo brings its own, which lasts until it is saved. */
export async function ask(link: Link, request: Request): Promise<Reply> {
  const body = JSON.stringify({ key: link.key, id: randomId(), page: 3, ...request }); // page: which kinds of plan this page knows how to show
  const first = await post(link, body);
  if (first.ok || (first.error !== 'offline' && first.error !== 'busy') || !navigator.onLine) return first;
  await new Promise(done => setTimeout(done, 700));
  return post(link, body, true);
}

/** A pairing code is "WW1." followed by the address and key, packed so it pastes as one word. */
export function readPairingCode(text: string): Link | null {
  try {
    const packed = /WW1\.([\w-]+)/.exec(text)?.[1];
    if (!packed) return null;
    const [url, key] = atob(packed.replace(/-/g, '+').replace(/_/g, '/')).split('|');
    if (!url || !key || key.length < 20) return null;
    const u = new URL(url);
    const google = u.origin === 'https://script.google.com' && u.pathname.startsWith('/macros/s/');
    return google || u.origin === location.origin ? { url: u.href, key } : null;
  } catch { return null; }
}
