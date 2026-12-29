/* ============================================================================
 * Ökkeş Boyraz Portalı — v4.0 PWA Service Worker (sw.js)
 * - GitHub Pages güncellemelerini anında yansıtır (Network-First stratejisi).
 * - Google Apps Script API isteklerine ve POST çağrılarına ASLA dokunmaz.
 * - Uygulama kabuğunu (index.html, manifest.json) çevrimdışı yedeğe alır.
 * ============================================================================ */

const CACHE_NAME = 'okkes-portal-v40-shell';
const SHELL_ASSETS = ['./', './index.html', './manifest.json'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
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
          .filter((k) => k !== CACHE_NAME)
          .map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (!req || req.method !== 'GET') return;

  const url = new URL(req.url);
  // Google Apps Script, Drive veya farklı kaynak isteklerini doğrudan ağa bırak
  if (url.origin !== self.location.origin) return;

  // Gezinme ve temel kabuk dosyaları için Ağ Öncelikli (güncellemeler anında görünür)
  event.respondWith(
    fetch(req)
      .then((networkRes) => {
        if (networkRes && networkRes.ok && networkRes.type === 'basic') {
          const copy = networkRes.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return networkRes;
      })
      .catch(() =>
        caches.match(req).then((cached) => cached || caches.match('./index.html'))
      )
  );
});