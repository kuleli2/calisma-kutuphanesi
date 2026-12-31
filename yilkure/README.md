# Yılküre

Bir yılın içinde kurulduğu kar küresi (telefon için PWA; düz HTML/CSS/JS, derleme yok, Three.js `vendor/` içinde).

Canlı: https://kuleli2.github.io/calisma-kutuphanesi/yilkure/

Durum: **ilk sürüm**. Bilgisayarda, telefon boyutlu tarayıcıda baştan sona sınandı; gerçek telefonda akıcılığı ve sallama algılayıcısı henüz denenmedi.

## Nasıl işler
- 52 hafta 52 ev, 365 gün 365 pencere. Evler takvimle yükselir: önce kazık ve ip, sonra ahşap karkas ve iskele, yedinci gün çatı. Pencerenin ışığını o güne yazılan **tek cümle** yakar. Atlanan gün karanlık kalır, sonradan da yazılabilir.
- Yılın son günü tepedeki saat kulesinin feneridir (artık yılda bir önceki gün de kulededir). Kule gerçek saati gösterir.
- Yedi penceresi de yanan evin bacası tüter. Yanan her pencere müzik kutusundaki ezginin sıradaki notasını çalar.
- Gökyüzü saate, ayın evresi güne, bitki örtüsü mevsime uyar: kar, çiçek, ateşböceği, yaprak. Güneş Ankara’ya göre hesaplanır, konum istenmez.
- Küre parmakla döner, iki parmakla yaklaşır, telefon sallanınca kar kalkar, yandaki anahtara dokununca müzik çalar.
- **Yılı izle:** o güne kadar olan bölüm hızla akar. **Defter:** cümleler, arama, A5 kitap baskısı (yazdırma penceresinden PDF), metin dosyası.
- **Kuledeki mektup:** yıl sonundaki kendine yazılır, 31 Aralık’a kadar uygulama içinde okunmaz (cihazın saati değiştirilirse açılır; şifreli kasa değildir).
- **Kart:** kürenin resmine yazı konup paylaşılır; cümleler karta girmez.
- Yıl dönünce yeni küre başlar, eskisi Defter’deki yıl seçiminde durur.

## Gizlilik
Cümleler yalnız cihazdaki tarayıcı deposundadır, ağa hiçbir şey gitmez (sayfanın güvenlik kuralı dış adresleri kapatır). İsteğe bağlı parola AES-GCM + PBKDF2 (600 bin tur) ile şifreler; beş dakikadan uzun arka planda kalınca yeniden kilitlenir. Yedek dosyası her zaman parolalıdır. Unutulan parola geri getirilemez. Parola konmadan önce yazılanların diskte kalabilecek eski izleri için güvence verilmez.

## Çalıştırma
Klasörde `python3 -m http.server`, sonra tarayıcıda aç. Testler: `npm test`. Dosya değişince `sw.js` içindeki sürümü artır, yeni dosyayı oradaki listeye ekle (test eksikleri bulur). İkonlar: `node araclar/ikon.mjs`.

Dosyalar: `takvim.js` gün ↔ pencere, `arazi.js` tepe ve parseller, `ev.js` ev ve kule gövdesi, `gok.js` güneş/ay/mevsim, `parcacik.js` uçuşanlar, `golge.js` gölgelendiriciler, `sahne.js` üç boyutlu sahne, `muzik.js` müzik kutusu, `depo.js` saklama ve şifre, `ana.js` ekran.

Ezgi: Auld Lang Syne (anonim, telifsiz). Yazı tipi: Alegreya (SIL OFL). Three.js: MIT.
