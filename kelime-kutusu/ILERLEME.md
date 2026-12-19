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

## AŞAMA 3 — Fizikli kutu, sallama, eğme, altın kart ✅
**Yapıldı:**
- Kutu ekranı (`src/ekranlar/kutu.ts`): Matter.js fiziği; kartlar DOM öğesi olarak çizilir (net yazı,
  kolay dokunma). Sevimli sandık maskotu "Kutucuk" (göz kırpar, açılınca ağzı "O" olur).
- Salla → kapak açılır, günün kartlarından 3–5 tanesi fırlar. Yerde cevaplanmamış kart varken
  sallamak yeni kart dökmez, kartları zıplatır.
- Sallama algılama ve eğme (`src/hareket.ts`): `devicemotion`; iOS için "📳 Sallamayı aç" düğmesi
  izni bir dokunuşla ister. "Salla!" düğmesi her zaman çalışır. Eğince yerçekimi yönü değişir,
  kartlar kayar; ekran dönüşü (yatay/dikey) ve iOS/Android işaret farkı hesaba katılır.
- Kartlar sürüklenip fırlatılabilir; dokununca büyük kart açılır. Yavaşlayınca kendiliğinden dik durur.
- "Biliyorum" → kart kutuya uçar (üst kutu). "Tekrar" → kırmızı kesikli çerçeveyle yanda bekler
  (kutu 1); tekrar bakılıp kutuya atılabilir (Leitner'e ikinci kez işlenmez).
- Altın sürpriz kart: her düşüşte %20 olasılık; bilinirse konfeti ve günlük "altın" sayacı.
- Bugünkü kartlar bitince "🎲 Serbest oyun": rastgele kartlar, cevaplar Leitner'e işlenmez.
- Titreşim (Android) sallamada ve cevaplarda.
- Birim testleri: sallama algılayıcı ve eğim→yerçekimi dönüşümü (`tests/hareket.test.ts`).
**Test:** Telefonda aç → (iPhone'da "Sallamayı aç") → salla. Bilgisayarda "Salla!" düğmesi.
Yatay telefon görünümünde "Salla!" sağ altta durur.
**Bilinen sorunlar:** Sallama eşiği gerçek cihazda denenmedi; çok hassas/az hassas gelirse
`SallamaAlgilayici` içindeki `esik` (13 m/s²) değiştirilebilir. Sayfadan çıkınca yerdeki
cevaplanmamış kartlar kutuya döner (bir sonraki sallamada yine gelir).
**Sıradaki:** AŞAMA 4 — mini oyunlar.

## AŞAMA 4 — Mini oyunlar ✅
**Yapıldı** (`src/ekranlar/oyunlar.ts`, menüde 🎮 Oyunlar):
- Ünite seçimi (ya da hepsi karışık). Önce daha önce görülmüş kelimeler kullanılır, azsa hepsi.
- 🧩 **Eşleştir:** TR↔EN, TR↔DE, EN↔DE (açık dillere göre); telefonda 5, tablette 6 çift. Seçilen
  kelime okunur; yanlışta sallanır. Sonuçta süre, hata ve yıldız.
- 🔤 **Harf Karıştır:** emoji + Türkçe; İngilizce ya da Almanca kelimeyi karışık harflerden kur.
  Almanca isimlerde artikel renkli ipucu olarak görünür. 💡 İpucu baştan doğru harfi koyar, ⏭️ Geç.
- 🎯 **der · die · das:** 45 saniyelik hızlı tur, artikel renkli düğmeler, yanlışta doğrusu
  gösterilir ve okunur; en iyi skor kaydedilir, sonda yanlış yapılanlar listelenir.
- Oyunlar Leitner kutularını değiştirmez (yalnızca günlük "oyun" sayacı artar).
**Test:** Oyunlar sekmesi → her oyunu oyna. Ayarlar'da Almanca kapatılırsa artikel oyunu gizlenir (AŞAMA 5).
**Bilinen sorunlar:** Yok.
**Sıradaki:** AŞAMA 5 — seri, rozetler, ayarlar, yedekleme.

## AŞAMA 5 — Seri, rozetler, ayarlar, yedekleme ✅
**Yapıldı:**
- 🏅 Rozetlerim (`src/ekranlar/rozetler.ts`): günlük seri (bugün çalışılmadıysa dünkü seri sürer),
  en uzun seri, son 7 gün takvimi, öğrenilen kelime (3. kutu ve üstü), bugünkü/toplam tekrar,
  altın kartlar, 5 kutunun dağılımı, 17 rozet (ilerleme çubuklu). Yeni rozet kazanınca bildirim +
  konfeti (`src/rozet-kontrol.ts`; kart cevabı, oyun sonu, altın kart, kelime ekleme sonrası).
- ⚙️ Ayarlar (`src/ekranlar/ayarlar.ts`): İngilizce/Almanca aç-kapa (en az biri açık), ses aç-kapa,
  konuşma hızı + "Dene", günlük yeni kelime sayısı (5/10/15/20), cihazda dil sesi yoksa uyarı.
- 💾 Yedekleme: JSON yedeği indir (telefonda paylaşım menüsüyle), yedekten yükle (doğrulamalı;
  bozuk dosya veriyi değiştirmez), ilerlemeyi sıfırla (kelimeler kalır, iki kez onay).
- Testler: seri/özet/rozet (`tests/istatistik.test.ts`), yedekleme ve sıfırlama (`tests/db.test.ts`). Toplam 35 test.
**Test:** Birkaç kart cevapla → Rozetler. Ayarlar → Yedeği indir → Yedekten yükle.
**Bilinen sorunlar:** iPhone'da ana ekrana eklenmiş uygulamada "Yedeği indir" paylaşım menüsünü açar
("Dosyalar'a Kaydet" seçilmeli).
**Sıradaki:** AŞAMA 6 — cila, erişilebilirlik, tablet yatay düzen, performans, son test.

## AŞAMA 6 — Cila, erişilebilirlik, tablet yatay, performans, son test ✅
**Yapıldı:**
- Küçük ses efektleri (`src/efekt.ts`, Web Audio ile üretilir, dosya yok): kart düşme "pop", doğru,
  yanlış, altın kart, sandık açılışı. Ayarlar'daki ses anahtarı bunları da kapatır.
- Tablet/bilgisayar yatay (≥900px): alt menü sola dikey şeride geçer; sandık büyür.
  Yatay telefon: ince menü, "Salla!" sağ altta.
- Erişilebilirlik: ekran değişince odak yeni başlığa taşınır, sayfa başlığı güncellenir; kartlar
  klavyeyle (Enter/Boşluk) açılır, Esc kapatır; düğmelerde açıklayıcı etiketler; artikel ve kutu
  bilgisi yalnızca renkle değil yazıyla da verilir; `prefers-reduced-motion` açıkken animasyonlar
  kısalır, zıplama azalır, konfeti azalır.
- Ayarlar'a "Ana ekrana ekle" yönergesi.
- Performans: tüm uygulama ~53 KB (gzip); fizik yalnızca Kutu ekranında çalışır, sekme
  arka plandayken durur.
- `vite preview` artık Pages yoluyla çalışır (çevrimdışı test için).
**Son test (Playwright, 390×844, 820×1180, 1180×820, 844×390):**
- Kutu: salla → kartlar düşer → aç/çevir → Biliyorum (kutuya uçar) / Tekrar (yanda bekler), sürükle-fırlat ✔
- Oyunlar: üçü de baştan sona oynandı ✔ · Rozetler/seri güncelleniyor ✔
- **Uçak modu:** yayın derlemesi bir kez açıldıktan sonra internet kesildi, yeniden yüklendi →
  Kutu, Defterim ve oyunlar çalıştı ✔
- `npm test`: 35 test geçiyor ✔
**Bilinen sorunlar / gerçek cihazda denenmesi gerekenler:**
- Sallama hassasiyeti ve eğme yönü gerçek iPhone/Android'de denenmedi (masaüstü tarayıcıda sensör yok).
- Sesli okuma cihazdaki yüklü seslere bağlı.
- GitHub Pages: bu bulut oturumundan yapılan gönderimlerde iş akışı bir süre kuyrukta bekledi;
  yayın gecikirse GitHub → Actions → "GitHub Pages" → "Run workflow" ile elle başlatılabilir.
  Adres: https://kuleli2.github.io/calisma-kutuphanesi/kelime-kutusu/

## Sonraki fikirler (istenirse)
- Kendi ünitesini seçip yalnızca o üniteden kart dökme
- Kelime listesini CSV'den içe aktarma
- Fiiller için örnek cümleler

## Ek — Daha eğlenceli kutu karakteri "Kutucuk" ✅
**İstek:** Sevimli sandık yerine daha eğlenceli bir kutu karakteri.
**Yapıldı** (`src/karakter.ts`, stil `src/style.css` → "Kutucuk"):
- Kapağın üstünden fırlayan kocaman oynak gözler; gözler parmağı, tutulan kartı ve uçan kartları takip eder.
- Kaşlar, iki sevimli diş, minik ayaklar; kapak açılınca ağzı açılır ve dili sallanır.
- Konuşma balonu, olaylara göre rastgele sözler ("Nyam nyam!", "Başım dönüyor!", "Altııın!"…).
- Ruh hâlleri: mutlu (zıplar), heyecan (yıldız gözler, altın kartta), sersem (yerde kart varken
  sallanınca gözleri döner), üzgün ("Tekrar" denince), gıdık (sandığa dokununca kıkırdar),
  tok (bugünkü kartlar bitince), uyku (20 sn hareketsizlikte Zzz; dokununca/sallayınca uyanır).
- Kart bilinince kapak çatırdayarak "yutar".
**Test:** Kutu ekranında sandığa dokun, salla, kart sürükle, bir kartı bil / bilme.

## Ek — Kutucuk renk seçenekleri ✅
**Yapıldı:** Ayarlar → "🎨 Kutucuk'un rengi": canlı önizleme ve 10 renk — Ahşap, Gece Siyahı, Mor Büyü,
Okyanus, Şeker Pembe, Orman, Ateş, Altın, Buz, Gökkuşağı. Seçim kaydedilir (yedeğe de girer),
Kutu ekranında hemen uygulanır. Renkler `src/karakter.ts` → `KUTUCUK_RENKLERI` içinde; yeni renk
eklemek için oraya bir satır eklemek yeterli.

## Ek — Dil seçimi ve A1–B2 seviyeleri ✅
**İstek:** İngilizce ve/veya Almanca'yı tek başına çalışabilmek; A1, A2, B1, B2 seviyelerinden bir ya da
birkaçını seçip kelime sayısını artırmak.
**Yapıldı:**
- Yeni kelime listeleri `src/veri/seviyeler/*.txt`: A1 ≈ 627 (başlangıç paketleri dahil), A2 581, B1 991,
  B2 640 → toplam ≈ 2.840 kelime, konulara göre ünitelere ayrılmış ("A2 · Ulaşım" gibi). Sayılar Goethe/CEFR
  kelime listelerinin büyüklüğüne yakın tutuldu (B2 resmî listelerden biraz küçük; istenirse eklenebilir).
  Almanca artikeller Wiktionary isim verisiyle (german-nouns, yalnızca kontrol için, uygulamaya konmadı)
  tek tek karşılaştırıldı; tekrar eden kelimeler ayıklandı.
- "🎯 Ne çalışıyorum?" seçici: Kutu ekranındaki üst düğmeden ve Ayarlar'dan. Sadece İngilizce / sadece
  Almanca / ikisi birden; seviyeler çoklu seçim (varsayılan A1).
- **Her dilin ilerlemesi ayrı** (`Kelime.iz.en`, `Kelime.iz.de`): İngilizce çalışırken Almanca kutusu değişmez.
  "İkisi birden"de cevap iki dile de işlenir, gösterilen kutu zayıf olan dilinki. Eski kayıtlar otomatik
  olarak iki dile de kopyalanmış sayılır (veritabanı sürümü değişmedi, yedekler uyumlu).
- Defterim'de seviye çipleri (Hepsi, A1–B2, ✍️ Benim); oyunlar ve serbest oyun seçili seviye/dile göre.
- Kendi eklenen kelimeler seviyeden bağımsız, her zaman çalışılır. Yeni kart sırası: kendi kelimeler → paketler → A1 → … → B2.
**Test:** `npm test` (43 test; seviye listeleri ve dil başına ilerleme testleri eklendi). Kutu ekranında
🎯 düğmesi → "Sadece Almanca" + A2 → Salla: kartların arkasında yalnızca Almanca görünür.
