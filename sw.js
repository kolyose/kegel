const C = 'kegel-v4', F = ['./', 'index.html', 'app.js', 'manifest.json', 'icon-v2-192.png', 'icon-v2-512.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(F.map(u => new Request(u, {cache: 'reload'}))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('kegel-') && k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())));
// спершу мережа, щоб оновлення приходили одразу; без мережі береться збережена копія
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request.url, {cache: 'no-cache'}).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(e.request.url, copy))); }
    return r;
  }).catch(() => caches.match(e.request.url, {ignoreSearch: true})));
});
