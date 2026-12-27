const CACHE = 'globale-commerce-d9a28aeed3d7';
const FICHIERS = ["./", "index.html", "cloud.js", "config.js", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "vendor/jspdf.umd.min.js", "fonts/barlow-400.woff2", "fonts/barlow-500.woff2", "fonts/barlow-600.woff2", "fonts/barlow-condensed-700.woff2"];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS.map((u) => new Request(u, { cache: 'reload' }))))));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('globale-commerce-') && x !== CACHE).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('message', (e) => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });
// L'application s'ouvre depuis l'appareil, même sans réseau. Les appels à Firebase ne sont jamais mis en cache.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const r = await c.match(e.request, { ignoreSearch: true });
    if (r) return r;
    try { return await fetch(e.request); } catch (x) { const i = e.request.mode === 'navigate' && (await c.match('./')); if (i) return i; throw x; }
  })());
});
