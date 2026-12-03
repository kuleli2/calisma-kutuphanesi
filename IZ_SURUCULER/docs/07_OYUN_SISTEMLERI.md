# 07 – Oyun Sistemleri: Bütün Tasarım

> Bu belge İZ SÜRÜCÜLER'in uzun soluklu, sonsuz macera olarak büyüyeceği bütün sistemleri tek yerde toplar.
> Önceki belgeler (01–06) temeldir; bu belge onların üzerine kurulur ve çakışırsa bu belge geçerlidir.
> Durum işaretleri: ✅ kuruldu · 📦 Paket A (sıradaki) · 🧩 Paket B · 🗺️ Paket C · 🚀 Paket D

---

## 0. Bilgisayar başına tek sefer: otomatik güncelleme 📦

Şu an her veritabanı değişikliğinde SQL dosyasını Supabase'e elle yapıştırmak gerekiyor. Bunu kaldırıyoruz:

- GitHub'a **iki gizli bilgi** bir kez eklenir (Supabase veritabanı bağlantı adresi + şifresi). Telefondan da yapılabilir.
- Bundan sonra `main`'e gönderilen her veritabanı değişikliği ve her yeni vaka, bir GitHub otomasyonu tarafından
  Supabase'e **kendiliğinden** uygulanır. Site zaten Cloudflare'den kendiliğinden güncelleniyor.
- Sonuç: Senin bir daha SQL yapıştırman gerekmez; ben gönderirim, oyun ve veritabanı birlikte güncellenir.
- Güvenlik: Şifre yalnızca GitHub'ın şifreli "Secrets" kasasında durur; depoya, koda veya sohbete yazılmaz.

---

## 1. Vaka dedektiflere nasıl gelir? — "Çağrı" sistemi 📦

Her vaka bir **çağrı** ile başlar. Çağrı, Karargâh'ta "📬 Yeni çağrı!" olarak belirir ve kendisi **ilk delildir**:
iki dedektif de çağrıyı okur/dinler/izler, uzmanlar ekipmanlarıyla çağrının içinde bile gizli ayrıntı bulabilir.

| Çağrı türü | Ekranda nasıl görünür | Uzmanlara gizli fırsat (örnek) |
|---|---|---|
| ✉️ **Mühürlü mektup** | Zarf animasyonla açılır, el yazısı mektup | 🗝️ Arşiv: mühürdeki sembol · 🔦 Gözlem: zarfın içindeki silik not |
| 🚪 **Ofise gelen ziyaretçi** | Kapı çalar; ziyaretçi derdini anlatır (konuşma balonları) | 🎙️ İletişim: ziyaretçinin tereddüt ettiği an · 👁️ Gözlem: ayakkabısındaki çamur |
| 📻 **Radyo haberi** | Eski radyo; haber metni satır satır akar | ⏱️ Analiz: haberdeki saat ile resmi açıklama çelişkisi |
| ☎️ **Telefon / sesli mesaj** | Telefon çalar, mesaj dinlenir | 🔬 Teknoloji: arayan numaranın ülke kodu · 🎙️ İletişim: arka plandaki çan sesi |
| 📰 **Gazete kupürü** | Kesilmiş haber + fotoğraf | 🔦 Gözlem/🔬 Teknoloji: fotoğraftaki yansıma |
| 📦 **Gizemli paket** | Kapı önünde imzasız paket (çoğu zaman Büyük Gizem) | 🗝️ Arşiv: sekiz kollu yıldız işareti |
| 🗂️ **Ajans görev emri** | Resmi dosya, "GİZLİ" damgalı | 🔬 Teknoloji: dosyanın dijital imzası |

**Çağrı akışı**
1. Çağrı gelir → iki oyuncunun da ekranında "📬 Yeni çağrı" ve kısa bildirim.
2. Herkes çağrıyı kendi zamanında açar, okur, ekipmanıyla inceleyebilir.
3. **Ortak karar:** İkisi de "Davayı alıyoruz" derse vaka başlar (iki onay; sıradan bağımsız).
4. Bazen aynı anda **birden fazla çağrı** gelir (ör. bir mektup + bir radyo haberi): ekip hangisini önce alacağını seçer.
   Alınmayan çağrı kaybolmaz, "Bekleyen çağrılar" panosunda durur → oyun hiç bitmez.

**Vaka planında:** `"call": {"type": "mektup", "from": "Dr. Amara Sow", "text": "...", "layers": [...]}`

---

## 2. Bir vakanın yapısı (bölümler) 📦

```
Çağrı → Olay yeri → Soruşturma (sorgular, mekânlar, ekipman) → Dönüm noktası → Teori → Final sahnesi → Rapor ve ödüller → Epilog (sonraki vakaya köprü)
```

- **Olay yeri:** İlk 2–3 tur; gözlem ağırlıklı.
- **Soruşturma:** Mekânlar arasında gidip gelme, şüphelilerle konuşma. Uzman seçenekleri en çok burada.
- **Dönüm noktası:** Yarı yolda beklenmedik gelişme (yeni bir mektup, kaybolan tanık, ikinci olay). Hikâyeyi canlı tutar.
- **Teori:** Bkz. bölüm 4.
- **Final sahnesi:** Teoriye göre farklı kapanış metni (tam doğru / kısmen doğru / yanlış).
- **Epilog:** Vakanın son satırı bir sonraki vakanın çağrısını ima eder ("Masada bir zarf daha vardı…").

---

## 3. Soruşturma dosyası (ortak) 📦/🧩

| Bölüm | Ne var | Paket |
|---|---|---|
| 🧪 Deliller | Bulunan deliller + uzman katmanları + ekipman düğmesi | ✅ |
| 🧑‍🤝‍🧑 Şüpheliler | Kartlar: fotoğraf (SVG), rol, ifade, mazeret; ifadeler sorgularla genişler | 📦 |
| 📍 Mekânlar | Gidilen ve bilinen yerler, kısa açıklama | 📦 |
| ⏱️ Zaman çizelgesi | Olay saatleri; Analiz ekipmanının açtığı satırlar ayrıca işaretli | 📦 |
| 📌 Araştırma panosu | Delilleri iple bağlama; sistem "doğru bağlantı" ise onaylar (DP) | 🧩 |
| 📝 Ortak notlar ve hipotezler | Sırası olmayan oyuncu da yazar; ortağı görür | 🧩 |
| ❓ Çözülmemiş sorular | Vaka planındaki ana sorular; cevaplandıkça işaretlenir | 🧩 |

**Vaka içi saat:** Her karar vaka saatini ilerletir. Bazı fırsatlar belli saatte kapanır (tanık otelden ayrılır),
ama **hiçbir kilit delil yalnızca bir yola bağlı değildir** (K-15). Geç kalmak puan değil, kolaylık kaybettirir.

---

## 4. Teori ve puanlama 📦

- Soruşturma bitince (ya da ekip hazır hissedince, en erken 2/3 noktasında) **Teori** ekranı açılır.
- Form: **Kim?** (şüpheli kartından seç) · **Nasıl?** (yöntem kartları) · **Neden?** (motivasyon kartları) ·
  **Hangi delillerle?** (en çok 3 delil seç).
- **İki onay:** Biri teoriyi yazar, diğeri "Katılıyorum" ya da "Değiştir" der. İkisi de onaylayınca gönderilir.
- Puan (100): Kim 35 · Nasıl 20 · Neden 15 · Deliller 30 · ipucu kesintisi.
- Derece: 90+ "Usta İz Sürücü" · 70–89 "Keskin Göz" · 50–69 "İzin Peşinde" · <50 "Dosya Yeniden Açılabilir"
  (vakayı baştan oynama hakkı).
- Doğru çözüm sunucuda saklı, puanlama sunucuda yapılır; tarayıcıya hiçbir zaman gönderilmez.

---

## 5. İpucu: "Akıl Hocası" 📦

- Ekibin emekli bir akıl hocası var (çalışma adı: **Nuri Usta**, eski bir saatçi-dedektif). Telefonla ya da mektupla ipucu verir.
- 3 seviye: Dikkat → Bağlantı → Yön (cevabı asla vermez). Her seviye puandan düşer (2 / 4 / 6).
- Yalnızca bulunmuş delillere dair ipucu verir. İki oyuncu da görür.

---

## 6. Sıra sende değilken ne yapılır? 🧩

Asenkron oyunda bekleyen oyuncu sıkılmamalı:
- Dosyayı inceler, **ekipman kullanır** (✅), not ve hipotez yazar, panoda bağlantı kurar.
- **Karargâh postası:** Her gün küçük bir bulmaca (şifre çözme, harita okuma, saat hesabı). Uzmanlığa göre çeşitlenir. DP kazandırır.
- **Ortağına not bırak:** Kısa not + emoji; ortak sırası gelince görür.

---

## 7. Dedektifin gelişimi 🧩/🚀

- **DP ve seviye:** Karar, delil, doğru bağlantı, teori puanı, karargâh postası DP kazandırır. Seviye eşiği `seviye × 100`.
- Seviye **güç değil seçenek** verir: lakap, görünüm parçası, ekipman geliştirme hakkı.
- **Ekipman geliştirme** 🚀: ör. UV Fener sv2 (+1 kullanım), sv3 (eski mürekkebi ayırt eder).
- **Yeni ekipmanlar** 🚀: İz Tarayıcı, Mini Drone, Akıllı Saat — vakalarda ödül olarak kazanılır, herkes kullanabilir.
- **Rozetler** 🧩: "İpucusuz Çözüm", "Çağrıyı İlk Açan", "Gizli Katman Avcısı", "Gece Kuşu" (gece yarısı karar) …

---

## 8. Karargâh 🗺️

Vakalar çözüldükçe karargâhta yeni odalar açılır:
- 📬 **Posta masası** (çağrılar) 📦 · 🗂️ **Arşiv** (çözülen vakaların dosyaları, yeniden okunabilir) 🧩 ·
  🗺️ **Harita odası** 🗺️ · 🏆 **Kupa dolabı** (rozetler) 🧩 · 🧭 **Büyük Gizem panosu** 🗺️

---

## 9. Dünya haritası ve seyahat 🗺️

- Dünya haritasında şehirler: Paris → İstanbul → Londra → Kahire → Roma → Tokyo → New York → Rio (sonra devamı).
- Bir şehir, oradan bir çağrı gelince açılır. Şehirde birden çok vaka olabilir.
- Seyahat vaka içinde bir "git" kararıdır; harita odasında gidilen rotalar çizgiyle görünür.
- Her şehrin kısa, doğru ve çocuklara uygun bir kültür kartı olur (ünlü yapı, yemek, bir kelime).

---

## 10. Büyük Gizem: Pusula Cemiyeti 🗺️

- Her vakada bir **pusula parçası** (sekiz kollu yıldızın bir kolu) bulunur. 8 parça → Sezon finali.
- Vakalar arasında zaman zaman Cemiyet'ten imzasız **mektuplar** gelir (bir tür çağrı). Kim yazıyor? Dost mu, düşman mı?
- Büyük Gizem panosunda parçalar, isimler, semboller birikir; ekip kendi kuramını yazar.
- **Sezonlar:** Sezon 1 finali Cemiyet'in sırrını açar ama yeni bir kapı aralar → Sezon 2. Böylece macera hiç bitmez.

---

## 11. Tekrar eden karakterler 🧩/🗺️

- **Nuri Usta** (akıl hocası), **Komiser Leclerc** (Paris polisi), **gazeteci Defne** (İstanbul) gibi tekrar eden kişiler.
- Karakterler ekibi hatırlar: önceki vakada nasıl davrandıysanız (nazik/aceleci) sonraki vakada küçük farklar.

---

## 12. Bildirimler 🗺️

- "Sıra sende", "Yeni çağrı", "Ortağın sana not bıraktı" → telefona bildirim (web push, ücretsiz).
- Android'de tam çalışır; iPhone'da "Ana ekrana ekle" gerekir.

---

## 13. Sonsuz içerik nasıl üretilecek? 🚀

- Her vaka bir **vaka planı** (JSON) + otomatik doğrulayıcı (her yol, her uzmanlık, her katman denenir) ✅.
- Vakaları ben (Claude) senin isteğine göre yazarım; doğrulayıcıdan geçmeyen vaka yayına çıkmaz.
- Zorluk seviyeleri (Kolay / Normal / Usta) ve kısa "ara vakalar" (5–6 tur) ile çeşit.
- İsteğe bağlı: yapay zekâ anlatıcı, hazır metinleri süsler ama gerçeği asla değiştiremez (docs/06).

---

## 14. Yapım sırası

| Paket | İçerik | Senin bilgisayar işin |
|---|---|---|
| ✅ | Hesap, davet kodu, sıra, uzman seçeneği, ekipman, gizli katman | (yapıldı) |
| 📦 **A** | Otomatik güncelleme · Çağrı sistemi (7 tür) · Şüpheliler, mekânlar, zaman çizelgesi · Teori + puan + final sahnesi · Akıl Hocası ipuçları · DP/seviye · **"Gece Pusulası" tam vakası** | **Bir kez:** GitHub'a 2 gizli bilgi eklemek (~10 dk) |
| 🧩 B | Araştırma panosu, notlar/hipotezler, karargâh postası, rozetler, arşiv odası | Yok |
| 🗺️ C | Dünya haritası, karargâh odaları, Büyük Gizem panosu, İstanbul vakası, bildirimler | Yok (bildirim için telefonda bir izin) |
| 🚀 D | Ekipman geliştirme, yeni ekipmanlar, sezon yapısı, zorluk seviyeleri, yapay zekâ anlatıcı | Yok |

Paket A'dan sonra sen yalnızca oynarsın; ben geliştiririm, her şey kendiliğinden yayına çıkar.
