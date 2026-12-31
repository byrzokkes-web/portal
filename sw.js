/* Ökkeş Boyraz Portalı — Service Worker v5.3.2 (Offline-First) */
const SHELL_CACHE = 'okkes-portal-v532';
const PACK_CACHE = 'okkes-packs-v53';
const SHELL_FILES = ['./', './index.html', './manifest.json'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) => cache.addAll(SHELL_FILES)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((k) => k !== SHELL_CACHE && k !== PACK_CACHE).map((k) => caches.delete(k))
    ))
  );
  self.clients.claim();
});

self.addEventListener('message', (event) => {
  const data = event && event.data;
  if (data && data.tip === 'OFFLINE_PACK_SAVE' && data.key && data.html) {
    event.waitUntil(
      caches.open(PACK_CACHE).then((cache) =>
        cache.put('./offline-pack/' + encodeURIComponent(data.key), new Response(data.html, {
          headers: { 'Content-Type': 'text/html; charset=utf-8' }
        }))
      ).catch(() => {})
    );
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req).then((resp) => {
      if (resp && resp.ok) {
        const copy = resp.clone();
        caches.open(SHELL_CACHE).then((c) => c.put(req, copy)).catch(() => {});
      }
      return resp;
    }).catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html')))
  );
});