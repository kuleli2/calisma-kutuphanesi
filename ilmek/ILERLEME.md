# İlmek — ilerleme ve devir notu

Bu proje claude.ai sohbetinde başladı; Claude Code'da buradan devam edilir. Önce README'yi oku.

## Kararlar (kullanıcı onayladı)
- Ad: **İlmek** (önce "Eserlerim" idi; IndexedDB adı `eserlerim` olarak kaldı, değiştirme).
- Mobilde bağımsız çalışan PWA; sunucu yok, veriler telefonda, internetsiz açılır.
- İlk aşamada yalnızca kullanıcı görecek (paylaşım yok).
- Tasarım: çok modern, gri-siyah; seni takip eden bir ip; 3B benzeri, gerçekçi görünüm.
  Onaylı taslak `tasarim/taslak.html` — görünümü koru.
- Şarkılar: ses dosyası + söz + (müzik üretimi) prompt. Kitaplar: tamamlanınca kapak görseli.
- Yayın: bu depo, GitHub Pages → https://kuleli2.github.io/calisma-kutuphanesi/ilmek/

## Yapılanlar
- Ana ekran: ipe asılı 3B kitaplar (dönen) ve plaklar (kılıftan çıkan), kaydırınca ipte kayan boncuk.
- Ekle / düzenle / sil, arama, Hepsi–Kitaplar–Şarkılar sekmeleri.
- Detay sayfası: özet, sözler, prompt (Kopyala düğmeleri), notlar.
- Cam görünümlü alt çalar (ileri-geri sarma, kilit ekranı bilgisi).
- Yedek: tek `.json` dosyasına indir / geri yükle.
- Ses yüklerken "yer yok" hatası: dosya saklanamazsa kopyası çıkarılıp yeniden deneniyor; kayıttan önce kalıcı depolama isteniyor ve boş yer kontrol ediliyor; hata mesajı dosya boyutunu ve kalan yeri gösteriyor (WAV ise MP3 öneriyor). Yedek ekranında kalan yer de görünüyor.

- Kitaba PDF eklenir, "Oku" ile tam ekran okunur (büyüt/küçült, sayfa sayacı, kalınan sayfa hatırlanır, Android geri tuşu okuyucuyu kapatır). Kapak yoksa PDF'in ilk sayfası kapak olur. PDF yedeğe de girer. pdf.js `vendor/pdfjs/` içinde (6.5.438 legacy).

## Sıradaki fikirler (henüz onaylanmadı)
- Şarkı çalarken sözlerin ekranda akması.
- Seriye göre gruplama (ör. Ömer Asaf'ın Maceraları).
