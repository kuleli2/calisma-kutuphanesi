# Pattis

Metroda tek elle oynanacak, **tamamen çevrimdışı**, **yalnızca yatay** mini oyun kutusu (PWA).
İçinde iki oyun var:

| Oyun | Ne yapıyorsun |
|---|---|
| **Metrodan Kaçış** | Sırtında laptop çantası olan adam metro tünelinde koşuyor, dev patates Paris kovalıyor. Ekrana dokun, zıpla; çerez topla, Ankara metrosunda durak durak ilerle. |
| **Dağınık** | Çocuk önde evi dağıtıyor, baba arkadan topluyor. Eşyayı sürükleyip doğru sepete at: OYUNCAK, ÇANTA (kitap/defter/kalem), GİYSİ. |

## Metrodan Kaçış zorluğu
Zorluk sayıları `src/games/cerez-kacisi/game.ts` içindeki `TUNE` tablosunda. Oyunu otomatik oynayan bir botla
30'ar oyun ölçüldü: ilk sürümde bot ortalama ~6 dakika dayanıyordu (bazen 15 dk+). Şimdiki ayarla ortalama
~2 dk 20 sn (1–5,5 dk). Değişenler: çerezler Paris'i daha az geri itiyor, oyun daha çabuk zorlaşıyor,
engeller daha sık ve zorlaştıkça art arda iki engel çıkabiliyor; her durak geçişinde Paris biraz geri düşüyor.

## Dağınık nasıl oynanır
- **Sürükle-bırak:** Eşyaya dokun, odanın altındaki doğru kaba sürükle (oyuncak sandığı, okul çantası, çamaşır sepeti). Eşya parmağının biraz üstünde durur, böylece parmağın onu kapatmaz.
- **Kıyafetler** buruşuk bırakılmıştır ("2x" rozetli). Önce **çift dokun** ve katla, sonra GİYSİ sepetine at. Katlamadan atarsan yanlış sayılır.
- **LEGO:** Bir parçayı sepete atınca yakındaki parçalar mıknatıs gibi peşinden gelir (+puan).
- **Yanlış sepet:** Eşya geri düşer, baba yavaşlar, çocukla arası açılır.
- **Dağınıklık:** Yerde eşya biriktikçe oda kararır ve çocuk daha hızlı kaçar.
- **Mesafe çubuğu** (üstte): Çocuk sağ uca ulaşırsa oyun biter. Baba çocuğu yakalarsa seviye bonusla biter.
- **Kombo:** Üst üste 5 doğru atış → **2x puan** + kısa süreli **Süper Baba** modu.
- **Seviyeler:** 1 Salon → 2 Çocuk odası (LEGO) → 3 Çalışma odası → 4 Yatak odası (kıyafet) → 5 Koridor (karışık) → 6 "Misafir geliyor!". Süre bitene kadar dayanırsan sonraki seviye açılır. Menüdeki numaralardan açık seviyeyi seçebilirsin.

## Uygulamanın adını değiştirmek
Ad şu üç yerde yazıyor:
1. `src/core/config.ts` → `APP_NAME` (ekranlarda görünen ad)
2. `index.html` → `<title>` ve `apple-mobile-web-app-title`
3. `manifest.json` → `name` ve `short_name` (ana ekranda görünen ad)

Sonra derleyin (`npx tsc -p .`) ve `sw.js` içindeki `CACHE` sürümünü bir artırın.

## Dosya yapısı
```
index.html                      ekranlar: karşılama, menü, mola, oyun sonu, "telefonu yan çevir"
src/main.ts                     kabuk + yönlendirici (YÜKLEME → KARŞILAMA → MENÜ → OYUN)
src/core/config.ts              uygulama adı
src/core/scale.ts               ölçekleme (BASE_H = 540, DPR en fazla 2, çentik boşlukları)
src/core/orientation.ts         yatay kilidi + "Telefonu yan çevir" + tam ekran denemesi
src/core/input.ts               tek dokunma/klavye katmanı (yalnızca aktif oyuna iletir)
src/core/storage.ts             localStorage sarmalayıcı + eski rekor göçü
src/core/hud.ts                 ortak çizim araçları ve palet
src/core/types.ts               MiniGame / GameContext kontratı
src/games/cerez-kacisi/game.ts  Metrodan Kaçış (eski oyundan birebir taşındı)
src/games/dagit-topla/game.ts   Dağınık (oyun kuralları)
src/games/dagit-topla/art.ts    Dağınık çizimleri (odalar, karakterler, eşyalar, sepetler)
js/                             derlenmiş dosyalar (tarayıcı bunları çalıştırır)
sw.js, manifest.json            çevrimdışı çalışma ve ana ekran ayarları
```
Eski tek oyunluk sürüm `../metrodan-kacis/` klasöründe yedek olarak duruyor.

### Kayıtlar (telefonda kalır)
| Anahtar | Ne |
|---|---|
| `mok_seen_intro` | karşılama gösterildi |
| `mok_last_game` | son oynanan oyun (menüde vurgulanır) |
| `mok_cerez_best` | Metrodan Kaçış rekoru |
| `mok_dagit_best` | Dağınık rekoru |
| `mok_dagit_lv<n>_best` | Dağınık seviye rekorları |
| `mok_dagit_unlocked_level` | açılmış en yüksek seviye |

**Göç:** Eski uygulamadaki `metrodan_kacis_best` rekoru ilk açılışta `mok_cerez_best` anahtarına taşınır (hedef boşsa), sonra eskisi silinir. `metrodan_kacis_seen_intro` varsa karşılama bir daha gösterilmez. İlk tasarımdaki `cerez_kacisi_*` anahtarları da aynı şekilde taşınır.

## Bilgisayarda çalıştırma
```bash
cd pattis
python3 -m http.server 8000      # ya da: npx serve .
```
Ardından tarayıcıda `http://localhost:8000` adresini açın. Pencere dikeyse "Telefonu yan çevir" yazısı çıkar; pencereyi genişletin.

Kodu değiştirdikten sonra:
```bash
npx tsc -p .            # src/ → js/
```
Değişikliğin telefonlara ulaşması için `sw.js` içindeki `CACHE` sürümünü artırın (`pattis-v2` gibi). Yeni bir `.js` dosyası eklerseniz `sw.js` içindeki `FILES` listesine de ekleyin.

## Telefona yükleme
Telefonun oyunu indirebilmesi için bir kez **https** adresinden açılması gerekir. En kolay yol GitHub Pages:

1. GitHub'da depoya girin: **Settings → Pages**. Kaynak olarak **main** dalını ve **/ (root)** klasörünü seçin.
2. Birkaç dakika sonra adres: `https://kuleli2.github.io/calisma-kutuphanesi/pattis/`

**Android (Chrome):** Adresi açın → **⋮** menüsü → **"Uygulamayı yükle"** ya da **"Ana ekrana ekle"**.
Ana ekrandan açınca oyun tam ekran başlar; telefonu yatay tutun.
(Not: manifest bilerek en sade halde: `orientation`, `display_override`, maskable/SVG ikon yok. Poco X6 Pro'da (HyperOS) yüklü uygulama açılmıyordu; sadeleştirince sorun çözüldü. Yatay kilidi oyun içinden denenir.)

**iPhone (Safari):** Adresi **Safari**'de açın → **Paylaş** düğmesi → **"Ana Ekrana Ekle"**.
(iPhone ekranı yatay kilitleyemez; telefon dikey tutulursa "Telefonu yan çevir" yazısı çıkar.)

**İnternetsiz:** İnternet varken bir kez açmanız yeterli. Sonra uçak modunda da açılır, rekorlar telefonda kalır.

## Yatay test kontrol listesi (telefonda)
- [ ] Uygulama açılıyor: yükleme ekranı, sonra (ilk seferde) karşılama, sonra menü
- [ ] Eski Metrodan Kaçış rekoru menüde görünüyor
- [ ] Metrodan Kaçış eskisi gibi: zıplama yüksekliği, Paris'in yaklaşması, çerezler, duraklar
- [ ] Dağınık: sürüklenen eşya parmağın üstünde görünüyor, kaplar kolay tutturuluyor (üzerine gelince büyüyüp parlıyor)
- [ ] Kıyafete çift dokununca katlanıyor; katlamadan atınca "Önce katla!" çıkıyor
- [ ] Oyun sırasında telefonu dikey çevirince oyun duruyor, "Telefonu yan çevir" çıkıyor
- [ ] Yataya dönünce 3-2-1 sonrası kaldığı yerden devam ediyor
- [ ] Çentikli ekranda skor, duraklat düğmesi ve sepetler çentiğin altında kalmıyor
- [ ] Uygulamadan çıkıp dönünce oyun "Mola" ekranında bekliyor
- [ ] Uçak modunda açılıyor, iki oyun da oynanıyor, rekorlar duruyor
- [ ] Menüye 5 kez girip çıkınca oyun yavaşlamıyor
