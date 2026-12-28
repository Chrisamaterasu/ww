// Keeps a copy of the app itself on the phone so it opens offline. Plans are never cached here.
declare const VERSION: string;
declare const FILES: string[];
const sw = self as unknown as ServiceWorkerGlobalScope;
const NAME = `ww-${VERSION}`;

sw.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES)).then(() => sw.skipWaiting())));
sw.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('ww-') && k !== NAME) await caches.delete(k);
  await sw.clients.claim();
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
