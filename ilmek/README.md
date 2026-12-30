# İlmek

Kitaplarım ve şarkılarım için kişisel galeri (PWA). Derleme gerektirmez: düz HTML/CSS/JS.

- Tasarım: grafit/gri-siyah zemin; ekran boyunca bir ip uzanır, kaydırdıkça gümüş boncuk ipte seninle iner.
  Eserler ipe mandalla asılı 3B nesnelerdir: kitaplar sırtı ve sayfa kenarıyla döner, plaklar kılıfından çıkar.
  Onaylı taslak: `tasarim/taslak.html` — görünümü bu taslağa sadık tut.
- Kitaplar: başlık, seri, durum (Planlanıyor / Yazılıyor / Tamamlandı), kapak, özet, notlar, PDF.
  PDF uygulama içinde okunur (`vendor/pdfjs/` — pdf.js, Apache 2.0, internetsiz çalışır); kalınan sayfa hatırlanır,
  kapak yoksa PDF'in ilk sayfasından kapak çıkarılır.
- Şarkılar: ses dosyası (MP3, WAV, M4A…), sözler, prompt, kapak, yıl, etiketler; alttaki cam çalar.
- Veriler telefonun içinde (IndexedDB, veritabanı adı `eserlerim` — eski kayıtlar için değiştirme); sunucu yok, internetsiz çalışır.
- Üstteki indirme simgesi: tüm eserleri tek `.json` yedeğe indirir / geri yükler.

Adres: https://kuleli2.github.io/calisma-kutuphanesi/ilmek/
Yerelde denemek için: depo kökünde `python3 -m http.server`, sonra `/ilmek/`.
