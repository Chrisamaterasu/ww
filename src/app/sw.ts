// Keeps a copy of the app itself on the phone so it opens offline. Plans are never cached here.
declare const VERSION: string;
declare const FILES: string[];
const sw = self as unknown as ServiceWorkerGlobalScope;
const NAME = `ww-${VERSION}`;

/** In every copy whose pages can update themselves (updates.ts). */
const KNOWS = 'updates';

// "no-cache" asks the server about each file. Without it a phone may reuse what it fetched up to ten minutes ago, and keep an old file inside the new copy.
sw.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(async c => { await c.put(KNOWS, new Response('1')); await c.addAll(FILES.map(f => new Request(f, { cache: 'no-cache' }))); await sw.skipWaiting(); })));
sw.addEventListener('activate', e => e.waitUntil((async () => {
  let old = false;
  for (const k of await caches.keys()) if (k.startsWith('ww-') && k !== NAME) { old ||= !await (await caches.open(k)).match(KNOWS); await caches.delete(k); }
  await sw.clients.claim();
  // A page from before 28 Dec 2026 can't start itself again, so it is done from here, once. Not waited for: the page can't load until this is over.
  if (old) for (const w of await sw.clients.matchAll({ type: 'window' })) w.navigate(w.url).catch(() => {});
})()));
sw.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== sw.location.origin) return;
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).catch(async () => (await caches.match('./')) ?? Response.error()));
  } else e.respondWith(caches.match(e.request).then(hit => hit ?? fetch(e.request).then(r => {
    // The two of them, in whichever style and clothes this phone uses.
    if (r.ok && u.pathname.includes('/pair/')) { const copy = r.clone(); e.waitUntil(caches.open(NAME).then(c => c.put(e.request, copy))); }
    return r;
  })));
});
