# Dokunulan Taş

Satranç tarihinde geçen, metinle anlatılan macera oyunu. Karakter, ölen dedesinin masasındaki bitmemiş
oyunda bir taşa dokunur ve geçmişe düşer. Efsane oyunlara karışır: yandan hamle söyler, oyunu devralır, kendi oynar.
Adını "dokunulan taş oynanır" kuralından alır.

Durum: **deneme sürümü**. Otuz bölümün hepsi, rövanş ve final oynanıyor. Kurgu, kurallar ve 30 bölüm: [PLAN.md](PLAN.md)

## Çalıştırma
Derleme yok. Klasörde `python3 -m http.server`, sonra tarayıcıda aç. Testler: `npm test`.
Yayın: depo Pages adresinin altında `/dokunulan-tas/`.

## Yapı
- `bolumler/`: her bölüm kendi dosyası (metin, sahne çizimi, oyun kaydı, rakibin tarzı).
- `gecisler/`: iki bölüm arasındaki her geçiş kendi dosyası.
- `js/yol.js`: sıra. Yeni parça buraya ve `sw.js` listesine eklenir; `sw.js` sürümü artırılır.
- `js/kurallar.js` (yeni ve eski kurallar), `js/motor.js` (arama, tarz, zorluk), `js/mac.js` (söz alma, güven, devralma, sonuç).

## Bölüm oyunu (`MAC`)
`hamleler` gerçek kayıt, `araSoz` hamle sırasına göre metin, `kritik` ustanın yanlış hamleye uzandığı an,
`rakip` ve `usta` tarz ayarı. Sonuç: `kazandi`, `berabere`, `direndi`, `cabuk`, `terk`.

## Güvenlik
Hesap, izleme ve dış bağlantı yok; sayfa kuralı (CSP) dışarı bağlantıyı kapatır. İlerleme yalnız cihazda durur,
okunurken denetlenir. Metinler düz yazı olarak basılır.

Taş sesi cihazda üretilir (`js/ses.js`), ses dosyası yoktur. Ana ekrandaki "26. bölümü dene" ayrı bir kayıtla çalışır, yolculuğa dokunmaz.

Konuşanların portreleri `js/yuzler.js` içindedir; yeni bir konuşan eklenince oraya bir satır yazılır (test eksikleri bulur).
