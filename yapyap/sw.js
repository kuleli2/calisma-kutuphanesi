// YapYap: çevrimdışı önbellek. Dosya listesi değişince SURUM'u artır.
const SURUM = 'yapyap-v2';
const DOSYALAR = ['./', './index.html', './core.js', './manifest.json', './icon-192.png', './icon-512.png',
  './vendor/three.min.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(SURUM).then(c => c.addAll(DOSYALAR)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('yapyap-') && k !== SURUM).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(r => { const k = r.clone(); caches.open(SURUM).then(c => c.put(e.request, k)); return r; }).catch(() => caches.match(e.request)));
});
