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

## AŞAMA 2 — Kart görünümü, çevirme, sesli okuma, Leitner ✅
**Yapıldı:**
- Büyük kart (`src/ekranlar/kart.ts`): dokunulan yerden büyüyerek açılır; ön yüz emoji + Türkçe,
  dokununca/“Çevir” ile 3B döner, arka yüzde açık diller (İngilizce, artikel renkli Almanca).
- Sesli okuma (`src/ses.ts`): açılışta Türkçe, çevirince İngilizce ve Almanca (artikeliyle) okunur;
  her dilin yanında 🔊 düğmesi. Ses yoksa sessizce atlar.
- "Biliyorum / Tekrar" düğmeleri kart çevrildikten sonra görünür; cevap Leitner'e işlenir
  (`src/calisma.ts`), günün sayaçları (tekrar, doğru, yeni) güncellenir. Günde en fazla 10 yeni kelime.
- Defterim'de bir kelimeye dokununca kart açılır; "Düzenle" ile forma geçilir.
- Geçici kutu ekranı: sandığa dokununca günün sıradaki kartı açılır (fizik AŞAMA 3'te).
**Test:** Kutu sekmesinde sandığa dokun → kart → çevir → Biliyorum/Tekrar. Defterim'de kutu noktaları değişir.
**Bilinen sorunlar:** Ses kalitesi cihazın yüklü seslerine bağlı; bazı Android'lerde Almanca ses
yüklü değilse okunmaz (uygulama bozulmaz).
**Sıradaki:** AŞAMA 3 — Matter.js fizikli sandık, sallama, eğme, altın kart.
