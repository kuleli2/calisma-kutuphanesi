# Müziğim

Kendi şarkılarını albüm albüm dinlemek için telefon uygulaması (PWA). Düz HTML/CSS/JS, derleme yok. "Müziğim" geçici addır.

- Albüm oluşturma, telefondan şarkı ekleme, sürükleyerek sıralama, sözler, karışık çalma, tekrar, kilit ekranı tuşları.
- Çalma ekranının dört görünümü var: Ölçülü (ışık halkası + ölçülü ses dalgası), Işık (yalnız halka), Dalga (ışık tanecikleri), Resim (şarkı ilerledikçe tamamlanan fotoğraf; `resim/` içinde 19 hazır görsel var, kaynakları `KAYNAKLAR.md`'de). Kullanıcının beğeni sırası da budur; görünümü koru.
- Albüm ışığının çevresindeki her nokta bir şarkıdır.
- Işığın ritmi, şarkı eklenince bir kez ölçülüp saklanır; çalma sırasında ses hattına girilmez. Böylece ekran kapalıyken çalma etkilenmez.
- İlmek'teki şarkılar aktarılabilir. İlmek'in kaydı yalnız okunur.
- Veriler telefonda, IndexedDB `muzigim` içinde. Sunucu ve dış istek yok (CSP ile de kapalı). Yedek tek `.muzigim` dosyasıdır.

Adres: https://kuleli2.github.io/calisma-kutuphanesi/muzik/
Yerelde: depo kökünde `python3 -m http.server`, sonra `/muzik/`. Testler: `node --test test/*.test.js`.
Dosya listesi değişirse `sw.js` içindeki `KABUK` ve sürüm de değişmeli.

## Sıradaki (Atölye)
- Ses kesme ve birleştirme, sözleri şarkıya eşleme, sözlü video.
