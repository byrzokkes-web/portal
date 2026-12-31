/* ÖB Portal Service Worker — v5.3.3 (Offline-First + Canlı SVG Güncellemesi) */
const SHELL_CACHE = 'okkes-portal-v533-shell';
const PACK_CACHE = 'okkes-portal-v533-offline-packs';
const SHELL_ASSETS = ['./', './index.html', './manifest.json'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL_ASSETS).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys
        .filter((k) => k !== SHELL_CACHE && k !== PACK_CACHE)
        .map((k) => caches.delete(k))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  const data = event && event.data;
  if (!data || typeof data !== 'object') return;
  if (data.tip === 'OFFLINE_PACK_SAVE' && data.key && data.html) {
    event.waitUntil(
      caches.open(PACK_CACHE).then((cache) => {
        const req = new Request('./__offline_pack__/' + encodeURIComponent(String(data.key)));
        const res = new Response(String(data.html), {
          headers: { 'Content-Type': 'text/html; charset=utf-8' }
        });
        return cache.put(req, res);
      }).catch(() => {})
    );
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (!req || req.method !== 'GET') return;

  const url = new URL(req.url);
  // Google Apps Script API ve dış kaynaklara kesinlikle müdahale etme
  if (url.origin !== self.location.origin) return;
  if (url.hostname.includes('script.google.com') || url.hostname.includes('googleusercontent.com')) return;

  // Network-First: İnternet varsa en taze index.html alınır ve önbellek güncellenir
  event.respondWith(
    fetch(req)
      .then((networkRes) => {
        if (networkRes && networkRes.ok && networkRes.type === 'basic') {
          const copy = networkRes.clone();
          caches.open(SHELL_CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return networkRes;
      })
      .catch(async () => {
        const exact = await caches.match(req, { ignoreSearch: true });
        if (exact) return exact;
        if (req.mode === 'navigate') {
          const fallback = await caches.match('./index.html', { ignoreSearch: true });
          if (fallback) return fallback;
        }
        return new Response('Çevrimdışı: İstenen kaynak önbellekte bulunamadı.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      })
  );
});
