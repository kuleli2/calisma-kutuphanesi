// İnternetsiz açılış: önce ağ, olmazsa saklanan kopya. Yalnız kendi önbelleğini temizler.
const C = 'cekirge-v5';
const KABUK = ['./', 'cekirge.css', 'manifest.webmanifest', 'ikon-192.png', 'ikon-512.png', ...['ana', 'acilis', 'arac', 'beyin', 'ders', 'ece', 'gezinti', 'grafik', 'hikaye', 'incele', 'isci', 'kayit', 'kurallar', 'mac', 'motor', 'neden', 'rakipler', 'rapor', 'ses', 'seviye', 'tahta', 'taslar', 'turnuva', 'uci', 'yigin', 'yuz'].map(x => `js/${x}.js`), ...['overpass-latin-400', 'overpass-latin-700', 'overpass-latin-ext-400', 'overpass-latin-ext-700', 'patrick-hand-latin-400', 'patrick-hand-latin-ext-400'].map(x => `yazi/${x}-normal.woff2`)];
// Stockfish büyüktür (7 MB): ayrı önbellekte durur, sürüm değişince yeniden inmez; inmezse kurulum bozulmaz.
const M = 'cekirge-motor-17.1', MOTOR = ['js', 'wasm'].map(x => `motor/stockfish-17.1-lite-single-03e3232.${x}`);
const motorIndir = async () => { const c = await caches.open(M); for (const x of MOTOR) if (!await c.match(x)) await c.add(x); };
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(KABUK)).then(() => motorIndir().catch(() => {}))); self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('cekirge-') && x !== C && x !== M).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  if (r.url.includes('/motor/')) return e.respondWith(caches.match(r, { ignoreSearch: true }).then(y => y || fetch(r).then(z => { if (z.ok) { const k = z.clone(); e.waitUntil(caches.open(M).then(c => c.put(r, k))); } return z; })));
  e.respondWith(fetch(r).then(y => { if (y.ok) { const k = y.clone(); e.waitUntil(caches.open(C).then(c => c.put(r, k))); } return y; }).catch(async () => await caches.match(r, { ignoreSearch: true }) || (r.mode === 'navigate' && await caches.match('./')) || Response.error()));
});
