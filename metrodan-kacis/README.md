# Metrodan Kaçış

Metroda yolculukta oynanacak, **tamamen çevrimdışı** çalışan bir telefon oyunu (PWA).

Sırtında laptop çantası olan adam metro tünelinde koşuyor. Arkasından dev patates adam
**Paris** geliyor. Çerezleri topla, engellerden zıpla, Ankara metrosunun durak durak ilerle!

## Nasıl oynanır
- **Ekrana dokun** (bilgisayarda tıkla ya da `Boşluk` tuşuna bas): zıpla.
- Havadayken bir daha dokunursan **çift zıplarsın**.
- **Çerez:** +10 puan verir ve Paris'i biraz geri iter.
- **Engeller** (bavul, turnike, ıslak zemin levhası): çarparsan yavaşlarsın ve Paris yaklaşır.
- Sağ üstteki **Paris çubuğu** dolup kırmızıya dönerse dikkat et. Paris seni yakalarsa oyun biter.
- **Durak geçişi:** Her istasyonun peronunda engel yoktur, bonus çerezler vardır. Her durak +25 puan.
- **Güzergâh:** Koru → Kızılay (M2), Kızılay → Batıkent (M1), Batıkent → OSB-Törekent (M3).
  Hat sonuna gelince geri dönülür.
- Skor arttıkça oyun hızlanır, Paris daha çok bastırır.
- Sağ üstteki **II** düğmesiyle oyunu duraklatabilirsin. Uygulamadan çıkınca oyun kendiliğinden durur.

## Dosyalar
| Dosya | Ne işe yarar |
|---|---|
| `index.html` | Oyun sayfası ve ekranlar (karşılama, mola, oyun sonu) |
| `src/main.ts` | Bütün oyun kodu (TypeScript) |
| `main.js` | `main.ts`'nin derlenmiş hali. Sayfa bu dosyayı çalıştırır. |
| `sw.js` | Service worker: dosyaları telefona kaydeder, oyunu internetsiz açar |
| `manifest.json` | Ana ekrana eklenince görünen ad, ikon ve tam ekran ayarı |
| `icon.svg`, `icon-*.png` | Ana ekran ikonu (koddan üretildi; oyunun içinde hiç resim dosyası yok) |

Kayıtlar telefonun kendisinde (localStorage) tutulur:
- `metrodan_kacis_best` → rekor
- `metrodan_kacis_seen_intro` → karşılama mesajı bir kere gösterildi

## Bilgisayarda çalıştırma
Bu klasörde bir yerel sunucu başlatın ve tarayıcıda açın:

```bash
cd metrodan-kacis
python3 -m http.server 8000
# ya da: npx serve .
```
Ardından tarayıcıda `http://localhost:8000` adresini açın.
(Dosyaya çift tıklayarak açarsanız oyun yine çalışır, ama çevrimdışı kayıt devreye girmez.)

### Kodu değiştirdikten sonra
```bash
cd metrodan-kacis
npx tsc -p .          # src/main.ts → main.js
```
Değişikliğin telefonlara ulaşması için `sw.js` içindeki `CACHE` adını artırın
(örn. `metrodan-kacis-v2`). Durak listesi `src/main.ts` içindeki `DURAKLAR` dizisindedir.

## Telefona yükleme (ana ekrana ekleme)
Telefonun oyunu indirebilmesi için oyunun bir kez **https** adresinden açılması gerekir.
Bu depo herkese açık olduğundan en kolay yol **GitHub Pages**:

1. GitHub'da depoya girin: **Settings → Pages**.
2. "Source" kısmında **Deploy from a branch**, dal olarak **main**, klasör olarak **/ (root)** seçip kaydedin.
3. Birkaç dakika sonra oyun şu adreste açılır:
   `https://kuleli2.github.io/calisma-kutuphanesi/metrodan-kacis/`

**Android (Chrome):**
1. Yukarıdaki adresi Chrome'da açın, yükleme ekranı bitene kadar bekleyin.
2. Sağ üstteki **⋮** menüsünden **"Ana ekrana ekle"** ya da **"Uygulamayı yükle"** seçin.
3. Ana ekrandaki **Metrodan Kaçış** ikonuna dokunun. Oyun tam ekran açılır.

**iPhone (Safari):**
1. Adresi **Safari**'de açın (Chrome'da bu seçenek yok).
2. Alttaki **Paylaş** düğmesine (kare ve yukarı ok) dokunun.
3. **"Ana Ekrana Ekle"** seçeneğini seçip **Ekle**'ye basın.

**İnternetsiz kullanım:** Oyunu internet varken **bir kez** açmanız yeterli. Sonra metroda
uçak modundayken bile ana ekrandaki ikondan açılır. Rekorunuz telefonda kalır.
