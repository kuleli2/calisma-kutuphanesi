// Service worker: tüm dosyaları önbelleğe alır; uygulama internetsiz açılır.
// Dosyalar değişince CACHE sürümünü artırın.
const CACHE = "pattis-v11";
const FILES = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-180.png",
  "./icon-maskable-512.png",
  "./js/main.js",
  "./js/core/audio.js",
  "./js/core/config.js",
  "./js/core/haptics.js",
  "./js/core/hud.js",
  "./js/core/input.js",
  "./js/core/orientation.js",
  "./js/core/scale.js",
  "./js/core/storage.js",
  "./js/core/types.js",
  "./js/games/cerez-kacisi/game.js",
  "./js/games/dagit-topla/game.js",
  "./js/games/dagit-topla/art.js",
];

self.addEventListener("install", (event) => {
  // cache: "reload" → tarayıcının eski HTTP kopyasını değil, sunucudaki yeni dosyayı al
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("pattis-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res.ok && new URL(req.url).origin === self.location.origin) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      }).catch(() => (req.mode === "navigate" ? caches.match("./index.html") : Response.error()));
    })
  );
});
