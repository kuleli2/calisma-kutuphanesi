# KüpKüp 🧊

Telefon ve tablette (dokunmatik) çalışan, bloklardan oluşan 3D bir **yapı-keşif oyunu**.
Sonsuz bir dünyada gez, blok koy, kaz, uç; kaleler, evler, heykeller yap!
Bütün görseller ve sesler kodla üretilir, hiçbir ücretli servis ya da hesap gerekmez.
İnternetsiz de çalışır (PWA).

- Teknoloji: Vite + TypeScript + Three.js, `simplex-noise`, `idb`, `vite-plugin-pwa`, testler için `vitest`.
- Yayın adresi (GitHub Pages açıldıktan sonra): `https://kuleli2.github.io/calisma-kutuphanesi/kupkup/`

## Çalıştırma

```bash
cd kupkup
npm install
npm run dev
```

Tarayıcıda `http://localhost:5173` adresini aç.

**Telefondan yerel ağda test:** `npm run dev` çalışırken terminalde `Network: http://192.168.x.x:5173/`
gibi bir satır görünür. Telefon bilgisayarla **aynı Wi-Fi** ağındayken bu adresi telefonun tarayıcısında aç.
(Not: ana ekrana ekleme ve çevrimdışı çalışma yalnızca `https` adreste çalışır; onu GitHub Pages ile dene.)

Diğer komutlar:

| Komut | Ne yapar |
| --- | --- |
| `npm test` | Oyun mantığı testleri (dünya üretimi, eylemler/geri alma, kayıt/yükleme, mesh) |
| `npm run build` | Tür denetimi + üretim derlemesi (`dist/`) |
| `npm run preview` | Derlenmiş sürümü yerelde açar |
| `npm run icons` | PWA ikonlarını kodla yeniden üretir (`public/icons/`) |

## GitHub Pages'e yayınlama

Depo kökündeki `.github/workflows/pages.yml` iş akışı, `main` dalına her gönderimde testleri çalıştırır,
oyunu derler ve **bütün depoyu** (Pattis gibi diğer projeler dahil) GitHub Pages'e yükler. KüpKüp
`/calisma-kutuphanesi/kupkup/` yolunda yayınlanır.

Bir kerelik ayar: GitHub'da depo → **Settings → Pages → Source: “GitHub Actions”** seç.
(Önceden “Deploy from a branch” seçiliyse Pattis'in adresi aynı kalır; iş akışı onu da yayınlar.)

Vite `base` yolu derlemede `/calisma-kutuphanesi/kupkup/` olur; başka bir yerde yayınlamak için
`KUPKUP_BASE=/ npm run build` gibi değiştirilebilir.

## Kontroller

**Dokunmatik**
- Sol alt: sanal joystick ile yürü (sonuna kadar itince koşarsın).
- Ekranın sağ yarısında parmağını kaydır: etrafa bak.
- **Kısa dokunuş = blok koy**, **basılı tut = kaz** (ortada ilerleme halkası dolar).
- Sağ altta büyük ⤒ düğmesi zıplar; **iki kez hızlıca dokununca uçma** açılır/kapanır. 🕊️ düğmesi de uçurur, uçarken ⤓ ile inersin.
- Alttaki hotbar'a dokunarak blok seç; ▦ düğmesi bütün blokları açar.
- Sol üst: ☰ menü, ↩️ geri al, ↪️ yinele. Sağ üst: 🪞 ayna, 🖌️ boya fırçası, 🧪 iksir.
- Ayarlar → **Solak modu** düzeni aynalar.

**Masaüstü**
- Ekrana tıkla (fare kilitlenir). **WASD/oklar** yürü, fare bak, **Space** zıpla (iki kez: uç), **Shift** in, **Ctrl** koş.
- **Sol tık** (basılı) kaz, **sağ tık** koy. **1–9** ya da tekerlek hotbar, **E** blok paneli, **Esc** menü.
- **Z / Ctrl+Z** geri al, **X / Ctrl+Y** yinele, **F** uç, **P** boya fırçası, **M** ayna, **G** iksir.

## Sürpriz özellikler

1. **Geri Al / Yinele** — son 50 değişiklik geri alınır (ayna ile konan çift bloklar tek seferde).
2. **Zaman Makinesi** — menüden açılır; dünyanın inşası baştan sona film gibi oynar, kamera yapının etrafında döner. Hız 1x / 5x / 20x.
3. **Ayna Modu** — koyduğun/kırdığın/boyadığın her blok, durduğun yerden geçen sol-sağ ya da ön-arka eksenine göre karşıya da yapılır.
4. **Boya Fırçası** — 16 renkli paletten seç, bloğa dokun: doku korunur, renk üstüne uygulanır. “Yok” rengi boyayı siler.
5. **Küçülme–Büyüme İksiri** — Minik (0.25x), Normal, Dev (3x).
6. **Işınlanma Kapıları** — aynı renkte iki kapı (Mor, Turuncu, Mavi, Yeşil) birbirine bağlanır; içinden geçince parıltıyla diğerinden çıkarsın.
7. **Balon Bloğu** — konunca yavaşça yükselir, bir şeye çarpınca durur; üstüne binersen seni de taşır.
8. **Zıp Zıp Mantar** — üstüne basınca 8 blok yükseğe fırlatır, “boing!”.
9. **Küpçük** — peşinden gelen küçük küp arkadaş: arada zıplar, gece parlar, uzun süre durunca yanına çiçek diker.
10. **Şeker Yağmuru** — ara sıra gökten renkli şekerler yağar (Ayarlar'dan kapatılabilir).

Ayrıca: 5 biyom (Çayır, Orman, Çöl, Karlı Tepeler, Göl/Deniz kıyısı), ~10 dakikalık gece-gündüz,
suda yüzme, tek bloğa otomatik çıkma, kodla sentezlenen sesler ve ortam müziği, gece parlayan Işık Taşı.

## Kayıt

- Dünyalar IndexedDB'de tutulur: **tohum + değişen bloklar + eylem günlüğü + oyuncu konumu**.
- Her 30 saniyede bir ve uygulama arka plana geçince otomatik kaydedilir.
- **Dünyalarım**: oynat, adını değiştir, kopyala, sil, **📤 dosya olarak paylaş** (`.kupkup`, gzip ile sıkıştırılmış JSON),
  **📥 dosyadan yükle**. Böylece dünyalar cihazlar arasında taşınabilir.

## Mimari (kısaca)

```
src/world     Oyun durumu ve mantığı (Three.js'e bağımlı DEĞİL): bloklar, üretim, dünya, eylemler, oturum, fizik, ışın
src/render    Sadece durumu okuyup çizer: dokular, worker'da mesh, gökyüzü, efektler
src/net       Transport arayüzü + LocalTransport
src/input     Dokunmatik + klavye/fare
src/ui        HUD, menüler, logo, ikonlar
src/audio     Web Audio sentez sesleri
src/save      Kayıt biçimi (saf fonksiyonlar) + IndexedDB
src/features  Ayna, kapılar, Küpçük, şeker yağmuru, zaman makinesi
```

- Dünyadaki **her değişiklik bir Eylem**dir: `{ id, playerId, type: 'place'|'break'|'paint'|'set', pos, blockId, color?, time }`.
  Hepsi tek bir `applyAction()` fonksiyonundan geçer. Eylem günlüğü geri alma, zaman makinesi ve (ileride) ağ için kullanılır.
- Eylemler her zaman `Transport` üzerinden gider: tek oyuncuda `LocalTransport` mesajı kendine geri teslim eder.
- Dünya üretimi deterministiktir (aynı tohum = aynı dünya, her cihazda). Kayıt yalnızca tohum + değişiklikleri içerir.

## Kararlar

- **Proje yeri:** Çatı depodaki kurala uyarak oyun `kupkup/` klasöründe; depo adı `calisma-kutuphanesi` olduğu için `base` = `/calisma-kutuphanesi/kupkup/`.
- **Pages iş akışı:** Pages tek bir site yayınlar; Pattis'in adresi bozulmasın diye iş akışı bütün depoyu kopyalayıp yalnızca `kupkup/` yerine derlenmiş oyunu koyar.
- **Işık:** Gerçek ışık yayılımı yok; yüz yönüne göre gölgeleme + köşe gölgesi (ambient occlusion) + gün ışığı çarpanı. Işık Taşı ve kapılar kendinden parlar. Mobilde hızlı kalması için.
- **Greedy meshing:** Aynı doku/boya/gölgeye sahip yan yana yüzler birleştirilir; tek doku atlası shader'da `fract()` ile tekrarlanır.
- **Su:** Durgun, yarı saydam; üst yüzü biraz alçak. Akan su yok (şartnameye uygun).
- **Kazma süresi:** Yaratıcı modda bütün bloklar aynı hızda kazılır (dokunmatikte ~0.4 sn, masaüstünde ~0.25 sn). Ana Kaya (dünyanın tabanı) kırılmaz.
- **Ayna:** Ekseni açtığın anda durduğun bloğun ortasından geçer; ↔/↕ düğmesiyle eksen değişir. Kırma ve boyama da aynalanır (heykel yontmak için).
- **Kapılar:** 4 renk ayrı blok. Aynı renkten ikiden fazla kapı varsa sırayla (konuma göre sabit sıra) birbirine bağlanır. Kapılar katı değildir, içinden geçilir.
- **Balon:** Yükselme durumu dünyada (`World.floaters`) tutulur; geri al tuşu havadaki balonu da iptal eder. Kayıtta havadaki balon, varacağı yere konmuş olarak saklanır.
- **İksir:** Minik iken zıplama yüksekliği yine ~1.25 blok (yoksa hiçbir yere çıkamazdı); Dev iken 3 blok basamak çıkar.
- **Küpçük'ün çiçeği** de bir eylemdir (`playerId = <oyuncu>:kupcuk`), yani kayda ve zaman makinesine girer ama oyuncunun geri al listesini doldurmaz.
- **Zaman makinesi** günlüğü aynı tohumla yeni bir dünyaya baştan uygular; film hep gündüz oynar.
- **Çözünürlük:** FPS 28'in altına düşerse `pixelRatio` 0.15 adımlarla (en az 0.5) düşer, 55'in üstünde yavaşça geri çıkar.
- **Görüş mesafesi:** Dokunmatik cihazda 4, masaüstünde 8 parça (chunk); Ayarlar'dan 2–12.
- **Dosya biçimi:** `.kupkup` = gzip'li JSON (`CompressionStream`). Bu özelliği olmayan eski tarayıcılarda sıkıştırmasız JSON yazılır; içe aktarma ikisini de okur.
- **Kayıt anahtarları:** Son oynanan dünya `localStorage`'da (`kupkup.last`), ayarlar `kupkup.settings.v1`.
- **Hata ayıklama:** `window.kupkup.game` konsoldan oyun durumuna erişim sağlar (otomatik arayüz testleri için).

## Çok oyunculu aşama için yapılacaklar

Mimari hazır; ikinci aşamada:

1. `src/net/` altına `Transport` arayüzünü uygulayan bir **WebRTC transport** yaz (`trystero` ya da PeerJS'in ücretsiz sinyal sunucusu).
2. Ev sahibi dünyayı açınca 5 harfli bir **oda kodu** üret (yalnız A–Z ve 2–9, ör. `KX7PM`); en fazla 4 oyuncu.
3. Katılan oyuncuya `welcome` mesajıyla **tohum + `serializeEdits()`** gönder; istemci `applyEdits()` ile kurar.
4. **Ev sahibi yetkili:** istemciler eylemi ev sahibine yollar, ev sahibi `applyAction()` ile doğrular ve herkese yayınlar
   (`Session.receive()` zaten bu akışa uygun; istemcide yerel uygulama yerine yayını beklemek yeter).
5. Oyuncu konumları zaten saniyede ~10 kez `player` mesajı olarak gönderiliyor; uzak oyuncular için yumuşatmalı (interpolasyon)
   renkli karakter ve başının üstünde ad etiketi çiz (`PlayerRegistry`'ye `isLocal: false` oyuncu ekle).
6. Sohbet yok; yalnızca hazır mesajlar (“Buraya gel!”, “Harika!”, “Yardım et”) ve emojiler (`emote` mesajı).
7. Ana menüdeki “Birlikte Oyna — Yakında!” düğmesini oda oluştur / koda katıl ekranına bağla.
8. Geri al zaten oyuncu başına tutuluyor (`playerId`); zaman makinesi herkesin eylemlerini oynatır.
