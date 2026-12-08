# YapYap — proje talimatı ve devir notu

Kullanıcıyla Türkçe konuş, teknik ayrıntıyla kafasını karıştırma. Aile içi kullanım (kullanıcı ve oğlu).
Ücretli bir servise geçmeden önce mutlaka onay al.

## Dosyalar
- `core.js` — saf mantık (tarayıcı + Node): parça kataloğu (`PARTS`), renkler (`COLORS`), hazır modeller (`BUILTIN`),
  doğrulama + montaj adımı üretimi (`analyze`/`prepare`), envanter eşleştirme (`match`).
- `index.html` — arayüz, tarama, Claude istekleri, Three.js görüntüleyici. `manifest.json`, `sw.js`, ikonlar: PWA.

## Koordinat kuralları (modeller bunlara uymalı)
- x sağa, z öne, y yukarı. x/z birimi 1 çivi, y birimi 1 **plaka** (tuğla ve eğim = 3, plaka ve karo = 1).
- Parça `[id, renk, x, y, z, r]`; (x,y,z) ayak izinin en küçük köşesi ve alt yüzü. `r` 0–3 (90°); r tek ise genişlik/derinlik yer değiştirir.
- `slope_2xW`: W genişlik (x), 2 derinlik; r=0'da yüksek taraf küçük z'de, +z'ye alçalır (r=1 → +x, 2 → −z, 3 → −x).
- `analyze` çakışmayı, havada duran parçayı reddeder; adımları "yere ya da yerleştirilmişlere bağlanan en alçak parçalar" sırasıyla üretir (en fazla 6 parça/adım).
- Yeni hazır model eklersen yukarıdaki Node komutuyla `ok: true` olduğunu doğrula.

## Yapay zekâ nasıl bağlı (önemli)
- Tanıma ve tasarım `claude.use("sample")` ile yapılıyor: bu yalnızca sayfa **claude.ai artifact'i** olarak açıldığında
  vardır (artifact: https://claude.ai/artifact/3f1MsE7r7mpdHubaEWiWJD, `sample` yeteneği `images:true` ile tanımlı).
- GitHub Pages sürümünde `window.claude` yoktur: uygulama yapay zekâsız çalışır (elle envanter, hazır modeller, 3D montaj).
- `localStorage` anahtarları: `yapyap.inv`, `yapyap.others`, `yapyap.models`, `yapyap.strict` — değiştirme, eski veriler kaybolur.

## Durum ve sıradaki adımlar
1. **Şimdi:** Kullanıcı claude.ai sürümüyle gerçek bir yığında tarama deneyecek; sonuçlara (kaç parça vardı/kaçını buldu/
   hangi parçalarda yanıldı) göre `scanPrompt` ve bölgeleme iyileştirilecek.
2. **Kararlaştırılan yön — karma sürüm:** ücretsiz temel (şimdiki yapay zekâsız mod) + yalnızca API anahtarı girilince
   açılan tarama/tasarım. Anahtar sayfada durmamalı: küçük bir aracı (ör. Supabase Edge Function) Anthropic API'ye iletsin.
   `ask(prompt, images)` fonksiyonu tek giriş noktası; `sample` yerine aracıya istek atan bir sürümle değiştirilebilir.
   Başlamadan önce güncel API fiyatını kontrol edip kullanıcıya tahmini maliyeti söyle ve onay al.
3. Fikirler: tekerlek, yuvarlak parçalar gibi özel parçaları 3D'ye eklemek (şimdilik "Özel parçalar" listesinde duruyor);
   hazır model sayısını artırmak; envanteri cihazlar arası eşitlemek.
