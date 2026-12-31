// İnternetsiz açılış: önce ağ, olmazsa saklanan kopya. Yalnız kendi önbelleğini temizler.
const C = 'yilkure-v1';
const KABUK = ['./', 'yilkure.css', 'manifest.webmanifest', 'ikon-192.png', 'ikon-512.png', 'vendor/three.module.min.js', 'vendor/three.core.min.js', ...['ana', 'arazi', 'depo', 'ev', 'gok', 'golge', 'muzik', 'parcacik', 'sahne', 'takvim'].map(x => `js/${x}.js`), ...['alegreya-latin-400-normal', 'alegreya-latin-ext-400-normal', 'alegreya-latin-400-italic', 'alegreya-latin-ext-400-italic', 'alegreya-sans-latin-400-normal', 'alegreya-sans-latin-ext-400-normal', 'alegreya-sans-latin-500-normal', 'alegreya-sans-latin-ext-500-normal'].map(x => `yazi/${x}.woff2`)];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(KABUK))); self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('yilkure-v') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(r).then(y => { if (y.ok && !u.search) { const k = y.clone(); e.waitUntil(caches.open(C).then(c => c.put(r, k))); } return y; }).catch(async () => await caches.match(r, { ignoreSearch: true }) || (r.mode === 'navigate' && await caches.match('./')) || Response.error()));
});
