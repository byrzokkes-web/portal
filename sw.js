/* ============================================================================
 * Ökkeş Boyraz Portalı — v5.1 FINAL PWA Service Worker (sw.js)
 * - GitHub Pages güncellemelerini anında yansıtır (Network-First).
 * - Google Apps Script API / POST isteklerine ASLA müdahale etmez.
 * - Kabuk dosyalarını ve "Çevrim Dışına Al" paketlerini sürümlü Cache Storage'da
 *   saklar; çevrimdışıyken kabuk ve alınan föyler kesintisiz açılır.
 * ============================================================================ */

const SHELL_CACHE = 'okkes-portal-v51-shell';
const PACK_CACHE = 'okkes-portal-v51-offline-packs';
const SHELL_ASSETS = ['./', './index.html', './manifest.json'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL_ASSETS))
      .catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== SHELL_CACHE && k !== PACK_CACHE)
          .map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

// İstemciden gelen "Çevrim Dışına Al" paketlerini Cache Storage'da sakla
self.addEventListener('message', (event) => {
  const data = event && event.data;
  if (!data || typeof data !== 'object') return;
  if (data.tip === 'OFFLINE_PACK_SAVE' && data.key && data.html) {
    event.waitUntil(
      caches.open(PACK_CACHE).then((cache) => {
        const res = new Response(String(data.html), {
          headers: { 'Content-Type': 'text/html; charset=utf-8' }
        });
        return cache.put('./offline-pack/' + encodeURIComponent(data.key), res);
      }).catch(() => {})
    );
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (!req || req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req)
      .then((networkRes) => {
        if (networkRes && networkRes.ok && networkRes.type === 'basic') {
          const copy = networkRes.clone();
          caches.open(SHELL_CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return networkRes;
      })
      .catch(() =>
        caches.match(req).then((cached) => cached || caches.match('./index.html'))
      )
  );
});