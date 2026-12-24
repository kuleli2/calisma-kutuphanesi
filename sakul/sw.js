const C = 'sakul-v5';
const KABUK = ['./', 'index.html', 'stil.css', 'js/motor.js', 'js/taslak.js', 'js/gruplar.js', 'js/ayak.js', 'js/veri.js', 'js/uygulama.js', 'manifest.json', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(KABUK))); self.skipWaiting(); });
/* Aynı adreste başka projeler de var: yalnızca kendi eski önbelleğini sil */
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('sakul-') && x !== C).map(x => caches.delete(x))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r).then(y => { if (y.ok) { const k = y.clone(); e.waitUntil(caches.open(C).then(c => c.put(r, k))); } return y; }).catch(() => caches.open(C).then(c => c.match(r, { ignoreSearch: true })).then(m => m || (r.mode === 'navigate' ? caches.open(C).then(c => c.match('index.html')) : Response.error()))));
});
