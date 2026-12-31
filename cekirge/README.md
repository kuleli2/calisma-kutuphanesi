# Çekirge

Satranç eğitmeni ve turnuva oyunu. Hoca Ece on dokuz yaşında, üniversite kayıt parasını biriktiriyor, haklı olmaya alışık.
Öğrenci kırk yaşında başlıyor ve bir sebebi var: okulda onu dört hamlede mat eden Koray artık büyükusta ve bunu televizyonda anlatıyor.

Durum: **deneme sürümü**. Hikâye, 18 turnuva, 43 rakip ve 12 ders baştan sona çalışıyor.

## Çalıştırma
Derleme yok. Klasörde `python3 -m http.server`, sonra tarayıcıda aç. Testler: `npm test`.
Yayın: depo Pages adresinin altında `/cekirge/`. Dosya değişince `sw.js` içindeki sürüm artırılır; yeni dosya oradaki listeye eklenir (test eksikleri bulur).

## Nasıl işler
- **Açılış ekranı:** “Kaldığın yerden devam et” ve “Yeni oyun aç”. Aynı anda üç ayrı oyun durabilir; yeni oyun eskisini silmez. Üçü de doluysa hangisinin silineceğini sorar.
- **Geri:** hikâye konuşmalarında ve ders anlatımlarında önceki söze döner; derste tahta da o ana döner. Hikâyede telefonun kendi geri tuşu da aynı işi görür.
- **Seviye oyunu:** ilk oyunda hamlelerin tartılır, başlangıç Elo’su çıkar. Ece beyaz üstüne kırmızı “Benim Elom …” yazılı tişörtü verir; hedefe gelene kadar maçlarda üstündedir, hedefte yenisi gelir.
- **Elo:** her ekranda üstte durur. Glicko ile hesaplanır (chess.com’un kullandığı yöntem): yeni oyuncuda büyük, oturmuş oyuncuda küçük adım. Yalnız puanlı oyun ve turnuva sonucu değiştirir; Ece ile çalışma değiştirmez. Tişört hedefleri 3.000’e kadar sürer.
- **Puanlı oyun:** Elo’na yakın rakip, saatli, yardımsız.
- **Kalk, dolaş:** hızlı ve klasik oyunda hamleni yapınca salona çıkarsın: yan masalar (aynı turdaki gerçek eşleşmeler, adı bilinen açılış konumlarıyla), çevre, uzaktan Ece. Rakip bu sırada daha uzun düşünür, saati işler; oynayınca masaya kendiliğinden dönülür. Oyun yardımı içermez.
- **Ara ver:** oyundan çıkar, saat durur. Ekran kapanınca ya da başka uygulamaya geçince de durur.
- **Küslük:** hikâyenin bazı yerlerinde Ece masadan kalkar; birkaç puanlı oyun boyunca ipucu, uyarı ve yorum yoktur, sonra barışırsınız.
- **Dinle:** konuşmaların yanındaki düğme metni okur. Ece kendi sesiyle konuşur: sözlerinin kaydı `ses/` klasöründedir, ilk açılıştan sonra arka planda iner, sonra internetsiz çalar. Kare, hamle ve puan gibi oyuna göre değişen kısımları söylemez, ekranda yazar. Rakipler ve anlatım cihazdaki Türkçe sesle okunur, Ayarlar’dan değiştirilebilir.
- **Ece'ye yeni söz eklenince:** `araclar/ses-uret.py` yalnız eksik kayıtları üretir, `araclar/ses-yerlestir.sh` yerine koyar; test eksiği bulur. Kayıtlar Chatterbox (MIT) ile yapıldı, örnek ses (`araclar/ses-ornek.flac`) yapaydır, gerçek bir kişiye ait değildir.
- **Ece ile oyun:** hatayı anında söyler, neden hata olduğunu taşlara bakarak açıklar, geri almayı önerir. Bu oyundaki elini canlı gösterir.
- **Turnuva:** mahalle, ilçe, il, bölge, ülke, kıta, dünya. Klasik, hızlı ve yıldırım. Kademe, önceki kademede ilk iki ve yeterli puanla açılır. Oyun sırasında yardım yoktur.
- **Rapor:** isabet, tahminî seviye, oyunun akışı, dönüm noktaları, ödev.
- **Üstünlük çubuğu:** raporda ve incelemede tahtanın yanında durur, her hamlede kimin önde olduğunu gösterir. Raporda altındaki yazı farkı taş diliyle söyler (“Sen öndesin, bir at kadar”). Oyun sürerken gösterilmez.
- **Alınan taşlar:** tahtanın iki yanında rastgele bırakılmış gibi durur (`js/yigin.js`).
- **Oyun arşivi:** Defter’de. Bitmiş her oyun saklanır (oyun başına son 300), tür ve sonuca göre süzülür, raporuyla açılır. İncelenmeden kalan oyun açılınca incelenir. Raporda “Hamle dene” ile başka devam yolları denenir, kayıt değişmez.
- **Oyun içi inceleme:** yalnız Ece ile süresiz çalışma oyununda. Geriye gidilir, hamle denenir, istenirse “Buradan oyna” ile o ana dönülür (geri alma sayılır). Henüz oynanmamış hamle tartılmaz. Puanlı oyunda, turnuvada ve seviye oyununda yoktur.
- **Günün beş sorusu:** gerçek oyunlardan 1.653 taktik sorusu. Zorluk ayrı bir taktik puanına göre ayarlanır, en çok düşülen iki hata türü daha sık gelir. Aralıksız gün sayılır.
- **Oyunsonu odası:** 12 konum tam güçte bilgisayara karşı oynanır. Kazancı ya da beraberliği bozan hamlede oyun durur. Konumlar kesin sonuç tablosuyla (Syzygy) doğrulandı.
- **Açılış defteri:** beyaz, e4’e karşı ve d4’e karşı birer açılış seçilir; 9 açılış, 37 yol aralıklı tekrar edilir (1, 3, 7, 16, 35 gün). Raporda defterden kimin nerede çıktığı yazar. Hamleler Stockfish ile denetlendi.
- **Açık hesap:** son oyunu sana karşı kazanan rakip unutmaz; rövanş istenir, sonraki turnuvada kademesi tutuyorsa karşına çıkar. Geçmiş arşivden okunur.
- **İddia:** oyundan önce Ece’yle 20 ₺’lik iddia (oyun parası). Turnuvada ve küsken yoktur.
- **Haftalık karne:** pazar günü çıkar: devam, dikkat, taktik, sonuç notu; azalan ve süren hata konusu. Konu söylemek için iki haftada da en az iki incelenmiş oyun gerekir.
- **Hata defteri:** kendi hatalı konumların bulmaca olarak geri gelir.
- **Para:** yalnız oyun parası. Kayıt, yol, konaklama, ders, rakip dosyası, çay, fatura. Ece’nin kayıt parası ayrı birikir. Çınaraltı turnuvası bedavadır, parasız kalan orada sürdürür.

## Yapı
- `js/kurallar.js`, `js/motor.js`, `js/tahta.js`, `js/taslar.js`: Dokunulan Taş’tan alındı, burada ayrıca yaşar.
- `js/seviye.js`: güç basamakları, puan ve kalite hesapları. `js/neden.js`: hatanın adı ve açıklaması. `js/rapor.js`: çözümleme.
- `js/incele.js`: hamlelerde gezme ve deneme. `js/kayit.js`: üç oyun ve arşivleri.
- `js/oda.js`: çalışma ekranlarının ortak düzeni. `js/gunluk.js` + `js/bulmacalar.js`: sorular. `js/oyunsonu.js` + `js/oyunsonlari.js`: oyunsonu odası. `js/acilisdefteri.js` + `js/repertuar.js`: açılışlar. `js/ezeli.js`, `js/iddia.js`, `js/karne.js`.
- `js/ece.js`: Ece’nin sözleri (`*` ile başlayan yaş şakasıdır, ayardan kapanır). `js/hikaye.js`: sahneler. `js/ders.js`: gerçek oyunlardan dersler.
- `js/turnuva.js`, `js/rakipler.js`: yerler gerçek, turnuva ve kişiler kurgu. `js/mac.js`: masa. `js/ana.js`: ekranlar.
- `araclar/olcum.mjs`: seviye tablosunu ölçer. `araclar/ikon.mjs`: ikonlar.

## Seviye ne kadar doğru
- Rakiplerin hepsi bilgisayardır. 1.350 altını kendi motorumuz oynar; gücü Stockfish’e ve kendine karşı yaklaşık 40’ar oyunla ayarlandı, 100–150 puan yanılabilir. 1.350 ve üstünü puanı sınırlanmış Stockfish oynar.
- Hesap yöntemi chess.com ile aynı ailedendir ama rakip havuzu aynı değildir. Buradaki Elo, FIDE, UKD ya da chess.com puanı yerine geçmez; gerçek karşılığı ancak orada oynayınca görülür.
- “Bu oyundaki elin” tahmini her güçte 16 örnekle ölçüldü. Tek oyunda birkaç yüz puan şaşar, 1.900 üstünü ayıramaz.

## Stockfish ve lisans
`motor/` içinde Stockfish 17.1’in tarayıcı sürümü durur (https://github.com/nmrugg/stockfish.js, GPL-3, lisans yanında). Uygulama ücretsiz ve kaynağı açık dağıtılırken sorun yok; satılacak ya da kapatılacaksa önce bu lisansın koşullarına bakılmalı.
İlk açılışta yaklaşık 7 MB iner, sonra çevrimdışı çalışır. Açılamazsa kendi motorumuz devreye girer; o zaman güçlü rakipler 1.750 dolayında kalır.

## Taktik soruları
Lichess açık taktik arşivinden seçildi (database.lichess.org, CC0: serbest kullanım). Yalnız konum, çözüm ve zorluk alındı; oyuncu adı ya da oyun bağlantısı yoktur.

## Güvenlik
Hesap, izleme ve dış bağlantı yok; sayfa kuralı (CSP) dışarı bağlantıyı kapatır. İlerleme yalnız cihazda durur, okunurken ve yedekten yüklenirken denetlenir.
Metinler düz yazı olarak basılır. Yazı tipleri depodadır (SIL OFL, `yazi/`). Kendiliğinden okuma yalnız cihazda yüklü sesle çalışır; “Dinle” düğmesi, cihazda Türkçe ses yoksa tarayıcının sunduğu sesi kullanır (bazı tarayıcılar bunun için okunan cümleyi kendi hizmetine gönderir; cümleler oyunun kendi metnidir).
