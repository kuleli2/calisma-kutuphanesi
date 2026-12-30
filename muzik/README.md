# Tını

Kendi şarkılarını albüm albüm dinlemek için telefon uygulaması (PWA). Düz HTML/CSS/JS, derleme yok. İlk adı "Müziğim"di; klasör adı ve veri tabanı adı (`muzigim`) şarkılar kaybolmasın diye değiştirilmedi.

- Albüm oluşturma, telefondan şarkı ekleme, sürükleyerek sıralama, sözler, karışık çalma, tekrar, kilit ekranı tuşları.
- Çalma ekranının dört görünümü var: Ölçülü (ışık halkası + ölçülü ses dalgası), Işık (yalnız halka), Dalga (ışık tanecikleri), Resim (şarkı ilerledikçe tamamlanan fotoğraf; `resim/` içinde 44 hazır görsel var, sıcak olanlar rastgele gelir ve şarkı boyunca yaklaşık 75 saniyede bir değişir, kaynakları `KAYNAKLAR.md`'de). Kullanıcının beğeni sırası da budur; görünümü koru.
- Albüm ışığının çevresindeki her nokta bir şarkıdır.
- Işığın ritmi, şarkı eklenince bir kez ölçülüp saklanır; çalma sırasında ses hattına girilmez. Böylece ekran kapalıyken çalma etkilenmez.
- Klasörden ekle: seçilen klasör hatırlanır (`showDirectoryPicker`, yoksa `webkitdirectory`), yalnız yeni ses dosyaları listelenir.
- Çalarken sağa sola kaydırınca albümde önceki/sonraki şarkıya geçilir.
- Albüm kapağı albüm sayfasında kare durur, küçük çalarda ve kilit ekranında da görünür. Işık dairesinin içine görsel konmaz (kullanıcı istemedi).
- Karaoke: `model/` içindeki Spleeter modeli (MIT, ilk kullanımda bir kez iner, IndexedDB'de durur) vokali telefonda ayırır (`js/karaoke.js`, `js/ayir.js`). Son 5 şarkının sözsüz hâli saklanır; şarkıya sözsüz kayıt eklenmişse o kullanılır.
- "Daha temiz hazırla": MDX-Net Inst HQ 3 modeli ekran kartında (WebGPU) çalışır, sonuç hızlı modelle bir kez daha süzülür (`js/yuksek.js`). Sonuç kendiliğinden silinmez.
- Vokal düğmesi yalnız ayrılan sesi çalar (asıl kayıt eksi sözsüz hâli); ayırmanın temizliğini duymak için.
- Akan sözler isteğe bağlıdır, söylenen kısım albümün renginde dolar (dize içi hız tahminidir); dizeler dokunarak eşlenir, `zaman` dizisi dize sayısıyla uyuşuyorsa geçerlidir.
- Favoriler nota simgesiyle işaretlenir (kullanıcı kalp ve lale istemedi). Uyku zamanlayıcısı var.
- Albüm tek ZIP dosyası olarak paylaşılır (`js/paylas.js`); aynı uygulamada geri açılır.
- İlmek'teki şarkılar aktarılabilir. İlmek'in kaydı yalnız okunur.
- Veriler telefonda, IndexedDB `muzigim` içinde. Sunucu ve dış istek yok (CSP ile de kapalı). Yedek tek `.muzigim` dosyasıdır.

Adres: https://kuleli2.github.io/calisma-kutuphanesi/muzik/
Yerelde: depo kökünde `python3 -m http.server`, sonra `/muzik/`. Testler: `node --test test/*.test.js`.
Dosya listesi değişirse `sw.js` içindeki `KABUK` ve sürüm de değişmeli.

## Sıradaki (Atölye)
- Ses kesme ve birleştirme, sözlü video.
