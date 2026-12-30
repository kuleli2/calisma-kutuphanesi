// İnternetsiz açılış. Önce ağ, olmazsa saklanan kopya. Yalnız kendi önbelleğini temizler; aynı adreste başka uygulamalar da var.
const C = 'muzigim-v13';
const KABUK = ['./', 'app.css', 'manifest.json', 'icon-192.png', 'icon-512.png', 'js/app.js', 'js/depo.js', 'js/hesap.js', 'js/cizim.js', 'js/resim.js', 'js/paylas.js', 'js/karaoke.js', 'js/ayir.js', 'js/ort.mjs', 'js/yuksek.js', 'js/yuksek-isci.js', 'js/ort-gpu.mjs', 'js/vokal.js', 'js/vokal-isci.js', 'font/figtree-latin-wght-normal.woff2', 'font/figtree-latin-ext-wght-normal.woff2'];
// Aynı adresteki başka bir uygulama önbelleği silmiş olabilir; sayfa açılınca eksik dosyalar yeniden alınır.
const tamamla = async c => { const v = await Promise.all(KABUK.map(x => c.match(x))), e = KABUK.filter((_, i) => !v[i]); if (e.length) await c.addAll(e); };
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(KABUK))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('muzigim-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin || r.url.includes('/muzik/model/')) return; // model telefonun veri tabanında saklanır
  e.respondWith(fetch(r).then(y => { if (y.ok) { const k = y.clone(); e.waitUntil(caches.open(C).then(async c => { await c.put(r, k); if (r.mode === 'navigate') await tamamla(c); })); } return y; })
    .catch(async () => await caches.match(r, { ignoreSearch: true }) || (r.mode === 'navigate' && await caches.match('./')) || Response.error()));
});
