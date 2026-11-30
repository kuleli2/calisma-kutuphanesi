# 01 – Oyun Tasarım Dokümanı

## 1. Oyunun özü

İZ SÜRÜCÜLER, iki kişilik bir dedektif ekibinin sırayla oynadığı asenkron bir soruşturma oyunudur. Oyuncular rakip değil ortaktır. Her vaka, önceden yazılmış ve değişmeyen bir **vaka planına** dayanır. Hikâye oyuncu kararlarına göre farklı yollardan ilerler ama gerçek değişmez: kim yaptı, nasıl yaptı, neden yaptı sabittir.

**Hedef deneyim:** "Birlikte düşündük, delilleri biz bağladık, çözümü biz bulduk."

## 2. Tasarım ilkeleri

1. **Gerçek sabittir.** Vakanın çözümü oyun başlamadan bellidir. Anlatıcı (insan yazar veya yapay zekâ) bunu değiştiremez.
2. **Seçimler anlamlıdır.** Her seçenek farklı bir delile, yere veya kişiye kapı açar; bazıları zaman veya fırsat kaybettirir.
3. **Hiçbir seçim oyunu kilitlemez.** Kritik deliller birden fazla yoldan bulunabilir. Yanlış yol geç kalmak demektir, oyun bitmesi değil.
4. **İki oyuncu da gereklidir.** Uzmanlıklar farklı inceleme imkânları açar; ortak teori iki oyuncunun onayıyla sunulur.
5. **Keşif, yönlendirmeden önce gelir.** İpuçları istenince verilir, kendiliğinden verilmez.
6. **Çözüm şıktan ibaret değildir.** Kim + nasıl + neden + destekleyen deliller birlikte değerlendirilir.

## 3. Dünya

- Günümüzde geçen, gerçek şehirlerde ama **kurgusal kurumlarda** (kurgusal müze, kütüphane, enstitü) geçen soruşturmalar.
- Ekibin bir **karargâhı** vardır; vakalar arasında gelişir.
- Arka planda **Büyük Gizem** vardır: farklı vakalarda tekrar eden bir sembol, bir isim, bir belge parçası. (Çalışma adı: *Pusula Cemiyeti* – sekiz kollu yıldız sembolü. Bkz. PROJECT_DECISIONS.md, K-12.)
- Şehir sırası önerisi: Paris (ilk vaka) → İstanbul → Londra → Kahire → Roma → Tokyo → New York → Rio.

### Hikâye katmanları

| Katman | Kapsam | Örnek |
|---|---|---|
| Bağımsız vaka | 10–20 hikâye turu, kendi içinde çözülür | Paris'te kaybolan astrolab |
| Büyük Gizem | Vakalar boyunca parça parça açılır | Her vakada bulunan bir "pusula parçası" |

Büyük Gizem hiçbir vakada tamamen açıklanmaz. Her vakadan en fazla 1 ana parça ve isteğe bağlı 1 gizli parça çıkar.

## 4. Oyun döngüsü

### 4.1 Tur döngüsü (asenkron)

```
[Sıra sende] → Yeni bölümü oku → (İstersen dosyayı incele, ekipman kullan)
→ 3 seçenekten birini seç → Sonuç kaydedilir, yeni deliller dosyaya düşer
→ [Sıra ortağında] → Ortağına bildirim gider
```

- **Bir tur = bir hikâye kararı.** Turda tam olarak 3 seçenek vardır.
- Sırası olmayan oyuncu **karar veremez** ama şunları **her zaman** yapabilir:
  - Soruşturma dosyasını okumak,
  - Delil bağlantısı önermek, hipotez yazmak, ortak not bırakmak,
  - Geçmiş bölümleri tekrar okumak.
- Bu sayede bekleyen oyuncu da düşünerek katkı verir; bekleme ölü zaman olmaz.
- Seçilmeyen iki seçenek **hiçbir zaman** diğer oyuncuya gösterilmez. Geçmişte yalnızca seçilen seçenek ve sonucu görünür.

### 4.2 Vaka döngüsü

1. **Brifing** (karargâhta): vaka tanıtılır, iki oyuncu "Göreve hazırım" der.
2. **Soruşturma turları** (10–20 tur): sırayla kararlar.
3. **Teori aşaması:** Delil yeterli olunca "Teori Panosu" açılır. Bir oyuncu teori taslağı hazırlar, diğeri onaylar veya düzenleme ister. İki onay olmadan teori gönderilemez.
4. **Sonuç:** Sistem teoriyi vaka planıyla karşılaştırır, puan ve açıklama verir.
5. **Kapanış:** Deneyim puanı, başarılar, karargâh gelişimi, Büyük Gizem parçası.

### 4.3 Bölüm yapısı (bir vaka içinde)

| Perde | Tur | Amaç |
|---|---|---|
| I – Olay | 1–3 | Olay yeri, ilk deliller, şüphelilerle tanışma |
| II – İz sürme | 4–8 | Yeni yerler, sorgular, çelişkiler |
| III – Kırılma | 9–11 | Yanıltıcı ipucunun çözülmesi, kilit delil |
| IV – Çözüm | 12 (+teori) | Son yüzleşme ve teori |

İlk vaka 12 turdur. Uzun vakalar 20 tura kadar çıkabilir.

## 5. Karar seçenekleri

Her seçenek bir **eylem türü** taşır, böylece seçimler rastgele değil anlamlı olur:

| Tür | Örnek | Tipik sonuç |
|---|---|---|
| İncele | "Vitrin camındaki izi UV fenerle incele" | Fiziksel delil |
| Sorgula | "Gece bekçisiyle konuş" | Tanık ifadesi, çelişki |
| Git | "Restorasyon atölyesine git" | Yeni yer açılır |
| Araştır | "Müze arşivindeki kayıtları tara" | Belge, dijital delil |
| Bekle/Gözle | "Şüpheliyi uzaktan izle" | Davranış ipucu, risk |

Kurallar:
- Üç seçenek aynı türden olmamalı (en az iki farklı tür).
- Her seçenek vaka planındaki tanımlı bir **düğüme** bağlıdır; serbest uydurma yoktur.
- Bazı seçenekler yalnızca belirli uzmanlık veya ekipmanla görünür (bkz. 02).

## 6. Sonuçların kalıcılığı

Oyun durumunda şunlar tutulur ve sonraki bölümleri etkiler:
- **Bulunan deliller**,
- **Bayraklar** (ör. `bekci_supheleniyor`, `atolye_kapandi`),
- **Şüpheli tutumu** (iş birliği yapıyor / savunmada / kaçamak),
- **Zaman göstergesi** (vaka içi "saat": bazı fırsatlar belirli saate kadar açık).

Örnek: Bekçiyi sert sorgularsanız sonraki turlarda daha az bilgi verir ama korktuğu için bir çelişkiyi ağzından kaçırabilir.

## 7. İlerleme

| Kişisel (oyuncuya ait) | Ortak (ekibe ait) |
|---|---|
| Deneyim puanı, seviye | Tamamlanan vakalar |
| Uzmanlık gelişimi | Açılan şehirler |
| Kişisel ekipman seviyeleri | Karargâh odaları |
| Kişisel başarılar | Büyük Gizem parçaları |

Ayrıntı: `02_CHARACTER_AND_PLAYER_SYSTEM.md`.

## 8. Ana ekranın cevaplaması gereken 5 soru

1. Sıra kimde? (büyük, renkli rozet)
2. Aktif soruşturma hangisi?
3. Son gelişme ne? (tek cümlelik özet)
4. Ortağım ne zaman karar verdi? ("3 saat önce")
5. Benim yapmam gereken bir şey var mı? (tek büyük düğme: "Karar ver" / "Teoriyi onayla" / "Bekleniyor")

## 9. İçerik uygunluğu

- Suç türleri: hırsızlık, sahtecilik, kaybolma (kişi güvende bulunur), şifreli mesaj, sabotaj.
- Ölüm, kan, işkence, cinsel içerik yok. Gerilim ve merak var, korku yok.
- Kötü karakterler insanlıktan çıkarılmaz; motivasyonları anlaşılırdır (kıskançlık, borç, yanlış bir idealizm, aileyi koruma).

## 10. İlk sürümde OLMAYACAKLAR

Dünya haritasının tamamı, birden çok vaka, ekipman geliştirme ağacı, karargâh odaları, sesli anlatım, sohbet. Bunlar sonraki aşamalardır (bkz. DEVELOPMENT_PLAN.md).
