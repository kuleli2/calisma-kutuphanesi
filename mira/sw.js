// İnternetsiz açılış: önce ağ, olmazsa saklanan kopya. Yalnız kendi önbelleğini temizler.
const C = 'mira-v3';
const KABUK = ['./', 'mira.css', 'manifest.webmanifest', 'ikon-192.png', 'ikon-512.png', 'ornek/cephe.jpg', 'ornek/kucuk.jpg', ...['algilayici', 'ana', 'arac', 'ayarlar', 'bicim', 'cikti', 'ciz', 'depo', 'doseme', 'exif', 'geo', 'hesap', 'kalibre', 'kose', 'liste', 'metraj', 'oda', 'odaekran', 'olcum', 'sahne', 'tanit', 'terazi', 'yukseklik'].map(x => `js/${x}.js`), ...['barlow-latin-400', 'barlow-latin-500', 'barlow-latin-600', 'barlow-latin-ext-400', 'barlow-latin-ext-500', 'barlow-latin-ext-600', 'barlow-condensed-latin-600', 'barlow-condensed-latin-ext-600'].map(x => `yazi/${x}-normal.woff2`)];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(KABUK))); self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('mira-v') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
// Başka uygulamadan "Paylaş" ile gelen fotoğraf: ağa çıkmaz, cihazdaki geçici yerden alınır.
async function gelen(r) { try { const f = (await r.formData()).get('foto'); if (f && f.size) await (await caches.open('mira-gelen')).put('gelen', new Response(f, { headers: { 'content-type': f.type || 'image/jpeg' } })); } catch { /* fotoğraf okunamadıysa uygulama boş açılır */ } return Response.redirect('./?gelen=1', 303); }
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (u.origin !== location.origin) return; if (r.method === 'POST' && u.pathname.endsWith('/gelen')) return e.respondWith(gelen(r)); if (r.method !== 'GET') return;
  e.respondWith(fetch(r).then(y => { if (y.ok && !u.search) { const k = y.clone(); e.waitUntil(caches.open(C).then(c => c.put(r, k))); } return y; }).catch(async () => await caches.match(r, { ignoreSearch: true }) || (r.mode === 'navigate' && await caches.match('./')) || Response.error()));
});
