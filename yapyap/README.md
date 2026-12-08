# YapYap

Dağınık yapı parçalarının (LEGO uyumlu) fotoğrafından parçaları tanıyan, bu parçalarla neler yapılabileceğini
öneren ve seçilen modeli adım adım 3D montaj olarak gösteren aile uygulaması (PWA). Derleme gerektirmez: düz HTML/JS.

- **Tara:** 1–12 fotoğraf yüklenir; her fotoğraf 1, 2×2 veya 3×3 bölgeye bölünüp Claude'a sordurulur, sonuçlar birleşir.
  Emin olunamayan parçalar kullanıcıya sorulur. (Şu an yalnızca claude.ai içinde çalışır, bkz. CLAUDE.md.)
- **Parçalarım:** envanter; elle ekleme, +/− düzeltme, kopyala/yapıştır ile cihazlar arası taşıma.
- **Fikirler:** 8 hazır model + Claude'un envantere göre tasarladığı modeller; "Hepsi var / Renk değiştirerek /
  Birkaç parça eksik / Daha çok parça gerek" gruplarında.
- **3D montaj:** Three.js r128, parmakla döndürme/yakınlaştırma, adım adım ekleme, eksik parçalar soluk.

Adres (GitHub Pages): https://kuleli2.github.io/calisma-kutuphanesi/yapyap/
claude.ai sürümü (yapay zekâlı): https://claude.ai/artifact/3f1MsE7r7mpdHubaEWiWJD

Yerelde denemek için: depo kökünde `python3 -m http.server`, sonra `/yapyap/`.
Hazır modelleri doğrulamak için: `node -e 'const Y=require("./yapyap/core.js");for(const m of Y.BUILTIN)console.log(m.id,Y.prepare(m).ok)'`
