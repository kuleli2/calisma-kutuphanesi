# Claude Çalışma Kütüphanesi (çatı depo)

Bu depo kullanıcının tüm Claude Code çalışmalarını tutar. Her proje kökte kendi klasöründedir
(ör. `yuvarlak-masa/`). Kullanıcıyla Türkçe konuş; teknik ayrıntıyla kafasını karıştırma.

## Projeler
- `yuvarlak-masa/` — kendi `CLAUDE.md` dosyası var, o projede çalışırken onu oku.
- `pattis/` — "Pattis": çevrimdışı, yatay mini oyun kutusu PWA (Metrodan Kaçış: 7 bölüm — Ankara metrosu, Erciyes, Karadeniz, İstanbul, Kapadokya, Antep–Urfa, Ankara finali + Dağınık). Ayrıntılar README'de; TypeScript `npx tsc -p .` ile `js/`'e derlenir.
- `kupkup/` — "KüpKüp": mobil öncelikli 3D blok yapı-keşif oyunu (Vite + TS + Three.js, PWA). `npm install && npm run dev`; ayrıntılar README'de. Pages'e depo kökündeki `.github/workflows/pages.yml` ile yayınlanır.
- `kelime-kutusu/` — "Kelime Kutusu": 5. sınıf için TR–EN–DE kelime kartı PWA'sı (Vite + TS + Matter.js). Kendi `CLAUDE.md` (proje talimatı) ve `ILERLEME.md` dosyası var; çalışırken önce onları oku.
- `listem/` — "Listem": ailece paylaşılan hafta sonu alışveriş/iş listesi PWA'sı (Vite + React + TS; sonraki aşamada Firebase). Onaylı tasarım `listem/tasarim/onayli-tasarim.html`; görünümü birebir koru. Ayrıntılar README'de.
- `ilmek/` — "İlmek": kullanıcının kitapları ve şarkıları için kişisel galeri PWA'sı (düz HTML, derleme yok). Gri-siyah, ipe asılı 3B eserler; onaylı tasarım `ilmek/tasarim/taslak.html`, görünümü koru. Veriler telefonda IndexedDB'de. Ayrıntılar README'de.
- `yapyap/` — "YapYap": dağınık yapı parçalarının fotoğrafından parça tanıyan, model öneren ve 3D adım adım montaj gösteren aile PWA'sı (düz HTML, Three.js). Kendi `CLAUDE.md` (talimat + devir notu) var; çalışırken önce onu oku.
- `lux/` — "Lux": Android kişisel asistan (hatırlatma, not, sayaç, liste, rutin; sesli komut). Kotlin WebView kabuğu (`android/`) + düz HTML arayüz (`www/`). APK'yı `.github/workflows/lux-android.yml` derleyip "lux-latest" sürümüne koyar. Tekrar kuralı `www/js/rules.js` ile `Schedule.kt`'de aynı tutulmalı. İşler (proje başlıkları) ve WhatsApp ile cihazlar arası aktarım `www/js/aktar.js`'de; kullanıcının iş/proje adlarını koda koyma. Ayrıntılar README'de.
- `ingilizce/` — "Karot İngilizce": A1-A2 İngilizce çalışma kitabının uygulaması (düz HTML PWA). İçerik `kaynak/kitap.md` + `araclar/cevaplar.mjs`; değişince `node araclar/uret.mjs` çalıştır. `hikayeler/` alt klasöründe 20 resimli A1-A2 hikâye PDF’i (10 yetişkin klasiği + 10 masal) ve üreticileri var; kullanıcı yetişkin tarzını istiyor, yenilerde `siluet.mjs` kullan. Kişisel bilgi koyma. Ayrıntılar README'de.
- `orgu/` — "Örgü": hikâyeler için görsel olay örgüsü ağı (karakterler ip, sahneler düğüm; düz HTML, tek dosya, deneme aşaması). Ayrıntılar README'de.
- `sakul/` — "Şakül": Türkçe şantiye teknik ofisi uygulaması; sözleşmeden kesin kabule iş programı, metraj, hakediş, fiyat farkı, tedarik, taşeron, saha, kabul, sürdürülebilirlik. `cati/` altında piramit cam çatı ve yalıtım takibi (3B model + plan). Düz HTML PWA; testler `node --test test/*.test.js`. Gerçek iş/işveren/tutar koyma. Ayrıntılar README'de.
- `katman/` — "Katman": DWG, Office, PDF, arşiv ve başka dosyaları cihazda açan görüntüleyici PWA'sı (düz HTML, derleme yok). Sarı-siyah tasarım ve gülen kare logo onaylı, görünümü koru. Dosya değişince `python3 katman/araclar/surum.py` çalıştır. Ayrıntılar README'de.
- `muzik/` — "Tını": kullanıcının kendi şarkılarını albüm düzeninde dinlediği PWA (düz HTML, derleme yok). Koyu zemin, canlı ışık ve ölçülü ses dalgası tasarımı onaylı, görünümü koru. Sıradaki aşama ses kesme ve sözlü video. Ayrıntılar README'de.
- `kontrol-listesi/` — Bina haftalık/aylık kontrol formları (Excel + PDF, `araclar/uret.py` üretir). Kurum, kişi ve gerçek sayı koyma. Ayrıntılar README'de.
- `dokunulan-tas/` — "Dokunulan Taş": satranç tarihinde geçen 30 bölümlük (ikinci yolda 38) metinli macera oyunu (düz HTML PWA). 30 bölümün hepsi oynanıyor; her bölüm `bolumler/`, her geçiş `gecisler/` altında ayrı dosya. Kurgu `PLAN.md`'de, önce onu oku. Testler `npm test`.
- `cekirge/` — "Çekirge": satranç eğitmeni ve turnuva oyunu (düz HTML PWA). Hoca Ece, 19 yaşında, üniversite parası biriktiren iğneleyici bir dahi; öğrenci kırkında başlayan kullanıcı. Çalışmada hatayı anında söyler, turnuvada susar, maç sonunda rapor çıkarır. Günün beş sorusu, oyunsonu odası, açılış defteri, açık hesap, iddia ve haftalık karne var. Kareli defter tasarımı. Testler `npm test`; dosya değişince `sw.js` sürümünü artır. Ayrıntılar README'de.
- `mira/` — "Mira": fotoğraftan ölçü, metraj ve malzeme hesabı (düz HTML PWA). Oda modu (duvarlardan plan ve malzeme) ve telefon kamerasını tanıtma var. Kırmızı-beyaz mira tasarımı; her ölçüde dürüst ± hata payı şart, hesabı değiştirirsen `npm test` ile payın tuttuğunu denetle. Gerçek iş fotoğrafı ve ölçüsü koyma. Dosya değişince `sw.js` sürümünü artır. Ayrıntılar README'de.
- `yilkure/` — "Yılküre": bir yılın içinde kurulduğu 3B kar küresi (düz HTML PWA, Three.js `vendor/` içinde). Her hafta bir ev, her gün bir pencere; ışığı o güne yazılan tek cümle yakar. Kullanıcıya 2027 yılbaşı hediyesi. Cümleler yalnız cihazda kalır, dış istek ekleme. Testler `npm test`; dosya değişince `sw.js` sürümünü artır. Ayrıntılar README'de.
- `metrodan-kacis/` — Metrodan Kaçış'ın ilk tek oyunluk sürümü; artık `pattis/` içinde, bu klasör yedek.
- Gelişim Dünyası bu depoda değil: ayrı depo `kuleli2/gelisimdunyas-` (main'e gönderim canlı siteyi günceller).

## Yeni iş istenirse
- Kullanıcı hangi projeden söz ediyorsa o klasörde çalış.
- Yeni bir proje istenirse kökte kısa, anlaşılır adlı yeni bir klasör aç (Türkçe karakter ve boşluk kullanma,
  ör. `kelime-oyunu`); içinde ayrı `git init` yapma, bu depo zaten hepsini kapsar.
- Projeye kısa bir `README.md` koy: ne olduğu, nasıl çalıştırılacağı.
- Gizli bilgi taraması: `node .github/guvenlik/tara.mjs`. Bilinen bir örnek değere takılırsa istisna, gerekçesiyle `.github/guvenlik/istisnalar.json` içine yazılır.

## Bulutta (telefondan) çalışırken
- İşin bittiğinde değişiklikleri kaydet ve gönder. Mümkünse doğrudan `main`'e gönder
  (`git push origin HEAD:main`); olmazsa kendi `claude/...` dalına gönder — bilgisayar açılınca
  bu dallar otomatik olarak `main`'e birleştirilir. Kullanıcıdan PR birleştirmesini isteme.
- Gizli bilgileri (şifre, `.env`, anahtar) asla depoya koyma.

## Bilgisayarda
Her yanıttan sonra değişiklikler otomatik kaydedilip GitHub'a gönderilir; oturum başında son hal
ve buluttan gelen işler otomatik alınır (kanca: `~/.claude/scripts/otomatik-yedek.ps1`,
günlük: `.git/otomatik-yedek.log`). Elle commit/push gerekmez.
