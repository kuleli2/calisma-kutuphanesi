# Şakül

Şantiye teknik ofisi: sözleşmeden kesin kabule kadar bir projenin ofis işleri tek yerde. Türkçe, ücretsiz, internetsiz de çalışır.

Canlı: https://kuleli2.github.io/calisma-kutuphanesi/sakul/

## Bölümler
- **Genel:** Pano (aşamalar, uyarılar), Ajanda (.ics takvim çıktısı), Projelerim
- **Sözleşme:** künye ve süreler, teminat ve sigorta, süre uzatımı ve talepler, değişiklik ve ek işler, yazışmalar, bilgi talepleri, toplantı kararları
- **Planlama:** iş programı (Gantt, kritik yol, temel plan), tasarım, resmî izinler, işgücü planı, ilerleme eğrisi (S eğrisi, SPI, CPI)
- **Maliyet:** kalemler, metraj ve yeşil defter, birim fiyat analizi, hakediş, fiyat farkı, nakit akışı
- **Tedarik:** malzeme onayları, satın alma (üç teklif), depo, taşeronlar ve hakedişleri
- **Şantiye:** günlük rapor, kalite, denetim, İSG
- **Kabul:** eksik ve kusurlar, teslim dosyası
- **Sürdürülebilirlik:** karbon, su ve rapor verisi (her projede zorunlu), sosyal ve sürdürülebilir hedefler
- **Araçlar:** aylık rapor, alıştırma, proje ayarları, yedek, MS Project XML alıp verme

## Çalıştırma ve test
Derleme yok; klasörü herhangi bir web sunucusuyla aç. Testler: `node --test test/*.test.js`

Dosyalar: `motor.js` takvim, kritik yol, hakediş, fiyat farkı · `ofis.js` sözleşme, metraj, ilerleme, nakit, ajanda hesapları · `veri.js` bölüm tanımları, örnek proje, yedek doğrulama (**yeni alan eklersen `duzenle` / `ofisDuzenle` içine de ekle, yoksa kaybolur**) · `taslak.js`, `gruplar.js` iş grupları · `yapim.js` hazır yapım işleri (şimdilik hastane) ve kaba yapıyı katlara bölme · `ayak.js` karbon ve su · `hazir.js` hazır listeler · `uygulama.js`, `ekran.js` ekranlar · `grafik.js` · `baski.js` · `msp.js`. Yayında dosya değişince `sw.js` içindeki sürümü artır.

## Bilinen sınırlar
- Veriler yalnız tarayıcıda durur, hiçbir yere gönderilmez. Yedek almak kullanıcıya kalır. Giriş şifresi ve ortak kullanım yok.
- MS Project XML çıktısı kendi okuyucumuzla sınandı, gerçek MS Project’te denenmedi. Kaynak atamaları ve bazı tarih kısıtları taşınmaz. `.mpp` açılmaz.
- Tasarım, izin ve hazır listeler başlangıç önerisidir. Sözleşme takvimindeki kanuni süreler Yapım İşleri Genel Şartnamesi’nden, yalnız kamu işleri içindir.
- Fiyat farkında her hakediş tek uygulama ayı sayılır; endeksleri kullanıcı girer.
- Fotoğraf ve dosya eklenemez.

## Çatı takip (`cati/`)
Piramit cam çatıların ve çatı yalıtımının kademe kademe takibi. Aynı ölçülerden hem mimari plan hem ölçekli 3B model çizilir. Birden çok çatı modeli tutulur, yenisi ölçüyle eklenir. Çatıya dokunup kademesi (baza, karkas, etek yalıtımı, cam, silikon, su testi; buhar kesici, ısı, su, koruma) Bekliyor, Sürüyor ya da Bitti yapılır; cam dört yüz ayrı işaretlenir. Zaman çubuğu geçmiş günü gösterir, Rapor iki tarih arasındaki imalatı verir (Excel için CSV).

`js/hesap.js` ölçü, metraj, durum, yedek denetimi (testi `test/cati.test.js`) · `js/sahne.js` 3B · `js/ekran.js` ekranlar ve plan. Kayıt tarayıcıda `sakul-cati-v1` altındadır, hiçbir yere gönderilmez; Şakül projesine ve yedeğine henüz bağlı değildir. DXF'ten çatı okumaz, her aks gözüne bir piramit koyar. Metraj model ölçüsündendir, profil yerleşimi temsilîdir. Örnek uydurmadır.

## Kimlik
Logo, çengeli şakül olan “Ş” harfidir (`logo.svg`). Renkler: grafit, pirinç, petrol. Yazı tipi Archivo (SIL OFL, `font/OFL.txt`).

Depo herkese açık: gerçek iş, işveren, tutar koyma. Örnek projedeki her şey uydurmadır.

## 4D model (`4d/`)
Kalite: Hafif (telefonda kendiliğinden), Normal, Yüksek; görsel 8K'ya kadar iner.
Her projede açılır (`4d/index.html?proje=ID`). Çizimler DXF olarak verilir; kat sayısı ve oturum (kat planından), kolon, perde ve kiriş (kalıp planından), kat yükseklikleri (kesitten), pencere kotu (görünüşten), arsa ve yerleşim (vaziyetten) okunur, model buna göre kurulur. Baza üstünde kuleler çizimden ayrılır ya da ölçüyle tarif edilir (kule = `taban` alanı olan blok, `nb` eksi). Çizim yoksa ölçü elle yazılır. Tarih ve ilerleme Şakül programından gelir. Çizimler yalnız tarayıcıda (IndexedDB `sakul-4d`) durur, Şakül yedeğine girmez. Bina dışı işlerin (şebeke, hat, arıtma havuzu, pist vb.) saha modeli henüz yok.

Okuyucu `035_oku.js`, bina kurucu `045_yapi.js`, hastaneye özgü parçalar `046_hastane.js`, kurulum ekranı ve program bağlantısı `095_kurulum.js`.

İş programına bağlı 3B yapım simülasyonu. Kaynak `4d/src/`; değiştirince `python3 4d/build.py` çalıştır, `4d/index.html` yeniden üretilir ve depoya girer. Kütüphaneler `4d/vendor/` içinde, internet gerekmez. Paket biçimi: `4d/KULLANIM.md`. Örnek proje uydurmadır. Tesisat ve tefriş plandan türetilir, temsilîdir; BIM modeli değildir.
