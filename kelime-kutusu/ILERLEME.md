# İlerleme Notları

## AŞAMA 0 — İskelet ✅
**Yapıldı:** Vite + TypeScript proje iskeleti, PWA (manifest + service worker, kodla üretilen
sandık ikonu), alt menülü boş ana ekran, GitHub Pages iş akışına ekleme
(depo kökündeki `.github/workflows/pages.yml`).
**Test:** `npm run dev`, tarayıcıda aç. `npm run build && npm run preview` ile çevrimdışı dene
(DevTools → Network → Offline, sayfayı yenile).
**Bilinen sorunlar:** Yok.
**Sıradaki:** AŞAMA 1 — veri modeli, IndexedDB, hazır paketler, Defterim.

## AŞAMA 1 — Veri, IndexedDB, hazır paketler, Defterim ✅
**Yapıldı:**
- Veri modeli (`src/veri/tipler.ts`), IndexedDB katmanı (`src/veri/db.ts`, `idb` kütüphanesi):
  `kelimeler`, `ayarlar`, `gunler` depoları.
- 10 hazır paket, toplam 187 kelime (`src/veri/paketler.ts`): renkler, sayılar 1–20, okul eşyaları,
  hayvanlar, aile, günler ve aylar, yiyecek–içecek, hobiler, vücut, ev ve odalar. Almanca isimler
  artikelleriyle; fiil/sıfatlarda artikel "–". Silinen paket kelimesi bir daha geri gelmez.
- Defterim: arama (Türkçe harf duyarsız), ünite çipleri, kutu göstergesi, kelime ekleme/düzenleme/silme,
  emoji seçici; "der Hund" yazılırsa artikel otomatik ayrılır.
- Leitner + tarih fonksiyonları (`src/leitner.ts`) ve birim testleri (`tests/`).
**Test:** `npm test` (15 test). `npm run dev` → Defterim sekmesi.
**Bilinen sorunlar:** Yok.
**Sıradaki:** AŞAMA 2 — kart görünümü, çevirme, sesli okuma, Leitner cevapları.
