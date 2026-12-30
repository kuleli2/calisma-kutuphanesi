// İnternetsiz açılış: önce ağ, olmazsa saklanan kopya. Yalnız kendi önbelleğini temizler.
const C = 'dokunulan-tas-v2';
const KABUK = ['./', 'oyun.css', 'manifest.webmanifest', 'ikon-192.png', 'ikon-512.png', ...['ana', 'anlati', 'isci', 'kayit', 'kurallar', 'mac', 'motor', 'tahta', 'taslar', 'yol'].map(x => `js/${x}.js`), 'bolumler/00-ev.js', 'bolumler/01-dort-kol.js', 'bolumler/22-gemi.js', 'gecisler/ev-hint.js', 'gecisler/hint-gemi.js', 'gecisler/gemi-rihtim.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(KABUK))); self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('dokunulan-tas-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r).then(y => { if (y.ok) { const k = y.clone(); e.waitUntil(caches.open(C).then(c => c.put(r, k))); } return y; }).catch(async () => await caches.match(r, { ignoreSearch: true }) || (r.mode === 'navigate' && await caches.match('./')) || Response.error()));
});
