# Mira

Fotoğraftan ölçü, metraj ve malzeme hesabı (telefon için PWA; düz HTML/CSS/JS, derleme yok). Adı nivo mirasından gelir; ekrandaki kırmızı beyaz çizgilerin her parçası gerçekte eşit uzunluktadır.

Canlı: https://kuleli2.github.io/calisma-kutuphanesi/mira/

Durum: **ilk sürüm**. Hesap ve ekranlar bilgisayarda sınandı; gerçek telefonla ve gerçek duvarda henüz denenmedi.

## Ne yapar
- **Ölçek:** fotoğrafta ölçüsü bilinen bir dikdörtgen (kâğıt, pencere, kapı) seçilir. Tek kenarı bilmek yeter, öbürü hesaplanır. İçine dokununca köşeleri kendisi bulmaya çalışır; olmazsa elle konur, belirgin köşeye çekilir.
- **Ölçü:** uzunluk, dikdörtgen, serbest alan, sayım. Her ölçünün yanında ± hata payı vardır. Yüzeyden içerideki şeyler için derinlik yazılabilir. “Boşluk” işaretli alan, içinde durduğu alandan düşülür.
- **Metreyle ölçtüm:** elle ölçülen uzunluk yazılınca fark görünür; istenirse hesaba katılır ve öbür ölçülerin payı küçülür.
- **Giydir:** seramik, tuğla ya da boyayı fotoğraftaki duvarda perspektifiyle gösterir; tam ve kesik parça, fire, kutu, litre, m³ hesaplar.
- **Düz görünüş:** perspektifi giderilmiş, ölçek çubuklu görüntü.
- **Çıktı:** ölçülü fotoğraf (JPG), düz görünüş (JPG), DXF (mm/cm/m), Excel tablosu (CSV).
- **Metraj:** aynı adlı ölçüler bütün fotoğraflarda toplanır, yere göre süzülür, elle satır eklenir.
- **Oda:** metreyle yalnız yükseklik ölçülür, duvarlar içeriden sağa doğru sırayla çekilir; dört köşesi işaretlenen duvarın eni yükseklikten çıkar. Kapı ve pencere duvardan kendiliğinden düşülür. Plan, dik köşeli oda (L biçimi dahil) varsayımıyla kapatılır, fark hata paylarına göre dağıtılır; tutmayan duvar bildirilir. Boya, seramik, parke, süpürgelik birlikte hesaplanır; CSV ve plan DXF’i verir. Duvar elle de girilebilir.
- **Telefonu tanıtma:** eni boyu ölçülmüş bir kapının 4–8 fotoğrafından kameranın gerçek odağı ve mercek bükülmesi bulunur (Ayarlar). Sonuç ekranı, her fotoğrafı ötekilerden öğrenilen kamerayla sınayıp farkı gösterir. Yanlış ölçü, ters en ve boy, kaymış köşe, yetersiz açı ayrı ayrı uyarılır. Tanım aynı mercekle alınan yeni fotoğraflara kendiliğinden, ötekilere “Kamera” düğmesiyle uygulanır.
- **Yükseklik:** kamera ve eğim algılayıcısıyla bina, direk yüksekliği. **Terazi:** su terazisi ve eğim, çevirerek ayarlanır.
- Kurulu uygulama, telefonun Paylaş listesinde çıkar (WhatsApp ya da galeriden fotoğraf gönderilir).

## Doğruluk
`js/geo.js` kamera konumunu, köşeleri, odak bilgisini ve ek uzunlukları belirsizlikleriyle birlikte uydurur; kalan belirsizlik ± olarak ölçüye taşınır. Sınamada (sentetik kamera, durum başına 800 deneme) gerçek değer %93–96 oranında verilen payın içinde kaldı.
Örnek cephede (4 m uzaktan) 1 metredeki pay: A4 kâğıtla ±7 cm, pencerenin eniyle ±1,5 cm, eni ve boyuyla ±0,7 cm. Büyük referans her zaman daha iyidir.
Telefon tanıtılınca (sentetik sınama) tek kenarı bilinen pencerede pay yaklaşık dörtte bir, kamera bilgisi silinmiş fotoğrafta yarıdan çok küçülür; A4 kâğıtta fark etmez.

Bilemediği şeyler: yüzeyin eğri olması, noktanın başka düzlemde durması, tanıtılmamış geniş açı merceğin bükmesi. Ön keşif ve kaba metraj içindir; sipariş, imalat ve hakediş ölçüsünün yerine geçmez.

## Çalıştırma
Klasörde `python3 -m http.server`, sonra tarayıcıda aç. Testler: `npm test`. Dosya değişince `sw.js` içindeki sürümü artır, yeni dosyayı oradaki listeye ekle (test eksikleri bulur).

## Yapı
`geo.js` çözüm ve hata payı · `kose.js` köşe ve dörtgen bulma · `exif.js` odak bilgisi · `kalibre.js`, `tanit.js` telefonu tanıtma hesabı ve ekranı · `oda.js`, `odaekran.js` oda hesabı ve ekranı · `hesap.js` ölçü satırları, metraj · `doseme.js` seramik dizimi · `cikti.js` DXF, CSV, düz görünüş, şifreli yedek · `ciz.js` çizimler, giydirme · `sahne.js` yakınlaştırma, büyüteç · `olcum.js` ölçüm ekranı · `depo.js` kayıt ve denetim (**yeni alan eklersen `fotoDuzelt` ya da `odaDuzelt` içine de ekle, yoksa kaybolur**) · `araclar/` örnek fotoğraf ve ikon üreticileri.

## Güvenlik
Hesap, sunucu, izleme, dış bağlantı yok (CSP `connect-src 'self'`). Fotoğraf cihazda kalır, alınırken yeniden kaydedildiği için konum bilgisi silinir. Yedek dosyası parolayla şifrelenir (AES-256-GCM, PBKDF2 600.000 tur); okunan her kayıt denetlenir. Tablo çıktısında formül sayılabilecek yazılar etkisizleştirilir.
Örnek fotoğraf bilgisayarda üretilmiş hayalî bir cephedir. Gerçek iş fotoğrafı ve ölçüsü bu depoya konmaz. Yazı tipi Barlow (SIL OFL, `yazi/`).
