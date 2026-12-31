// İnternetsiz açılış: önce ağ, olmazsa saklanan kopya. Yalnız kendi önbelleğini temizler.
const C = 'cekirge-v8';
const KABUK = ['./', 'cekirge.css', 'manifest.webmanifest', 'ikon-192.png', 'ikon-512.png', ...['ana', 'acilis', 'acilisdefteri', 'arac', 'beyin', 'bulmacalar', 'ders', 'ece', 'ecesesi', 'ezeli', 'gezinti', 'grafik', 'gunluk', 'hikaye', 'iddia', 'incele', 'isci', 'karne', 'kayit', 'kurallar', 'mac', 'motor', 'neden', 'oda', 'oyunsonlari', 'oyunsonu', 'rakipler', 'rapor', 'repertuar', 'ses', 'seslist', 'seviye', 'tahta', 'taslar', 'turnuva', 'uci', 'yigin', 'yuz'].map(x => `js/${x}.js`), ...['overpass-latin-400', 'overpass-latin-700', 'overpass-latin-ext-400', 'overpass-latin-ext-700', 'patrick-hand-latin-400', 'patrick-hand-latin-ext-400'].map(x => `yazi/${x}-normal.woff2`)];
// Stockfish büyüktür (7 MB): ayrı önbellekte durur, sürüm değişince yeniden inmez; inmezse kurulum bozulmaz.
const M = 'cekirge-motor-17.1', MOTOR = ['js', 'wasm'].map(x => `motor/stockfish-17.1-lite-single-03e3232.${x}`);
const motorIndir = async () => { const c = await caches.open(M); for (const x of MOTOR) if (!await c.match(x)) await c.add(x); };
// Ece'nin kayıtları: sayfa açıldıktan sonra arka planda, dörder dörder iner. Adı sözün kendisinden çıktığı için bir kez inen yeniden inmez; ses yenilenirse S'nin numarası artar.
const S = 'cekirge-ses-1'; let iniyor = null;
// Dosyası düzeltilen kayıtlar: eskisi silinir, yenisi iner.
const DUZELEN = ['1cn2ki71fwig8m', '1dqpntu0dw9pqe', '1hjpsue1ak83t4', '1k4np3k0s3o8cq', '0ktx67e1szz8na', '01nkn880j1zr4c'];
const sesIndir = async () => {
  const m = await (await caches.match('js/seslist.js') || await fetch('js/seslist.js')).text(), l = [...m.matchAll(/'([0-9a-z]{14})'/g)].map(x => `ses/${x[1]}.mp3`), c = await caches.open(S), var_ = new Set((await c.keys()).map(x => new URL(x.url).pathname.split('/').pop())), kuyruk = l.filter(x => !var_.has(x.slice(4)));
  await Promise.all([1, 2, 3, 4].map(async () => { for (let x; x = kuyruk.shift();) await c.add(x).catch(() => { kuyruk.length = 0; }); }));
};
self.addEventListener('message', e => { if (e.data === 'sesler') e.waitUntil(iniyor ||= sesIndir().catch(() => {}).finally(() => { iniyor = null; })); });
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(KABUK)).then(() => motorIndir().catch(() => {}))); self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('cekirge-') && x !== C && x !== M && x !== S).map(x => caches.delete(x)))).then(async () => { const c = await caches.open(S); await Promise.all(DUZELEN.map(x => c.delete(`ses/${x}.mp3`))); }).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  if (/\/ses\/\w+\.mp3$/.test(r.url)) return e.respondWith(caches.match(r).then(y => y || fetch(r).then(z => { if (z.ok) { const k = z.clone(); e.waitUntil(caches.open(S).then(c => c.put(r, k))); } return z; })));
  if (r.url.includes('/motor/')) return e.respondWith(caches.match(r, { ignoreSearch: true }).then(y => y || fetch(r).then(z => { if (z.ok) { const k = z.clone(); e.waitUntil(caches.open(M).then(c => c.put(r, k))); } return z; })));
  e.respondWith(fetch(r).then(y => { if (y.ok) { const k = y.clone(); e.waitUntil(caches.open(C).then(c => c.put(r, k))); } return y; }).catch(async () => await caches.match(r, { ignoreSearch: true }) || (r.mode === 'navigate' && await caches.match('./')) || Response.error()));
});
