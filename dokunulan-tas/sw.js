// İnternetsiz açılış: önce ağ, olmazsa saklanan kopya. Yalnız kendi önbelleğini temizler.
const C = 'dokunulan-tas-v3';
const KABUK = ['./', 'oyun.css', 'manifest.webmanifest', 'ikon-192.png', 'ikon-512.png', ...['ana', 'anlati', 'bolum', 'isci', 'kayit', 'kurallar', 'mac', 'motor', 'tahta', 'taslar', 'yol'].map(x => `js/${x}.js`), 'bolumler/00-ev.js', 'bolumler/01-dort-kol.js', 'bolumler/02-bilmece.js', 'bolumler/03-yenilen-ustat.js', 'bolumler/04-sulinin-elmasi.js', 'bolumler/05-dilaram.js', 'bolumler/06-bir-sehir-icin.js', 'bolumler/22-gemi.js', 'gecisler/abbasi-bagdat.js', 'gecisler/bagdat-konak.js', 'gecisler/endulus-gemi.js', 'gecisler/ev-hint.js', 'gecisler/gemi-rihtim.js', 'gecisler/hint-iran.js', 'gecisler/iran-abbasi.js', 'gecisler/konak-endulus.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(KABUK))); self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('dokunulan-tas-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r).then(y => { if (y.ok) { const k = y.clone(); e.waitUntil(caches.open(C).then(c => c.put(r, k))); } return y; }).catch(async () => await caches.match(r, { ignoreSearch: true }) || (r.mode === 'navigate' && await caches.match('./')) || Response.error()));
});
