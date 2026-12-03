# 02 – Karakter ve Oyuncu Sistemi

## 1. Hesap ve karakter ayrımı

- **Hesap:** e-posta + şifre (veya e-postaya gelen giriş bağlantısı). Gerçek ad, yaş, telefon, adres **istenmez**.
- **Dedektif karakteri:** oyundaki kimlik. Bir hesabın bir karakteri olur (ilk sürüm).
- **Ekip:** iki karakterin ortaklığı. Davet koduyla kurulur. Ekibin ortak ilerlemesi vardır.

## 2. Karakter oluşturma

| Alan | Seçenek |
|---|---|
| Dedektif adı | Serbest, 2–20 karakter, uygunsuz kelime filtresi |
| Görünüm | Hazır parçalardan: yüz şekli, saç, ten tonu, kıyafet rengi, aksesuar (gözlük, şapka, atkı) |
| Uzmanlık | 5 seçenekten biri (aşağıda) |
| Lakap (isteğe bağlı) | "Sessiz Göz", "Arşiv Kurdu" gibi hazır listeden |

Görünüm parçalıdır (katmanlı SVG), böylece az görselle çok çeşit üretilir.

## 3. Uzmanlıklar

Her uzmanlık **yeni bir inceleme imkânı** açar; çözümü vermez. İki oyuncunun farklı uzmanlık seçmesi önerilir ama zorunlu değildir.

| Uzmanlık | Pasif avantaj | Özel seçenek örneği | Düşünme katmanı |
|---|---|---|---|
| Gözlem Uzmanı | Olay yeri bölümlerinde 1 ek ayrıntı satırı görür | "Halıdaki izleri dikkatle incele" | Gözlem |
| Analiz Uzmanı | Zaman çizelgesinde çakışmaları işaretleyen araç | "İfadeleri saat saat karşılaştır" | Analiz |
| Teknoloji Uzmanı | Dijital delillerde ek katman (meta veri) | "Kamera kaydının zaman damgasını kontrol et" | Analiz |
| İletişim Uzmanı | Sorgularda ek soru hakkı | "Şüpheliyle güven kurarak konuş" | Çıkarım |
| Tarih ve Arşiv Uzmanı | Eski belge ve sembolleri okuyabilir | "Sembolü arşiv kataloğunda ara" | Çıkarım |

### Uzmanlık sistemi – onaylandı ve kuruldu (4 Aralık 2026)

İki mekanik birlikte çalışır:

1. **Uzman seçeneği:** Karar ekranında, uzmanlığa özel bir seçenek çıkar (⭐ "Uzman seçeneği" etiketiyle).
   Turda yine tam 3 seçenek vardır; uzman seçeneği genel seçeneklerden birinin yerini alır.
   Diğer oyuncu bu seçeneği hiçbir yoldan göremez. (Vaka planında: `"requires": {"specialty": "analiz"}`)
2. **Gizli katman + kişisel ekipman:** Bazı delillerin yalnızca bir uzmanlığın ekipmanıyla görülen gizli bir katmanı vardır.
   Oyuncu, bulunmuş bir delili **sırası beklemeden** kendi ekipmanıyla inceler. Katman onun uzmanlığına aitse
   ortaya çıkar ve ortak dosyaya düşer; değilse "dikkat çekici bir şey yok" sonucu alır (bu da bir bilgidir).
   Ekipman hakkı vaka başına sınırlıdır (varsayılan 3), bu yüzden hangi delile kullanacağını düşünmek gerekir.
   Hangi delilde katman olduğu önceden gösterilmez.
3. **Dolambaçlı yol:** Uzman olmayan ekip aynı bilgiye hikâyede daha uzun bir yoldan (genelde 2–3 tur) ulaşabilir
   (`"reveal_layers": ["delil:uzmanlık"]`). Doğrulayıcı, her katman için böyle bir yol olmasını şart koşar;
   yalnızca süs niteliğindeki katmanlar `"only_expert": true` ile bundan muaf tutulur.

| Uzmanlık | Ekipman | Ne açar |
|---|---|---|
| 👁️ Gözlem | 🔦 UV Fener | Görünmeyen izler, lekeler, gizli mürekkep |
| 🧩 Analiz | ⏱️ Zaman Çizelgesi | Saat ve ifade çelişkileri |
| 💻 Teknoloji | 🔬 Dijital Mercek | Fotoğraf/kayıtlarda gizli ayrıntı, kayıt bilgisi |
| 💬 İletişim | 🎙️ Ses Kaydedici | İfadelerde ses tonu, tereddüt, söylenmeyen |
| 📜 Tarih ve Arşiv | 🗝️ Şifre Çözücü | Eski yazı, sembol, şifreli not |

- İki oyuncu **aynı uzmanlığı seçebilir** (serbest). O durumda bazı katmanlara ekip yalnızca dolambaçlı yoldan ulaşır.
- Açık vaka varken uzmanlık değiştirilemez (ad ve görünüm değiştirilebilir).
- Aşağıdaki "Dedektif ekipmanları" tablosu ilk taslaktır; ekipman geliştirme ve ek ekipmanlar AŞAMA 4'te bu sisteme eklenecek.

**Kural:** Vaka planında her kritik delile en az iki yoldan ulaşılır; uzmanlık yolu bunlardan biri olabilir, tek yol olamaz. Böylece iki oyuncu da "Analiz" seçse bile vaka çözülebilir.

## 4. Deneyim ve seviye

| Kaynak | DP (deneyim puanı) |
|---|---|
| Karar vermek (tur başına) | 10 |
| Yeni delil bulmak | 5 |
| Doğru delil bağlantısı kurmak (sistem onaylı) | 15 |
| Hipotez yazmak | 5 |
| Vaka çözümü | Puan × 2 (en çok 200) |
| İpucu kullanmadan çözmek | +50 (ekipteki iki oyuncuya da) |

- Seviye eşiği: `seviye × 100` DP (1→2: 100, 2→3: 200 …). İlk sürümde en çok 10 seviye.
- Seviye atlamak **güç değil seçenek** verir: yeni görünüm parçası, ekipman geliştirme hakkı, lakap.
- Bekleyen oyuncunun bağlantı/hipotez katkısı da DP kazandırır. Böylece sırası gelmeyen oyuncu da ilerler.

## 5. Dedektif ekipmanları

Ekipmanlar **kişiseldir** ama kullanım sonucu (bulunan delil) **ortak dosyaya** düşer.

| Ekipman | Ne yapar | Ne zaman kullanılır | Sınır (vaka başına) | Seviye 2 | Seviye 3 |
|---|---|---|---|---|---|
| UV Fener | Görünmeyen izleri, mürekkebi gösterir | Fiziksel delil incelemesinde | 3 kullanım | +1 kullanım | Eski mürekkebi ayırt eder |
| İz Tarayıcı | Ayak/parmak izini veri tabanındaki kişilerle eşleştirmeye **aday** gösterir | Olay yerinde | 2 | Eşleşme güveni gösterir | +1 kullanım |
| Dijital Mercek | Fotoğrafta yakınlaştırma, gizli ayrıntı | Görsel delilde | 3 | Gece fotoğrafı netleştirme | +1 |
| Ses Analizörü | Kayıttaki arka plan seslerini ayırır | Ses delilinde | 2 | Konuşmacı sayısı | Yer tahmini |
| Şifre Çözücü | Şifrenin **türünü** söyler, çözmez | Şifreli mesajda | 2 | İlk harfi çözer | Anahtar ipucu verir |
| Mini Drone | Ulaşılamayan yeri görüntüler | "Git" turlarında | 1 | +1 | Uzun menzil |
| Akıllı Saat | Ortağa "acil not" ve hatırlatma, vaka saatini gösterir | Her zaman | Sınırsız | Ortağın son 3 notu | — |

İlkeler:
- Ekipman sonucu her zaman **ham bilgidir**, yorum değildir. ("Vitrin kilidinde parlayan bir iz var" – "Bunu restoratör yaptı" değil.)
- Kullanım hakları vaka başında yenilenir.
- İlk sürümde yalnızca **UV Fener, Dijital Mercek, Şifre Çözücü** vardır; seviye geliştirme yoktur.

## 6. Başarılar (örnekler)

| Başarı | Koşul |
|---|---|
| İlk İz | İlk delili bul |
| Keskin Göz | Bir vakada tüm gizli delilleri bul |
| Sağlam Gerekçe | Teoride tüm kilit delilleri doğru göster |
| İpucusuz | İpucu kullanmadan vaka çöz |
| Gece Kuşu / Erken Kalkan | Belirli saatlerde karar ver (eğlenceli, ödül vermez) |
| Uyumlu Ekip | Ortağın önerdiği bağlantıyı onayla ve doğru çıksın |

## 7. Ortak ilerleme (ekip)

- **Vaka arşivi:** tamamlanan vakalar, puanlar, en iyi teoriler.
- **Şehirler:** vaka çözüldükçe yeni şehir açılır.
- **Karargâh:** oda açılır (Arşiv Odası, Laboratuvar, Harita Odası). Odalar kozmetik + küçük kolaylık sağlar (ör. Arşiv Odası eski vakaların notlarını okumayı açar).
- **Büyük Gizem panosu:** bulunan parçalar.

Kişisel ve ortak veriler veritabanında ayrı tablolarda tutulur (bkz. 04).

## 8. Farklı yaşlar ve beceriler

Yaş sorulmaz, yaşa göre mod yoktur. Uyum şu yollarla sağlanır:
- İpucu sistemi (03, bölüm 7),
- Teori aşamasında "kolay giriş" (şüpheli listesinden seçim) + "uzman giriş" (serbest gerekçe),
- Uzmanlıkların farklı düşünme katmanlarına hitap etmesi,
- Metinlerin kısa paragraflarla, net cümlelerle yazılması.
