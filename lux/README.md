# Lux — kişisel mobil asistan (Android)

Hatırlatma, not, sayaç, liste ve iş/ev rutinleri. Ortadaki ışığa dokunup konuşursun; Lux cümleden ne istediğini çıkarır.
İnternet, yapay zekâ ya da ücretli servis kullanmaz. Veriler yalnız telefonda durur.

## Telefona kurmak
1. Telefondan GitHub'da bu deponun **Releases → "Lux (son sürüm …)"** sayfasını aç, `Lux.apk` dosyasını indir.
2. Dosyayı aç. "Bilinmeyen kaynaklardan yükleme" uyarısı çıkarsa o uygulamaya (Chrome / Dosyalar) izin ver.
3. Lux'u açınca bildirim iznini ver. **Ayarlar** ekranındaki "Zamanında çalması için" bölümünde kırmızı nokta kalmasın.
   - Xiaomi, Samsung, Huawei, Oppo gibi telefonlarda pil kısıtlamasını kapatmak gerekir; ayarlar ekranı telefonun markasına göre ne yapılacağını yazar.
4. Güncelleme: yeni `Lux.apk`'yı aynı şekilde kur. Veriler silinmez (imza sabit).

## Neler yapar (Sürüm 1)
- **Ses ya da yazı ile**: "yarın 9'da dişçi", "her pazartesi 10'da toplantı", "her ayın 15'i kira", "her gün 9 ile 21 arası 2 saatte bir su iç",
  "20 dakika sonra fırını kapat", "çay için 5 dakika sayaç", "markete süt ve ekmek ekle", "not al: …"
- **Tam saatinde hatırlatma**: Android'in alarm saati kullanılır (uyku modunda da çalar), telefon yeniden başlayınca alarmlar kendiliğinden kurulur.
  Kilit ekranında Lux'un ışık animasyonuyla açılır; "Tamam" ve "10 dk ertele" düğmeleri bildirimde de var.
- **Önceden haber**: her hatırlatmaya birden çok uyarı (tam zamanında, 1 saat, 1 gün, 1 hafta önce…).
- **Şablonlar**: MTV (Ocak/Temmuz son gün), emlak vergisi (Mayıs/Kasım son gün), araç muayenesi, bakım, sigorta, doktor, evlilik yıl dönümü,
  doğum günü, ilaç, kira/fatura; iş rutinleri (hafta başı planı, gün sonu, haftalık rapor, ay sonu, çeyrek dönem).
- **Rutinler**: maddeli kontrol listesi; işaretler her tekrarda sıfırlanır.
- **Geri sayım**: belirli bir tarihe kaç gün/saat kaldığını canlı gösterir ("yılbaşına geri sayım", "tatile kadar geri sayım 15 temmuz"); istenirse 1 gün / 1 hafta / 1 ay önce haber verir.
- **İşler**: iş ve projelerin başlık olur, altına takip ettiğin işleri yazarsın (ekle, işaretle, sola kaydırıp sil). İstediğin işe bir kez, her gün,
  haftalık, aylık ya da "her N günde bir" hatırlatma konur. "Toplu ekle" ile başlıklar tek seferde yapıştırılır (tireli satırlar işi olur).
- **Telefon ↔ bilgisayar**: bilgisayarda aynı uygulama tarayıcıda açılır: https://kuleli2.github.io/calisma-kutuphanesi/lux/www/
  Sunucu yok. İşler → "Telefon ↔ bilgisayar aktar" → Gönder (WhatsApp'ta kendine), öbür cihazda mesajı yapıştır → Birleştir.
  İki tarafta yapılan değişiklikler birleşir; aynı kayıt iki yerde değiştiyse son değişen kalır. Bilgisayarda hatırlatma yalnız sekme açıkken çalar.
- **Notlar, listeler, sayaçlar**, ana ekran **widget**'ı (sıradaki iş + mikrofon), **iki tema** (Altın / Gotik).
- **Lux'a gönder**: başka uygulamada Paylaş listesinden ya da yazı seçme menüsünden metni Lux'a yolla; Lux gün ve saati bulur, sorar,
  onaylayınca hatırlatma / not / liste yapar ve önceki uygulamaya döner. Paylaş çıkmayan yerde metni kopyala, Lux'ta **Kopyaladığımı ekle**'ye bas.
  Metin telefondan çıkmaz. Pano yalnız düğmeye basınca okunur, şifre olarak işaretli içerik alınmaz. Mesajın tamamı bildirimde görünmez, yalnız başlık görünür.
- **Yedek**: Ayarlar → Dışa aktar (dosyayı Drive'a ya da kendine gönder) / Geri yükle.

Sınırlar (dürüstçe): ses tanıma telefonun kendi servisini kullanır; bazı telefonlarda bunun için internet ya da Google uygulaması gerekir.
Cümle çözümleyici kurallıdır; anlamadığı cümlede saati sana sorar. Bilgisayar sürümü ve eşitleme yok.

## Sonraki sürümler
- 1.1: ilaç ve alışkanlık takibi, sabah özeti, rehberden doğum günleri.
- 1.2: birkaç soruyla kişiye uygun hediye rehberi (internetsiz).

## Geliştirme
- Arayüz: `www/` (düz HTML/CSS/JS, derleme yok). Tarayıcıda denemek için `www` klasöründe `python3 -m http.server` ve `index.html`.
- Android kabuğu: `android/` (Kotlin; WebView + alarm + bildirim + ses + widget). Derleme: `cd android && ./gradlew assembleDebug`.
- Tekrar kuralları iki yerde aynıdır: `www/js/rules.js` ve `android/.../Schedule.kt`. Birini değiştirince ötekini de değiştir.
- Testler: `node test/parse.test.mjs` ve `node test/shared.test.mjs`.
- GitHub Actions (`.github/workflows/lux-android.yml`) her gönderimde APK'yı derler, `main`'de "lux-latest" sürümüne koyar.
- `android/app/lux-debug.keystore` bilerek depoda: güncellemelerin eskisinin üstüne kurulması için sabit imza. Uygulama mağazaya konacaksa gerçek bir anahtar gerekir.
