# Eserlerim

Kitaplarım ve şarkılarım için kişisel galeri (PWA). Derleme gerektirmez: düz HTML/CSS/JS.

- Kitaplar: başlık, seri, durum (Planlanıyor / Yazılıyor / Tamamlandı), kapak görseli, özet, notlar.
- Şarkılar: ses dosyası (MP3, WAV, M4A…), sözler, prompt, kapak, yıl, etiketler.
- Bütün veriler telefonun içinde (IndexedDB) saklanır; sunucu yok, internetsiz çalışır.
- "Yedek" düğmesi her şeyi tek bir `.json` dosyasına indirir ve aynı dosyadan geri yükler.

Adres: https://kuleli2.github.io/calisma-kutuphanesi/eserlerim/
Yerelde denemek için: `python3 -m http.server` ve tarayıcıda `/eserlerim/`.
