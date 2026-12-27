# 4D Yapım Simülasyon Motoru – Kullanım Kılavuzu

Motor, bir projenin dosyalarını okuyup iş programına bağlı 4D yapım simülasyonunu kendisi kurar. Projeye özel kod yazılmaz. Paketi değiştirirsen model de değişir.

## Kısa yol: Şakül projesinden

1. Şakül'de projeyi aç, Planlama › 4D Model › **4D modeli aç**.
2. DXF'leri seç: kat planları, kalıp planları, vaziyet, kesit, görünüş. Hepsi tek dosyada da olabilir. DWG'yi önce DXF olarak kaydet.
3. Okunan kat sayısı, alan, yükseklik ve arsayı kontrol et. Her değerin yanında nereden geldiği yazar: çizimden, kesitten, elle, varsayım. Yanlışı düzelt.
4. Programdaki işlerin modelde doğru parçaya bağlandığına bak, **Modeli kur**.

İyi okunması için: pafta altında başlık (“ZEMİN KAT PLANI”, “2-5. KAT PLANI”, “VAZİYET PLANI”, “A-A KESİTİ”), duvar, pencere, kolon ve arsa sınırı ayrı katmanlarda, kesitte kot yazıları. Katman adı tanınmazsa ekrandan seçilir.

Kat yüksekliği yalnız kesitten ya da elle girilir. Temel kalınlığı, cephe ayrıntısı, tesisat, tefriş ve peyzaj temsilîdir.

### Hangi belge neyi sağlar

| Belge (DXF) | Modele ne katar | Yoksa |
|---|---|---|
| Kat planları | Dış sınır, duvar, oda, kapı, pencere, merdiven | Ölçüden dikdörtgen kütle |
| Kalıp planları | Kolon, perde ve kirişin gerçek yeri; yazılıysa kiriş yüksekliği ve döşeme kalınlığı | Kolon yeri mimari plandan, kiriş temsilî |
| Kesit | Kat yükseklikleri, bodrum derinliği | Görünüşteki kotlar ya da elle |
| Vaziyet | Arsa sınırı, binanın yeri ve yönü | Binanın çevresinde varsayım arsa |
| Görünüş | Pencere alt ve üst kotu | 0,90 ve 2,20 m |
| Render, fotoğraf (JPG, PNG) | Cephe rengi seçimi, karşılaştırma. Görselden bina çizilmez. | |

Belge sonradan eklenebilir: **Çizimler ve ayarlar** › **Dosya ekle**, sonra **Modeli güncelle**. Neyin değiştiği ekranda yazar, elle yaptığın düzeltmeler kalır. Yalnız elle yazılan arsa alanı, vaziyet planı gelince kalkar.

### Baza ve kuleler

- **Tek planda:** “2-6. KAT PLANI” çiziminde kuleler ayrı parçalar hâlindeyse baza ve kuleler kendiliğinden ayrılır.
- **Ayrı paftada:** kule paftasının başlığı “KULE 1 2-6. KAT PLANI”, bazanınki kule adı olmadan “ZEMİN KAT PLANI” gibi olmalı. Kule, kolonları çakıştırılarak bazaya oturtulur. Kolon düzeni birden çok yere uyuyorsa uyarı çıkar, yeri tablodan düzeltilir.
- **Çizim yokken:** “Yapı biçimi” olarak baza ve kuleleri seç; her kulenin kat sayısını, ölçüsünü ve yerini tabloya yaz.

Programda “Kule 1 5. kat betonarme” gibi yazılan satır yalnız o kuleye, “5. kat betonarme” bütün kulelere bağlanır.

### Kat yükseklikleri, bodrum, izolatör

Her katın yüksekliği “Kat kat yükseklik ve kullanım” tablosundan ayrı yazılabilir. Planı olmayan bodruma otopark, teknik kat ya da sığınak denebilir. İzolatör varsa bakım katının bodrum sayısına dâhil olup olmadığı sorulur. Dâhilse en alt bodrum kullanılan kat sayılmaz, izolatörler oraya konur. İzolatör yalnız temelin üstünde olabilir; bodrum üstü ya da ara kat izolasyonu modellenmez.

### Dış cephe

On cephe cinsi var; genel cephe, zemin kat ve kuleler ayrı seçilir, renkleri değiştirilebilir. Programda cephe karkası, doğrama, kaplama, güneş kırıcı ve korkuluk ayrı satırsa modelde de ayrı ilerler. Derz düzeni temsilîdir.

### Hastane projeleri

Proje tipi “Sağlık” ise şunlar da modele girer: sismik izolatör, radyasyon zırhlaması, medikal gaz, ameliyathane ve yoğun bakım temiz odası, tıbbi cihazlar, çatı klima santralleri, helikopter pisti, trafo, jeneratör ve oksijen tankı. İzolatör ve pist, programda satırı varsa kendiliğinden gelir; kurulum ekranından da açılıp kapanır.

Yeni hastane projesi, tedarikten teslime kadar gruplanmış örnek bir yapım programıyla açılır. Süreler büyük bir hastaneye göre tahmindir; kendi projene göre düzelt. “4D Model” sayfasındaki “Katlara böl” kaba yapıyı kat kat ayırır. Çizimdeki kat sayısını yaz.

Programda “Cephe iskelesi kurulması” ve “Cephe iskelesi sökülmesi” satırları varsa iskele modelde kurulup sökülür (her bina tipinde).

Odalar plandaki mahal adından tanınır (AMELİYATHANE, YOĞUN BAKIM, MR, TOMOGRAFİ, RÖNTGEN, HASTA ODASI). Plan verilmezse örnek bir hastane düzeni kurulur. Cihaz, yatak, izolatör sayısı ve teknik sahanın yeri temsilîdir.

Aşağısı, örnekteki gibi elle hazırlanan ayrıntılı proje paketi içindir.

## 1. Proje paketi

Dosyaları sayfadaki **Proje paketi yükle** düğmesiyle birlikte seç ya da tek bir .zip içinde ver.

| Dosya | Zorunlu | İçerik |
|---|---|---|
| `proje.json` | Evet | Proje bilgisi, saha, zemin, geoteknik, bodrum, bloklar, peyzaj, altyapı, olaylar |
| Kat planları `.dxf` | Kule tipi bloklar için | Her plan tipi için bir dosya (`planlar` bölümünde adı yazılır) |
| İş programı `.xml` veya `.xlsx` | Evet | MS Project XML (Dosya › Farklı Kaydet › XML) ya da Excel |
| Mahal listesi `.xlsx` | Önerilir | `Mahal_Listesi` ve `Malzeme_Tanimlari` sayfaları |

DWG doğrudan okunmaz. AutoCAD'de **Farklı Kaydet › DXF** ile kaydet (ASCII DXF).

## 2. proje.json

Örnek dosya pakette var; aynı yapıyı koruyarak değerleri değiştir. Birim metredir. Saha koordinatlarında x doğuyu, z güneyi gösterir; planın yukarısı kuzeydir.

- **proje:** ad, kod, yer, `enlem`, `boylam`, `saat_dilimi` (güneş hesabı için), başlangıç tarihi.
- **saha:** `parsel` köşeleri, yollar, komşu kütleler `[x0,x1,z0,z1,yükseklik]`, şantiye kapısı ve tesisleri, `sehir_cevresi` (temsilî şehir dokusu).
- **zemin:** `yeraltisuyu` kotu ve `tabakalar` (ad, üst, alt, renk). Kesit görünümünde bu tabakalar çizilir.
- **geoteknik:** kazı alanı ve kademeleri, radye kotları, iksa, jet grout, ankraj, su çekme, çekme kazığı, radye döküm bölgeleri. Projende olmayan bölümü silebilirsin.
- **bodrum:** alan, alt kot, kolon aksları, makine dairesi, rampa.
- **planlar:** plan tipi adı → `dosya`, `ayak_izi` `[u0,u1,v0,v1]`, isteğe bağlı `birim` (`m`, `cm`, `mm`).
- **bloklar:**
  - `tip: "kule"`: plan, `yerlesim` (`x0`, `z0`, `aci`, `ayna`), kat sayısı, kat yükseklikleri, döşeme kalınlığı, cephe (`giydirme`), çatı ekipmanı, kazıklar, vinç konumu. `zemin_kat: "plan"` yazılırsa zemin kat da plandan kurulur, yazılmazsa lobi olarak modellenir.
  - `tip: "basit"`: alan, kat yüksekliği, kolon aksları, `vitrin` cephe.
- **peyzaj:** alanlar (`sert`, `cim`, `yol`, `oyun`), ağaç dizileri ve alanı (çınar, ıhlamur, akçaağaç, servi, karışık), aydınlatma, banklar.
- **altyapı:** yedi ağın bağlantı noktaları (kanalizasyon, yağmur suyu, içme suyu, yangın hidrantı, doğalgaz, enerji, telekom), trafo, hidrantlar.
- **tesisat:** otomatik üretim açık mı, hangi sistemler, bodrum ve çatı ekipmanı.
- **olaylar:** kod, tarih, başlık, konum `[x,y,z]`, özet. Hak talepleri, değişiklikler ve uygunsuzluklar tarihinde modelde bayrakla görünür.

## 3. DXF katman standardı

| Katman | İçerik | Diğer kabul edilen adlar |
|---|---|---|
| DUVAR | Duvarlar, kapalı çokgen (kalınlık < 14 cm ise alçı levha sayılır) | WALL, A-WALL |
| PERDE | Betonarme perdeler | SHEAR, BETONARME |
| KOLON | Kolonlar | COLUMN, A-COLS, S-COLS |
| KAPI | Kapı kanadı (çizgi) + açılım yayı (ARC) | DOOR, A-DOOR |
| PENCERE | Pencere çizgileri | WINDOW, A-GLAZ |
| MERDIVEN | Merdiven | STAIR |
| ASANSOR | Asansör kuyusu | ELEV, LIFT |
| SAFT | Tesisat şaftı | SHAFT |
| BACA | Havalandırma bacası | VENT |
| BALKON | Balkon döşemesi | BALCONY |
| TEFRIS | Mobilya ve vitrifiye (dikdörtgen, daire) | FURN, MOBILYA |
| YAZI | Mahal adları | MAHAL, ROOM |

Bloklar (INSERT) açılarak okunur.

Odalar, duvar, kapı ve pencerelerden **tarama ile kendiliğinden bulunur**. Oda adı mahal listesindeki adla aynı ya da benzer olmalı. Kapısız açık planlar (salon + mutfak + antre) oda etiketlerine göre bölünür.

## 4. İş programı ve eleman kodları

Her iş kalemi modeldeki bir elemana **eleman kodu** ile bağlanır:
- **Excel'de:** `Eleman Kodu` sütunu.
- **MS Project'te:** `Text1` alanı, takma adı "Eleman Kodu".

Kod boş bırakılırsa motor görev adından eşleştirir. Örneğin "A blok 5. kat şap" → `A.05.SAP`.

| Kod | Anlamı |
|---|---|
| `SAHA.MOBIL`, `SONDAJ` | Şantiye kurulumu, sondaj |
| `IKSA`, `IKSA.BASLIK`, `JETGROUT`, `KAZIK.<blok>`, `CEKME`, `SUCEKME` | Geoteknik |
| `KAZI.1`, `KAZI.2` …, `ANKRAJ`, `GROBETON`, `YALITIM.TEMEL`, `RADYE` | Kazı ve temel |
| `BODRUM.KABA` / `.YALITIM` / `.DOSEME` / `.MAKINE` / `.INCE` | Bodrum |
| `<blok>.<kat>.KABA` | Kat kaba yapı, ör. `A.05.KABA` |
| `<blok>.<kat>.<iş>` | İş: DUVAR, TESKABA, TEST, SIVA, SAP, TAVAN, DSERAMIK, ZKAPLAMA, BOYA, DOGRAMA, SONMONTAJ, MOBILYA |
| `<blok>.*.<iş>` | Bloğun tüm katları, süre boyunca alttan üste sırayla |
| `<blok>.CEPHE`, `.CATI`, `.CATI.EKIPMAN`, `.ASANSOR`, `.TES.DUSEY` | Blok işleri |
| `ALTYAPI.<ağ>` | KANALIZASYON, YAGMUR, ICMESUYU, YANGIN, DOGALGAZ, ENERJI, TELEKOM |
| `PEYZAJ.<iş>` | SERT, YESIL, AGAC, DONATI |
| `TEST`, `ISKAN`, `KABUL` | Devreye alma, iskân, kabul |

**Plan ve gerçekleşen:** `Gerçekleşen %` (ve isteğe bağlı gerçekleşen başlangıç/bitiş) doldurulursa Yapım sekmesinde **Gerçekleşen** modu açılır. Model gerçek durumu gösterir, geride kalan işler kırmızı işaretlenir.

## 5. Mahal listesi

- **Mahal_Listesi:** Mahal, Bölüm, Net alan, Döşeme, Süpürgelik, Duvar, Tavan, Kapı (malzeme kodlarıyla).
- **Malzeme_Tanimlari:** Kod, Grup, Teknik tanım, Standart, Marka, Ürün / seri, isteğe bağlı **Renk** (#rrggbb).

Doku tanımdaki kelimelerden üretilir:
- **Tür:** parke, porselen, mermer, halı, epoksi, boya…
- **Karo ölçüsü:** ör. "60×120".
- **Renk:** kemik, gri, beyaz… Renk sütunu doluysa o kullanılır.

## 6. Sayfanın sekmeleri

- **Yapım:** Genel ilerleme, o tarihte devam eden işler, program özeti.
- **Katmanlar:** Zemin, geoteknik, taşıyıcı, cephe, iç mekân, tesisat, peyzaj, altyapı, şantiye, çevre, olaylar, vinç erişim çemberi. Zemin saydam modu (altyapı röntgeni) de burada.
- **Katlar:** Blok ve kat seçimi; seçilen katın üstü, döşemesi ve cephesi gizlenir. Kamera: kata yukarıdan bak, daireye gir, ıslak hacim, tesisatı göster. Ayrıca mahallerin ürünleri.
- **Tesisat:** 10 sistemi tek tek aç/kapat. Röntgen modunda tavan kapandıktan sonra da görünür; "yalnız tesisat" modu da var.
- **Güneş:** 4D tarihi ya da sabit gün (21 Aralık / 21 Mart / 21 Haziran / 23 Eylül) ve saat. Güneş batınca gece aydınlatması açılır.
- **Kesit:** Enine, boyuna, yatay; konum kaydırıcısı.
- **Olaylar:** Listeden tıkla, model o tarihe ve yere gider.
- **Proje:** Yükleme raporu, şablonlar, GLB dışa aktarma, katman ve kod tabloları.

**Alt çubuk:** Oynat; hız (1–50 gün/sn); aktif işi takip eden kamera; kamera dönüşü; görünümler; yüksek kalite; 4K görsel.

Modelde herhangi bir elemana tıklayınca **bilgi kartı** açılır: ürün, iş kalemi, tarihler ve ilerleme.

## 7. Blender ile gerçekçi görsel
Blender 5.3 ile denendi. `--gok` gökyüzü ışığını ayarlar (varsayılan 0.14); görüntü koyuysa artır.

1. Sayfada istediğin tarihe ve kamera açısına gel, **Proje › Sahneyi GLB olarak indir**.
2. Komut satırında: `blender -b -P render_4d.py -- sahne.glb cikti.png --ornek 256 --genislik 3840 --yukseklik 2160 --gpu`
3. Kamera, güneş yönü ve tarih GLB'den okunur. Gökyüzü fiziksel modelle kurulur, cam ışık iletir.

Ekran kartı olan bir bilgisayarda (`--gpu`) 4K birkaç dakika sürer; işlemciyle çok daha uzun sürer.

## 8. Sınırlar

- **Tesisat güzergâhları temsilîdir:** Kat içi güzergâhlar mekanik/elektrik projesi olmadığında plandan (şaftlar, ıslak hacimler, koridor) otomatik üretilir. Tasarım yerine geçmez.
- **Tefriş yaklaşık kurulur:** Tefriş çizimleri oda tipine ve boyutuna göre yatak, kanepe, dolap, vitrifiye gibi nesnelere çevrilir; bu çeviri yaklaşıktır.
- **Peyzajın ayrıntısı proje.json kadardır:** Peyzaj proje.json'daki tanımla kurulur; ayrıntılı bir peyzaj projesi varsa onu oraya aktarman gerekir.
- **Gerçek bir BIM modeli değildir:** Bu bir 4D yapım simülasyonu ve görselleştirme aracıdır. Çakışma analizi yapmaz.
