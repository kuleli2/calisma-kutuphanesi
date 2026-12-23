# Karot İngilizce

"A1-A2 İngilizce çalışma kitabı"nın uygulama hali (PWA). Derleme gerektirmez: düz HTML/CSS/JS.

- 46 ders (A1: 22, A2: 24): konu anlatımı, çizimler, 21 okuma metni, kendini kontrol eden 286 soru, ders sonu etkinlikleri.
- Kelime kartları (kutu yöntemi: her gün, 3 gün, hafta, ay). Yanlış yapılan soru bir hafta sonra "Yanlışlarım"da geri gelir.
- Sesli okuma telefonun kendi İngilizce sesiyle çalışır; kalitesi telefona bağlıdır.
- "Kendin yaz" metinlerini uygulama düzeltmez; kopyalanıp Claude sohbetine yapıştırılır.
- İlerleme yalnızca cihazda (localStorage, `karot-v1`); Ayarlar'dan yedek alınır. İlk açılıştan sonra internetsiz çalışır.

## Dosyalar
- `kaynak/kitap.md`: kitabın metni. Depo herkese açık olduğu için kişisel bilgiler (soyadı, telefon) uydurma olanlarla değiştirildi; yeni sürüm alınırsa yine değiştir.
- `araclar/cevaplar.mjs`: alıştırma cevapları ve kabul edilen seçenekler. `araclar/cizimler.mjs`: şemalar.
- `node araclar/uret.mjs` bunlardan `kitap.json` üretir. `kitap.json`'u elle düzenleme.
- Yayındaki alıştırmaların sırasını değiştirme: kayıtlı cevaplar ders, alıştırma kodu ve soru sırasıyla tutulur.

Adres: https://kuleli2.github.io/calisma-kutuphanesi/ingilizce/
Yerelde denemek için: bu klasörde `python3 -m http.server`.
