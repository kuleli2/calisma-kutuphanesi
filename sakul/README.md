# Şakül

Türkçe iş programı ve proje takip uygulaması (MS Project'e benzer çekirdek + teknik ofis bölümleri).
Düz HTML/JS, derleme ve dış kütüphane yok, internetsiz çalışır (PWA). "Şakül" çalışma adıdır; ticari kullanımdan önce marka araştırması gerekir.

**Çalıştırma:** `index.html`'i tarayıcıda aç. Yayın: https://kuleli2.github.io/calisma-kutuphanesi/sakul/
**Test:** `node --test test/*.test.js`

## Dosyalar
- `js/motor.js`: takvim, kritik yol (FS/SS/FF/SF + gecikme), hakediş hesabı. Arayüzden bağımsız, testli.
- `js/veri.js`: bölüm tanımları (`BOLUMLER`), tatiller, örnek proje, yedek doğrulama (`duzenle`), çakışma uyarıları.
- `js/uygulama.js`: ekranlar ve olaylar. `sw.js`: önbellek (dosya eklenirse `KABUK` listesine de ekle).

## Kurallar
- Veriler tarayıcıda (`localStorage`, `sakul-v1`). Yeni alan eklenirse `duzenle` içine de eklenmeli, yoksa açılışta silinir.
- Gerçek firma/proje bilgisi depoya konmaz (depo herkese açık). Örnek projedeki tutarlar uydurmadır.
- Onaylı hakedişte geçen kalemin birim fiyatı kilitlidir.
- Çakışma uyarıları programı kendiliğinden kaydırmaz, yalnızca haber verir. Geçmişte kalan bitmemiş işler de kendiliğinden ileri alınmaz.

## Sıradakiler
1. Kullanıcının denemesinden çıkan düzeltmeler, A3 PDF çıktısı
2. MS Project XML alıp verme (`.mpp` doğrudan açılmaz)
3. Kaynaklar, adam-gün grafiği, S eğrisi, kazanılmış değer
4. Ticari sürüm için: kullanıcı hesabı, ortak çalışma, sunucu, KVKK
