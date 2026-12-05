// Offline-cache: de app werkt zonder internet (behalve spraakherkenning in Chrome/Edge).
const CACHE = 'tafelheld-v24';
const STEM = 'tafelheld-stem-v1';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'numbers.js', 'speech.js', 'build.js', 'icons.js', 'trophy3d.js', 'vendor/three-lite.js', 'trophies.js', 'levels.js', 'games.js', 'ouders.js', 'extra.js', 'plusmin.js', 'main.js', 'img/helden/bonno-denken.webp', 'img/helden/bonno-juichen.webp', 'img/helden/bonno-springen.webp', 'img/helden/bonno-verdrietig.webp', 'img/helden/bonno-wijzen.webp', 'img/helden/bonno-zwaaien.webp', 'img/helden/lettie-denken.webp', 'img/helden/lettie-juichen.webp', 'img/helden/lettie-springen.webp', 'img/helden/lettie-verdrietig.webp', 'img/helden/lettie-wijzen.webp', 'img/helden/lettie-zwaaien.webp', 'img/plek/klas.webp', 'img/plek/park.webp', 'img/plek/straat.webp', 'img/plek/toren.webp', 'img/plek/wolkenbasis.webp', 'manifest.webmanifest',
  'icons/favicon-64.png', 'icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE && k !== STEM).map((k) => caches.delete(k)))));
  self.clients.claim();
});
// Netwerk eerst (zodat updates direct binnenkomen), cache als terugval.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  // Stemopnames van de helden: vaste bestanden, eigen cache die bij een update blijft staan.
  if (new URL(e.request.url).pathname.includes('/stem/')) {
    e.respondWith(caches.open(STEM).then((c) => c.match(e.request).then((hit) => hit || fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; }))));
    return;
  }
  // Grote luisterbestanden (vendor/): eenmalig downloaden, daarna uit de cache.
  if (new URL(e.request.url).pathname.includes('/vendor/')) {
    e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
      return r;
    })));
    return;
  }
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' }).then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return r; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
