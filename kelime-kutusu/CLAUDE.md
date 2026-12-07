# KELİME KUTUSU — Proje Talimatı (Claude Code için)

> Bu dosyayı repoya `CLAUDE.md` olarak koy ya da ilk mesaj olarak yapıştır.

## 1. Amaç
5. sınıf öğrencisi için **Türkçe–İngilizce–Almanca** kelime öğrenme uygulaması.
Ana fikir: Telefon/tablet **sallanınca** ekrandaki kutudan o günün kelime kartları
fizikle dökülür. Çocuk kartlarla oynayarak tekrar yapar.

- Hedef cihaz: telefon ve tablet (dikey ve yatay), dokunmatik öncelikli
- Kullanıcı: 10–11 yaş, tek kullanıcı, hesap/giriş YOK
- Dil: Arayüz Türkçe

## 2. Çalışma kuralları
- Bu proje bulutta, ben başında değilken de ilerleyecek. **Aşamaları sırayla, onay
  beklemeden** tamamla; her aşama sonunda çalışır durumda commit + push yap.
- Her aşama sonunda `ILERLEME.md` dosyasına kısa not yaz: ne yapıldı, nasıl test
  edilir, bilinen sorunlar, sıradaki adım.
- **Sadece ücretsiz araçlar.** Ücretli servis, API anahtarı veya hesap gerektiren
  bir şey gerekirse DUR ve `ILERLEME.md`'ye soru olarak yaz.
- Sunucu/backend yok. Tüm veri cihazda (IndexedDB). İnternet olmadan çalışmalı.
- Kod basit ve okunur olsun; gereksiz framework ekleme.

## 3. Teknik yapı
- PWA: manifest + service worker, ana ekrana eklenebilir, tamamen çevrimdışı
- Vite + vanilla TypeScript (veya çok gerekiyorsa hafif bir kütüphane)
- Fizik: **Matter.js**
- Ses: Web Speech API (`speechSynthesis`) — `tr-TR`, `en-US`/`en-GB`, `de-DE`;
  ses yoksa sessizce atla, uygulama bozulmasın
- Hareket: `devicemotion` ile sallama algılama
  - iOS'ta `DeviceMotionEvent.requestPermission()` bir dokunuşla (ör. "Kutuyu aç"
    düğmesi) istenmeli
  - Sensör yoksa/izin verilmezse **"Salla!" düğmesi** her zaman çalışsın
- Titreşim: `navigator.vibrate` varsa kullan (Android); yoksa yok say
- Yayın: GitHub Pages (GitHub Actions ile otomatik)

## 4. Veri modeli
Kelime kartı:
- `id`, `tr`, `en`, `de`, `deArtikel` (der/die/das/–), `emoji`, `unite`,
  `kutu` (Leitner 1–5), `sonTekrar`, `sonrakiTekrar`, `dogru`, `yanlis`
- Kullanıcının eklediği kelimeler ile hazır paket kelimeleri aynı yapıda

Leitner aralıkları: kutu 1 → her gün, 2 → 2 gün, 3 → 4 gün, 4 → 7 gün, 5 → 14 gün.
Bilinen kart bir üst kutuya, bilinmeyen kutu 1'e.

## 5. Ekranlar
1. **Kutu (ana ekran):** Ortada büyük, sevimli bir sandık. Salla → kapak açılır,
   o günün tekrar kartlarından 3–5 tanesi düşer. Cihazı eğince kartlar kayar.
2. **Kart:** Dokununca büyür ve okunur; çevirince diğer diller görünür.
   - "Biliyorum" → kutuya geri uçar (üst kutu)
   - "Tekrar" → yanda bekler (kutu 1)
3. **Defterim:** Kelime listesi, arama, ünite filtresi, kelime ekleme/düzenleme
   (emoji seçici dahil).
4. **Oyunlar:** Eşleştirme (TR↔EN↔DE), harf karıştırma, "der mi die mi das mı?"
   hızlı tur.
5. **Rozetlerim:** Günlük seri, toplam öğrenilen kelime, rozetler.
6. **Ayarlar:** Hangi diller açık (sadece EN, sadece DE veya ikisi), ses hızı,
   verileri dışa/içe aktar (JSON yedek).

## 6. Görsel stil
- Renkli, yuvarlak hatlı, büyük dokunma alanları (en az 48px), kolay okunan font
- Almanca artikel renkleri: **der = mavi, die = kırmızı, das = yeşil**
- Animasyonlar canlı ama kısa; `prefers-reduced-motion` açıksa sadeleştir
- Telifli karakter/marka kullanma; maskot gerekiyorsa özgün tasarla

## 7. Hazır içerik
5. sınıf seviyesinde başlangıç paketleri (her biri ~15–20 kelime, emojili):
renkler, sayılar (1–20), okul eşyaları, hayvanlar, aile, günler ve aylar,
yiyecek–içecek, hobiler, vücut, ev ve odalar.
Almanca isimlerde artikeli mutlaka doğru gir; emin olmadığın kelimeyi ekleme.

## 8. Aşamalar
- **AŞAMA 0:** Proje iskeleti, PWA, GitHub Pages yayını, boş ana ekran
- **AŞAMA 1:** Veri modeli, IndexedDB, hazır paketler, Defterim ekranı, kelime ekleme
- **AŞAMA 2:** Kart görünümü, çevirme, sesli okuma, Leitner mantığı
- **AŞAMA 3:** Kutu ekranı: Matter.js fiziği, sallama algılama, iOS izni,
  "Salla!" düğmesi, eğme ile kayma, altın sürpriz kart
- **AŞAMA 4:** Mini oyunlar
- **AŞAMA 5:** Seri, rozetler, ayarlar, yedekleme
- **AŞAMA 6:** Cila: animasyonlar, erişilebilirlik, tablet yatay düzen,
  performans, son test

## 9. Test
- Her aşamada mobil görünümde (390×844 ve 820×1180) kontrol et
- Leitner ve tarih hesapları için birim testleri yaz
- Uçakta modu: internet kapalıyken uygulama açılıp çalışmalı
