# 03 – Dedektiflik ve Vaka Motoru

Projenin kalbi budur. Amaç: **Gerçek sabit, anlatım esnek, oyuncu bilgisi ayrı.**

## 1. Üç bilgi katmanı

| Katman | Kim görür | İçerik |
|---|---|---|
| **Gerçek (vaka planı)** | Yalnızca sunucu | Fail, yöntem, motivasyon, tam zaman çizelgesi, delillerin gerçek anlamı, doğru çözüm |
| **Oyun durumu** | Sunucu (oyunculara süzülerek) | Hangi tur, hangi bayraklar, hangi deliller bulundu, şüpheli tutumları |
| **Oyuncu dosyası** | İki oyuncu | Bulunan delillerin *görünen* açıklaması, ifadeler, ziyaret edilen yerler, oyuncuların kendi hipotez ve bağlantıları |

Gerçek katmanı tarayıcıya **hiçbir zaman** gönderilmez. Bu, veritabanı yetkilendirmesiyle (RLS) zorunlu hâle getirilir (bkz. 04).

## 2. Vaka planı yapısı

Her vaka bir JSON dosyası olarak yazılır, doğrulanır ve veritabanına yüklenir.

```jsonc
{
  "id": "paris-01",
  "baslik": "Gece Pusulası",
  "sehir": "Paris",
  "gercek": {
    "fail": "suspect_restorator",
    "yardimci": null,
    "motivasyon": "…",
    "yontem": "…",
    "zaman_cizelgesi": [ { "saat": "21:40", "olay": "…", "kim": "…" } ],
    "cozum_ozeti": "…"
  },
  "supheliler": [
    { "id": "suspect_restorator", "ad": "…", "gorunen_rol": "…",
      "ifade": "…", "gercek_rol": "fail", "yalanlari": ["…"] }
  ],
  "deliller": [
    { "id": "ev_uv_iz", "tur": "fiziksel", "gorunen_aciklama": "…",
      "gercek_anlam": "…", "kilit": true, "yaniltici": false,
      "bulunma_yollari": ["node_04_a", "node_06_b"] }
  ],
  "baglantilar": [
    { "a": "ev_uv_iz", "b": "ev_eldiven", "anlam": "…", "dogru": true }
  ],
  "dugumler": [ /* hikâye düğümleri, bkz. bölüm 3 */ ],
  "cozum": {
    "kim": "suspect_restorator",
    "nasil_anahtarlar": ["kopya", "restorasyon_kasasi"],
    "neden_anahtarlar": ["borc", "eski_usta"],
    "kilit_deliller": ["ev_uv_iz", "ev_kasa_kaydi", "ev_fatura"]
  },
  "ipuclari": { /* bkz. bölüm 7 */ },
  "buyuk_gizem": { "parca": "pusula_parcasi_1", "kosul": "ev_yildiz_sembolu bulunmalı" }
}
```

### Vaka planı doğrulama kuralları (otomatik test)

Bir vaka planı şu testlerden geçmeden oyuna giremez:
1. Her kilit delilin **en az 2** bulunma yolu var.
2. Hiçbir seçim dizisi, kilit delillerin tamamına ulaşmayı imkânsız hâle getirmiyor (tüm yollar simüle edilir).
3. Her şüphelinin ifadesi zaman çizelgesiyle ya tutarlı ya da **bilinçli** yalan olarak işaretli.
4. Her yanıltıcı ipucunu çürüten en az bir delil var.
5. Her düğümde tam 3 seçenek var ve her seçenek var olan bir düğüme gidiyor.
6. Çocuklara uygunluk kelime listesi taraması.

## 3. Hikâye düğümleri

Hikâye bir **düğüm ağı**dır (sınırlı dallanan, tekrar birleşen yapı). Sonsuz dallanma yoktur; yollar perde sonlarında birleşir.

```jsonc
{
  "id": "node_04",
  "perde": 2,
  "metin": "Restorasyon atölyesinin kapısı aralık…",   // yazarın temel metni
  "kosul": { "bayrak_yok": ["atolye_kapandi"] },
  "secenekler": [
    { "id": "node_04_a", "tur": "incele", "etiket": "Tezgâhtaki tozu UV fenerle incele",
      "gereken": { "ekipman": "uv_fener" },
      "etkiler": { "delil_ekle": ["ev_uv_iz"], "saat": "+20dk" },
      "sonraki": "node_05" },
    { "id": "node_04_b", "tur": "sorgula", "etiket": "Çırakla konuş",
      "etkiler": { "delil_ekle": ["ev_cirak_ifadesi"], "tutum": { "suspect_cirak": "isbirligi" } },
      "sonraki": "node_05" },
    { "id": "node_04_c", "tur": "git", "etiket": "Arka kapıdan avluya çık",
      "etkiler": { "yer_ac": ["avlu"], "bayrak_ekle": ["atolye_kapandi"] },
      "sonraki": "node_05b" }
  ]
}
```

- `gereken` koşulu sağlanmayan seçenek yerine aynı düğümün **yedek seçeneği** gösterilir; ekranda her zaman tam 3 seçenek olur.
- Etkiler **yalnızca sunucuda** uygulanır.

## 4. Soruşturma dosyası

| Bölüm | İçerik | Kim ekler |
|---|---|---|
| Fiziksel deliller | Nesne, iz, fotoğraf | Sistem |
| Dijital deliller | Kamera kaydı, e-posta, kart kaydı | Sistem |
| Şüpheliler | Profil, görünen rol, ifade, tutum | Sistem |
| Tanıklar | Kişi kartı | Sistem |
| Görüşmeler | Sorgu dökümleri | Sistem |
| Ziyaret edilen yerler | Mini harita / liste | Sistem |
| Zaman çizelgesi | Bilinen olaylar; oyuncu kendi olayını ekleyebilir | Sistem + oyuncu |
| Hipotezler | "Bence … çünkü …" | Oyuncu |
| Delil bağlantıları | İki delil arasında çizgi + gerekçe | Oyuncu |
| Çözülmemiş sorular | Sistemin açık soruları + oyuncu soruları | Sistem + oyuncu |

### Delil bağlantıları
- Oyuncu iki delili seçip "Bunlar bağlantılı çünkü…" yazar.
- Sistem bağlantıyı vaka planındaki `baglantilar` listesiyle karşılaştırır:
  - Planda **doğru** bağlantı varsa: ekranda yeşil çizgi + küçük ödül. (Anlamı açıklanmaz, yalnızca "Güçlü bağlantı" denir.)
  - Planda yoksa: gri çizgi, "Henüz doğrulanamadı". Ceza yok.
- Ortak önerir, diğeri "katılıyorum" diyebilir.

## 5. Teori ve çözüm

Teori Panosu, kilit delillerin en az %60'ı bulununca **veya** son tura gelinince açılır.

### Teori formu
1. **Kim?** Şüpheli listesinden seçim.
2. **Nasıl?** Yöntem kartlarından seçim (5–6 kart, 2'si doğru) + isteğe bağlı serbest açıklama.
3. **Neden?** Motivasyon kartlarından seçim (4–5 kart, 1–2'si doğru) + serbest açıklama.
4. **Hangi deliller?** Dosyadan en çok 5 delil seçimi.

Kartlı yapı küçük oyuncunun da katılmasını sağlar; serbest metin büyük oyuncunun ayrıntılı düşünmesine yer açar.

### Onay akışı
`Taslak (Oyuncu A)` → `Ortağın onayı bekleniyor` → `Oyuncu B: Onayla / Değişiklik iste` → `Gönderildi`
Teori gönderimi **tur sırasından bağımsızdır**; ama iki onay şarttır.

### Puanlama (100 puan)

| Bileşen | Puan | Nasıl |
|---|---|---|
| Kim | 35 | Doğru fail |
| Nasıl | 20 | Doğru yöntem kartları (kart başına 10, yanlış kart −5, alt sınır 0) |
| Neden | 15 | Doğru motivasyon kartı |
| Deliller | 30 | Kilit delil başına 10; yanıltıcı delil seçmek −5 |
| İpucu kesintisi | −2/−4/−6 | Seviye 1/2/3 ipucu başına (toplam en çok −20) |

**Önemli:** Faili doğru bulup yanlış gerekçeyle 35–50 puan alınabilir; faili yanlış bulup iyi delil analizi yapılırsa da kısmi puan alınır. Yani "tahmin" ile "kanıt" ayrılır.

Serbest metinler ilk sürümde **puanlanmaz**, sonuç ekranında gerçek açıklamanın yanında gösterilir. Yapay zekâ ile serbest metin değerlendirmesi AŞAMA 6'da, yalnızca **ek yorum** olarak eklenir; puanı değiştirmez.

| Toplam | Unvan |
|---|---|
| 90+ | Usta Dedektifler |
| 70–89 | Keskin Ekip |
| 50–69 | İzin Peşinde |
| <50 | Dosya Yeniden Açılabilir (vakayı tekrar oynama hakkı) |

## 6. Düşünme katmanları

Her delil ve düğüm bir katmanla etiketlenir:
- **Gözlem:** görselde fark edilecek ayrıntı (saatin ters takılması, ıslak ayakkabı).
- **Analiz:** iki ifade/saat arasındaki çelişki.
- **Çıkarım:** dolaylı bağlantı, alternatifi eleme.

Bir vakada üç katmandan dengeli içerik olmalıdır (yaklaşık %40 / %35 / %25).

## 7. İpucu sistemi

İpucu istemek **ortak** bir eylemdir; her iki oyuncu da her an isteyebilir, ikisi de görür.

| Seviye | Ne yapar | Örnek |
|---|---|---|
| 1 – Dikkat | İlgili delile işaret eder | "Atölyedeki fatura dikkatini çekmeli." |
| 2 – Bağlantı | Hangi iki şeyin ilişkili olabileceğini söyler | "Faturadaki tarih ile bekçinin ifadesini yan yana koy." |
| 3 – Yön | Düşünme yönü verir, cevabı vermez | "Bir kopya yapmak için kimin hem zamanı hem becerisi vardı?" |

İpuçları vaka planında **elle yazılıdır** ve bulunan delillere göre seçilir ("henüz bulunmamış delile ipucu verme" kuralı).

## 8. Dinamik zorluk (hafif sürüm)

İlk sürümde basit kurallar:
- Art arda 3 turda yeni delil bulunamadıysa, sonraki düğümde seçeneklerden biri daha "açık" bir yol olur (vaka planında `kolay_yol` olarak tanımlı).
- İpucu 3 kez kullanıldıysa ek ipucu maliyeti düşer.
- Hiçbir kural kilit delili kendiliğinden vermez.

Oyuncuya özel zorluk (hangi oyuncunun hangi katmanda zorlandığı) AŞAMA 5'e bırakılmıştır.

## 9. İlk vaka taslağı – "Gece Pusulası" (Paris)

> Bu taslak, gerçek vaka planı için çerçevedir. AŞAMA 2'de ayrıntılı JSON hâline getirilecek.

**Olay:** Paris'teki kurgusal **Musée Lumière**'de, 16. yüzyıldan kalma gümüş astrolab "Gece Pusulası" vitrinde duruyor gibi görünüyor ama sabah küratör bunun **kopya** olduğunu fark ediyor. Gerçeği kaybolmuş.

**Gerçek (yalnızca sunucu):**
- **Fail:** Restoratör **Hélène Marchand**. Astrolabı üç hafta önce bakım için aldığında kopyasını yaptı; iade gecesi kopyayı vitrine koydu, gerçeğini restorasyon kasasında sakladı.
- **Motivasyon:** Ustası ve eski hocası, bu astrolabın kendi ailesine ait olduğunu ve yıllar önce haksızca müzeye satıldığını iddia ediyordu. Hélène, "adaleti sağladığına" inanıyor; ayrıca atölyesinin borcu var ve bir koleksiyonerden teklif almış. (İki motivasyon kartı doğru: *eski usta adına hak arayışı*, *borç*.)
- **Yöntem:** Kopya + iade gecesi değiştirme + kasa.

**Şüpheliler:**
| Kişi | Görünen rol | Neden şüpheli | Gerçek |
|---|---|---|---|
| Hélène Marchand | Restoratör | Eserle en son o çalıştı | **Fail** |
| Bruno Duval | Gece bekçisi | O gece 20 dakika kamera başında yoktu | Masum; gizlice sigara içiyordu, utandığı için saklıyor (yanıltıcı) |
| Dr. Amara Sow | Küratör | Sigorta değeri yeni artırılmış | Masum; artış rutin |
| Theo Lambert | Genç stajyer | Elinde vitrin anahtarının kopyası bulunur | Masum; anahtarı Hélène "kaybetmiş gibi" ona vermişti (yanıltıcı) |

**Kilit deliller (her biri en az 2 yoldan):**
1. Vitrin kilidinde UV ile görünen restorasyon cilası izi.
2. Restorasyon kasasının o gece 23:10'da açıldığını gösteren dijital kayıt.
3. Atölyede bulunan, gümüş döküm malzemesine ait fatura (iki hafta önce).

**Yanıltıcı ipuçları ve çürütenleri:**
- Bekçinin kayıp 20 dakikası → bahçe kamerasında sigara içerken görüntüsü.
- Stajyerdeki anahtar → anahtar kayıt defterinde Hélène'in imzası.

**Büyük Gizem bağlantısı:** Kasanın iç kapağında, eski ustanın atölye mührü: **sekiz kollu yıldız**. Hélène bunun anlamını bilmiyor; yalnızca "ustam her şeyi bununla mühürlerdi" der. → Pusula parçası 1.

**Final:** Tur 12'de ekip kasayı açtırabilir (yeterli delil varsa) veya Hélène'le yüzleşir. Astrolab bulunur, kimse zarar görmez; Hélène suçunu kabul eder ve ustasının iddiası resmî olarak incelemeye alınır (ahlaki derinlik, cezalandırıcı değil).
