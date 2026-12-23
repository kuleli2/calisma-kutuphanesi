# Pattis

Metroda tek elle oynanacak, **tamamen çevrimdışı**, **yalnızca yatay** mini oyun kutusu (PWA).
İçinde iki oyun var:

| Oyun | Ne yapıyorsun |
|---|---|
| **Metrodan Kaçış** | Yedi bölüm. **1. Bölüm:** koca kafalı, perçemli, patates burunlu kahramanımız **Lokma Lütfi** Ankara metrosunda koşuyor, dev patates Paris kovalıyor; Kızılay'da perondaki metroya atlayıp kaçarsın. **2. Bölüm:** Kayseri'de Erciyes Dağı'na yokuş yukarı tırmanırsın, bu sefer dev pastırma **Çemen Paşa** kovalıyor; zirveye (3.917 m) varınca yamaç paraşütüyle uçarsın. **3. Bölüm:** Karadeniz'de çay bahçelerinin arasından denize koşarsın, dev hamsi **Hamsi Reis** kovalıyor; balıkçı kayığıyla İstanbul'a geçersin. **4. İstanbul** (Simit Ağa), **5. Kapadokya** (Testi Paşa), **6. Antep–Urfa** (Lahmacun Efendi) ve **7. Final: Ankara** (hepsi birden) bölümleriyle eve dönersin. |
| **Dağınık** | Çocuk önde evi dağıtıyor, baba arkadan topluyor. Eşyayı sürükleyip doğru sepete at: OYUNCAK, ÇANTA (kitap/defter/kalem), GİYSİ. |

## Metrodan Kaçış nasıl oynanır
Menüde oyun kartının altındaki çiplerle istediğin bölümden başlarsın: **1 · Ankara Metrosu**, **2 · Erciyes**, **3 · Karadeniz**, **4 · İstanbul**, **5 · Kapadokya**, **6 · Antep–Urfa** veya **7 · Final: Ankara** (çipler yana kaydırılır). **Kilit:** başta yalnızca 1. bölüm açıktır; bir bölümü bitirince sonraki bölüm kalıcı olarak açılır (`mok_cerez_acik_bolum`). Kilitli çipe dokununca "Önce N. bölüm" uyarısı çıkar
(karta başka bir yerden dokunursan 1. bölüm başlar). Kilit yok.

- **Ekrana dokun** (ya da `Boşluk` / `↑`): zıpla. Havada ikinci zıplama **yok**.
- **Parmağını aşağı kaydır** (ya da `↓` / `S`): yere yatıp kay. Havadayken kaydırırsan hızla iner, yere değince kayarsın.
- **Zıplanacaklar:** bavul, turnike, ıslak zemin levhası ve **karşıdan yürüyen yolcular**.
- **Eğilinecekler:** tavandan sarkan sarı "EĞİL!" tabelası, kopup sarkan havalandırma borusu, duvardan çıkan
  **patlak su borusu** (fışkıran suya çarparsan "Islandın!").
- **Ampul patlaması:** 700 puandan sonra tünelde arada bir ampul patlar, ~2,5 sn karanlık olur; yalnızca kafa
  fenerinin ışığı ve Paris'in parlayan gözleri görünür (istasyonda, açık havada ve tren varken olmaz).
- **Patates atma:** 1.500 puandan sonra Paris arada bir kolunu kaldırıp "Al sana!" der ve arkadan küçük bir patates
  yuvarlar; üstünden zıpla. Çarparsan yavaşlarsın. Önde engel varken atmaz (adil olsun diye).
- **Yakalanınca:** Paris koşucuyu havaya kaldırır, çanta düşer, çerezler saçılır, "Yakaladım!" deyip güler; kamera yaklaşır.
- **Trene çarpınca:** koşucu savrulup Paris'in önüne sırtüstü düşer, başında yıldızlar döner, Paris "Hah hah!" der.
- **Karşıdan gelen tren:** önce sağda far yanıp söner, "TREN GELİYOR!" yazar. Zamanında zıplarsan trenin
  **çatısına** çıkar, üstünden koşup arkasından inersin (+50, çatıda çerezler var). Trenin önüne çarparsan oyun biter.
- Engele çarpınca yavaşlarsın ve Paris yaklaşır. Paris yakalarsa oyun biter.
- İstasyonlarda tavan engeli yok ama peronda yolcular yürür; duvarlarda uydurma reklam afişleri var.
- **Açık hava:** Bazı duraklar arasında tren tünelden çıkar (M1'in İvedik–Batıkent tarafı ve M3 her zaman, M2'de her üç arada bir).
  Arkada Ankara manzarası: Atakule, Kocatepe Camii, Anıtkabir, Ankara Kalesi, apartmanlar, bozkır tepeleri, kavaklar.
  Gök telefonun saatine göre değişir: 07–17 gündüz, 17–20 gün batımı, gece yıldızlar ve ışıklı pencereler.
  Açık havada tavan olmadığı için eğilme engelleri **güvercin sürüsü** (beyaz, yeşil boyunlu, kolay görünür) ve **kopup sarkan elektrik teli** olur;
  turnike yerine trafik konisi, ıslak zemin levhası yerine yuvarlanan bozkır otu çıkar.

## 2. Bölüm: Erciyes Dağı
- **1. bölümün sonu:** 11. durak **Kızılay**'da peronda kapıları açık bir metro bekler. Kapıya gelince içeri atlarsın (+500),
  kapılar kapanır, Paris trenin önüne vurur ("Dur! Aç kapıyı!"), tren kalkar, sen pencereden el sallarsın; ekran kararır
  ve skorun korunarak 2. bölüm başlar.
- **Dünya yokuş yukarı eğik** çizilir (gök ve uzaktaki Erciyes düz kalır); tırmandıkça Erciyes büyür, Kayseri ovası aşağıda kalır.
  Sol üstte yükseklik: 2.150 m'den 3.917 m'ye. Koşucunun başında ponponlu bere, boynunda atkı, ağzından buhar çıkar.
- **Kovalayan: Çemen Paşa** — çemen kabuklu, yağ damarlı dev pastırma dilimi; kocaman Kayseri bıyığı, tepesinde asma ipi.
  Belli bir ilerlemeden sonra arkadan **at nalı Kayseri sucuğu** yuvarlar ("Al sucuk!"). Yakalayınca "Yakaladım gari!".
- **Zıplanacaklar:** karlı kaya, kardan adam, slalom bayrakları, iki kaya, **yokuş aşağı hızla gelen kayakçılar**.
- **Eğilinecekler:** telesiyej koltuğu, alçaktan geçen **yamaç paraşütçüsü**, siyah **dağ kargaları**, buz sarkıtlı kaya çıkıntısı.
- **Ratrak:** trenin yerine karşıdan ratrak (kar düzleme aracı) iner; zamanında zıplarsan üstüne çıkarsın, çarparsan biter.
- **Tipi:** ampul patlaması yerine ara sıra tipi çıkar, birkaç saniye her yer beyaza bürünür, yalnızca koşucunun çevresi görünür.
- **Dinlenme noktaları** (istasyon yerine): Tekir Kapı, Hisarcık Kapı, Hacılar Kapı, Develi Kapı, Tekir Yaylası, Kartal Yuvası,
  Buzul Vadisi, Zirve Kampı. Kütük dağ evleri, uydurma Kayseri afişleri (mantı, sucuk ekmek, salep...), bekleyen kayakçılar.
  Yer adlarının bir kısmı ve yükseklikler oyun için uydurulmuştur.
- **Zirve:** Türk bayraklı taş yığını ve "ERCİYES 3.917 m" tabelası. Koşucu sevinçten zıplar, konfeti yağar; Çemen Paşa
  "Pöf... pöf..." diye yetişir, ayağı kayar, sırtüstü yokuş aşağı kayıp gider (+1000). Koşucu kırmızı-beyaz-sarı bir
  **yamaç paraşütüyle** havalanır, ekran kararır ve skor korunarak 3. bölüm başlar.
- 1. bölümden başlayıp 2. bölümde kaybedersen bitiş ekranında **"2. Bölümden Başla"** düğmesi çıkar.
- 2. bölüm daha zor başlar (`TUNE.lv2Head`): zorluk ve olay eşikleri bölüm içindeki ilerlemeye (`prog()`) bakar.

## 3. Bölüm: Karadeniz
- **Dünya denize doğru hafif yokuş aşağı eğik** (`slopeA()`); tepeler sıra sıra çay çalılarıyla kaplı, üstlerinde ahşap evler,
  çay kasası taşıyan **vargel** telleri, sürüklenen sis bantları. İlerledikçe ufuktaki Karadeniz büyür.
- **Kovalayan: Hamsi Reis** — kuyruğunun üstünde zıplayan dev hamsi: koyu mavi sırt, gümüş karın, kocaman balık gözü,
  kasket ve bıyık. Belli bir ilerlemeden sonra yerde çırpınarak kayan **yavru hamsiler** fırlatır ("Al hamsi!").
  Yakalayınca "Uy da, yakaladum!".
- **Zıplanacaklar:** çay çuvalı, üst üste çay kasaları, tahta çit, yolda yatan inek, sırtında çay sepetiyle gelen teyzeler.
- **Eğilinecekler:** telden sarkan vargel kasası, martı sürüsü, Anzer arıları.
- **Çay kamyonu:** tren/ratrak yerine karşıdan çuval yüklü "RİZE ÇAY" kamyonu gelir; zamanında zıplarsan çuvalların üstüne çıkarsın.
- **Sis:** tipi yerine ara sıra Karadeniz sisi ve çisenti basar, yalnızca koşucunun çevresi seçilir.
- **Dinlenme yerleri:** Rize Çay Bahçeleri, Ziraat Çay Bahçesi, Çamlıhemşin, Zil Kale, Ayder Yaylası, Uzungöl, Zigana, Sürmene.
  Taş-ahşap Karadeniz evleri, kahverengi turizm tabelası, semaverli çay ocağı, kasketli amcalar, yazmalı teyzeler;
  uydurma afişler (Rize çayı, hamsi tava, kuymak, mısır ekmeği, Anzer balı, kemençe kursu).
- **Sahil (son):** kumsal, "KARADENİZ" tabelası ve balıkçı kayığı. Hamsi Reis "Deniz! Deniz!" diye yetişir, koşucunun üstünden
  denize atlar ("Denuze döneyrum!"), kayığın ağına düşer ("Rast geldi!") (+1000). Koşucu kayığa atlar, skor korunarak 4. bölüm başlar.
- Önceki bölümden gelip 3. bölümde kaybedersen **"3. Bölümden Başla"** düğmesi çıkar. 3. bölüm en zor başlar (`TUNE.lv3Head`).

## 4. Bölüm: İstanbul
- **Kovalayan: Simit Ağa** — fesli, bıyıklı, yuvarlanan dev simit. Sahil yolu, Boğaz köprüsü, cami silueti.
- **Zıplanacaklar:** simit tezgâhı, sırtında yükle hamal, kedi, balık kovası, iskele boşluğu. **Eğilinecekler:** çamaşır ipi, martı sürüsü, fener dizisi.
- **Nostaljik tramvay** (Tünel–Taksim) karşıdan gelir; üstüne çıkılır. **Lodos:** karanlık yerine kâğıt ve yaprak uçuran rüzgâr, seni biraz geri iter.
- **Duraklar:** Sarıyer, Bebek, Ortaköy, Kadıköy İskelesi, Üsküdar, Eminönü, Karaköy, İstiklal Caddesi. **Son:** Galata Kulesi; martılar Simit Ağa'yı kapıp götürür.

## 5. Bölüm: Kapadokya
- **Kovalayan: Testi Paşa** — buharı tüten dev testi kebabı çömleği. Dünya hafif yokuş, peri bacaları, gökyüzünde balonlar.
- **Zıplanacaklar:** çömlek, peri bacası taşları, ATV'ler (hızlı gelir). **Eğilinecekler:** alçalan balon sepeti, güvercinler.
- **Balon sepetleri** tren yerine gelir; üstlerine çıkılır. **Yeraltı şehri:** karanlıkta duvarlarda meşaleler.
- **Son:** balon kalkış alanı; sepete atlarsın, balon yükselir, Testi Paşa peşinden zıplar, düşüp kırılır ("Çat!").

## 6. Bölüm: Antep–Urfa
- **Kovalayan: Lahmacun Efendi** — limonlu, dönen dev lahmacun; fıstık ve isot fırlatır.
- **Zıplanacaklar:** bakır kazanlar, fıstık çuvalları, deve, satıcılar. **Eğilinecekler:** bakır sarkıtlar, güvercinler.
- **Fıstık traktörü** tren yerine gelir. **Serap:** karanlık yerine sıcak hava dalgası, görüş bulanır.
- **Duraklar:** Gaziantep Kalesi, Bakırcılar Çarşısı, Zeugma, Halfeti, Birecik, Balıklıgöl, Harran, Urfa Çarşısı.
  **Son:** Göbeklitepe; Lahmacun Efendi taş sütuna çarpıp dürüm olur.

## 7. Bölüm: Final, Ankara
- **Hepsi birden** kovalar: Paris önde, arkasında Simit Ağa, Testi Paşa, Lahmacun Efendi, Hamsi Reis ve Çemen Paşa.
  Fırlatılanlar karışık (simit, hamsi, fıstık…). Otobüs tren yerine gelir; karanlıkta elektrik kesilir.
- **Duraklar:** Ulus, Hamamönü, Kızılay Meydanı, Kuğulu Park, Tunalı Hilmi, Atakule, Ayrancı, Evin Sokağı.
- **Son:** eve girip kapıyı kaparsın, kovalayanların hepsi kapıda sıkışır (+1000, final bonusu +2000). Oyun "kazandın" ekranıyla biter.

Her bölümün metinleri ve ayarları `game.ts` içindeki `LV` tablosundadır; her bölümün kendi müziği vardır (İstanbul Re minör,
Kapadokya darbukalı Uşşak, Urfa davul-zurna Hicaz, final hızlı ana tema).

## Lokma Lütfi: hikâye, yıldızlar, albüm
- **Kahraman: Lokma Lütfi.** Kocaman burnu kilometrelerce öteden yemek kokusu alır; gittiği her yerde oranın meşhur
  yemeğinden bir lokma aşırır, lokması alınan yemek canlanıp peşine düşer.
- **Hikâye girişi:** 1. bölüm ilk kez açılınca 4 karelik çizgi roman (Lütfi kokuyu alır → Paris'in patates arabasından
  kızartma aşırır → Paris kızar → metroya kaçış). Dokununca kare geçer, "Atla" ile geçilir. Menüdeki **📖 Hikâye**
  düğmesi yeniden gösterir (`mok_hikaye_goruldu`). Her bölümün başındaki bantta Lütfi'nin o bölümde ne aşırdığı yazar.
- **Laflar:** koşarken 14–23 saniyede bir Lütfi kısa bir laf eder ("Bir lokmaydı yahu!", bölüme özel laflar).
- **Yıldızlar:** bölüm bitince o bölümde toplanan çereze göre 1–3 yıldız (`STAR_COOKIES`: 1. bölümde 190 ve 250, diğerlerinde 125 ve 165 çerez; hatasız bot ~280 ve ~180–200 toplar); en iyisi saklanır
  (`mok_cerez_yildiz_N`) ve menüdeki bölüm çipinde görünür.
- **Albüm (🃏):** her bitirilen bölümün kovalayanının kartı açılır (adı, komik sözü, yıldızları); 7. kart Lütfi'nin kendisidir.
  Kilitli kartlar siyah gölge olarak görünür.
- **Final sonu:** kovalayanlar kapıda sıkıştıktan sonra Lütfi kapıyı açar, özür diler ve herkesi sofraya davet eder:
  "Aşırmak yok, paylaşmak var!"

## Sesler
Hiç ses dosyası yok; müzik ve efektler `src/core/audio.ts` içinde Web Audio ile kodda üretilir (internetsiz çalışır).
- **Kovalamaca müziği:** 8-bit, La minör (Am–F–G–E). 2. bölümde Re Hicaz makamında Anadolu havası, 3. bölümde kemençe gibi hızlı onaltılıklarla horon havası. Oyun hızlandıkça ve Paris yaklaştıkça tempo artar, davul sıklaşır.
- **Paris yaklaşınca:** kalp atışı ve homurtu; yakalayınca "Ham!".
- **Efektler:** zıplama, kayma, iniş, çerez (art arda toplayınca sesi incelir), engel, yolcu, durak zili (ding-dong-ding),
  tren kornası ve gürültüsü, çatıya iniş, trene çarpma, güvercin kanadı, su sıçraması,
  ampul patlaması, patates yuvarlanması, Paris'in kahkahası, tren freni, metro kapısı ve kalkış, tipi rüzgârı, ratrak,
  kayakçı vınlaması, zirve fanfarı, Çemen Paşa'nın kayışı, martı çığlığı, arı vızıltısı, çırpınan hamsi, sis ve çisenti, kamyon kornası, rekor ve kaybetme sesleri. Dağınık'ta doğru/yanlış sepet ve katlama sesi.
- Sağ üstteki **🔊** düğmesi sesi açar/kapatır (tercih `mok_sound` anahtarında saklanır). Mola ekranında ve uygulamadan çıkınca ses susar.
- Tarayıcılar sesi ancak ilk dokunuştan sonra açar; bu yüzden yükleme ekranı sessizdir.

## Titreşim
`src/core/haptics.ts`. Engele çarpınca, yolcuya çarpınca, tren gelirken (üç kısa), trenin çatısına inince, trene çarpınca,
Paris yakalayınca ve durak geçince titrer; Dağınık'ta doğru/yanlış sepet ve "Süper Baba" kombosunda.
Menüde ve mola ekranında sağ üstteki **📳** düğmesiyle kapatılır (`mok_titresim`). iPhone titreşimi desteklemediği için
orada düğme hiç görünmez.

## Metrodan Kaçış zorluğu
Zorluk sayıları `src/games/cerez-kacisi/game.ts` içindeki `TUNE` tablosunda. Oyunu otomatik oynayan bir botla
ölçüldü (bot artık eğilmeyi ve trene çıkmayı da biliyor):

| Bot | Ortanca süre | Ortanca skor | En uzun |
|---|---|---|---|
| Hiç hata yapmayan | ~4 dk | ~8.700 | 14 dk |
| İyi oyuncu (engellerin %5'inde geç kalır) | ~2 dk | ~4.200 | 6 dk |
| Ortalama oyuncu (%12) | ~1,5 dk | ~2.800 | 2,5 dk |

Önceki sürümde (çift zıplamalı) 25.000 puan geçilebiliyordu; bu ayarla oraya ancak neredeyse kusursuz uzun bir oyunla
varılır.

Bölüm sonlarına ulaşma (bot, 852×393): hatasız bot Kızılay'a ~2:55'te, zirveye 2. bölümden başlayınca ~1:50'de,
1. bölümden başlayınca ~4:55'te varır. İyi oyuncu botu (%5 hata) 1. bölümü 20'de ~6, 2. bölümü 20'de ~5 kez bitirir. 3. bölüm: hatasız bot 10'da 9 kez ~1:50'de denize varır, iyi oyuncu botu 20'de ~8 kez. 4–7. bölümler: hatasız bot 8'de ~7 kez ~1:50'de sona varır, iyi oyuncu botu 12'de 1–3 kez.

Zorluk çarpanı `TUNE.ease` (0.95, tüm bölümler %5 kolay) ve `TUNE.easeFinal` (0.90, final %10 kolay): `difficulty()` ve Paris'in temel baskısı bununla çarpılır. Ekranda hızlı yanıp sönen ışık yoktur (karanlık yavaşça kalkar, uyarılar yumuşak nabızla parlar).

Patatesler `potScore`/`pot0`/`pot1`, karanlık `darkScore` ile ayarlanır. Dikkat: Paris'in baskısı (`p1`) çok hassas; 12'den 14'e çıkınca hatasız bot bile 2 dakikada yakalanıyor.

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
src/core/audio.ts               ses motoru: müzik + efektler (dosyasız, kodla üretilir)
src/core/haptics.ts             titreşim desenleri + aç/kapa
src/games/cerez-kacisi/game.ts  Metrodan Kaçış (oyun, çizimler, TUNE zorluk tablosu)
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
| `mok_sound` | `0` ise ses kapalı |
| `mok_titresim` | `0` ise titreşim kapalı |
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

**Güncelleme:** Uygulama her açılışta ve uygulamaya her dönüşte yeni sürümü arar; bulursa oyun ortasında değilseniz
kendini yeniler (oyun ortasındaysanız menüye dönünce). Menünün sol alt köşesinde sürüm numarası yazar
(`src/core/config.ts` → `APP_VERSION`, `sw.js` → `CACHE` ile aynı numara olmalı).

**İnternetsiz:** İnternet varken bir kez açmanız yeterli. Sonra uçak modunda da açılır, rekorlar telefonda kalır.

## Yatay test kontrol listesi (telefonda)
- [ ] Uygulama açılıyor: yükleme ekranı, sonra (ilk seferde) karşılama, sonra menü
- [ ] Eski Metrodan Kaçış rekoru menüde görünüyor
- [ ] Metrodan Kaçış: dokununca zıplıyor, aşağı kaydırınca kayıyor; tren uyarısı görünüyor, çatısına çıkılabiliyor
- [ ] Dağınık: sürüklenen eşya parmağın üstünde görünüyor, kaplar kolay tutturuluyor (üzerine gelince büyüyüp parlıyor)
- [ ] Kıyafete çift dokununca katlanıyor; katlamadan atınca "Önce katla!" çıkıyor
- [ ] Oyun sırasında telefonu dikey çevirince oyun duruyor, "Telefonu yan çevir" çıkıyor
- [ ] Yataya dönünce 3-2-1 sonrası kaldığı yerden devam ediyor
- [ ] Çentikli ekranda skor, duraklat düğmesi ve sepetler çentiğin altında kalmıyor
- [ ] Uygulamadan çıkıp dönünce oyun "Mola" ekranında bekliyor
- [ ] Uçak modunda açılıyor, iki oyun da oynanıyor, rekorlar duruyor
- [ ] Menüye 5 kez girip çıkınca oyun yavaşlamıyor
