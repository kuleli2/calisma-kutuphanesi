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

## Sıradaki fikirler (henüz onaylanmadı)
- Şarkı çalarken sözlerin ekranda akması.
- Kitap için PDF/metin ekleyip uygulama içinde okuma.
- Seriye göre gruplama (ör. Ömer Asaf'ın Maceraları).
