# Şakül

Türkçe iş programı ve proje takip uygulaması (MS Project'e benzer çekirdek + teknik ofis bölümleri).
Düz HTML/JS, derleme ve dış kütüphane yok, internetsiz çalışır (PWA). "Şakül" çalışma adıdır; ticari kullanımdan önce marka araştırması gerekir.

**Çalıştırma:** `index.html`'i tarayıcıda aç. Yayın: https://kuleli2.github.io/calisma-kutuphanesi/sakul/
**Test:** `node --test test/*.test.js`

## Dosyalar
- `js/motor.js`: takvim, kritik yol (FS/SS/FF/SF + gecikme), hakediş hesabı. Arayüzden bağımsız, testli.
- `js/taslak.js`: proje tiplerine göre tasarım ve resmî izin taslakları. Süreler tahmindir; dayanağı okunan maddeler notlarda (PAİY, 24.12.2026 değişikliği dâhil). Mevzuat değişince güncellenmeli.
- `js/gruplar.js`: iş grubu × işin niteliği × sözleşme modeli → `taslakUret()`. Bina gruplarında taban `TASLAK`'tan, ekler `GRUP[].ek`'ten gelir; takma adlar (AVAN, MIMARI, RUHSAT, ISKAN…) `ad_` ile çözülür. 360 birleşim testlidir.
- `js/ayak.js`: karbon, su ve sürdürülebilirlik verisi (her projede zorunlu bölüm). Y yılının verisi Y+1'de 1 Nisan'da istenir, 31 Ekim'de kapanır. Emisyon faktörü uygulamada bilerek boştur, merkez ekipten girilir. İş programındaki satırları `ayakProgram()` türetir; `p.isler`'e yazılmaz, bu yüzden silinemez ve kritik yolu etkilemez.
- `js/veri.js`: bölüm tanımları (`BOLUMLER`), tatiller, örnek proje, yedek doğrulama (`duzenle`), çakışma uyarıları.
- `js/uygulama.js`: ekranlar ve olaylar. `sw.js`: önbellek (dosya eklenirse `KABUK` listesine de ekle).

## Kurallar
- Veriler tarayıcıda (`localStorage`, `sakul-v1`). Yeni alan eklenirse `duzenle` içine de eklenmeli, yoksa açılışta silinir.
- Gerçek firma/proje bilgisi depoya konmaz (depo herkese açık). Örnek projedeki tutarlar uydurmadır.
- Onaylı hakedişte geçen kalemin birim fiyatı kilitlidir.
- Tasarım ve izin kaydı ile programdaki satırı tek şeydir: `P.izin[].gorev` → iş, `is.kayit` → 'tasarim' | 'izin'. Silme `isleriKaldir` ile yapılır, zincir kopmaz. Bunlar programı kaydırır.
- Malzeme çakışma uyarıları programı kendiliğinden kaydırmaz, yalnızca haber verir. Geçmişte kalan bitmemiş işler de kendiliğinden ileri alınmaz.

## Sıradakiler
1. Kullanıcının denemesinden çıkan düzeltmeler, A3 PDF çıktısı
2. MS Project XML alıp verme (`.mpp` doğrudan açılmaz)
3. Kaynaklar, adam-gün grafiği, S eğrisi, kazanılmış değer
4. Ticari sürüm için: kullanıcı hesabı, ortak çalışma, sunucu, KVKK
