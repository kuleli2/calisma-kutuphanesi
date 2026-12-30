# Katman

Belge, çizim ve arşivleri tek yerden açan görüntüleyici (düz HTML PWA, derleme yok).
Adres: https://kuleli2.github.io/calisma-kutuphanesi/katman/

- DWG, DXF (katman, pafta, ölçme), PDF, Word, Excel, PowerPoint, ODF, RTF, e-posta, resim, metin, ses, video
- ZIP, RAR, 7Z, TAR, GZ: listeleme, içinden açma, çıkarma
- Dosyalar cihazda açılır; sayfanın güvenlik kuralı (CSP) başka sunuculara bağlantıyı engeller

## Çalıştırma
`python3 -m http.server --directory katman 8000`, sonra `http://localhost:8000`

## Dosyalar
`app.js` tür belirleme ve gezinme, `cad.js` + `cad-worker.js` çizim, `sheet.js` + `sheet-worker.js` tablo,
`docs.js` belgeler, `archive.js` + `archive-worker.js` arşiv, `ui.js` ortak araçlar, `vendor/` kütüphaneler.

Bir dosya değişince `python3 katman/araclar/surum.py` çalıştır; yoksa kurulu uygulamalar eski sürümde kalır.

## Bilinen sınırlar
Düzenleme yok. Eski .doc/.ppt yalnız metin. Excel grafikleri ve DWG 3B katıları görünmez.
Parolalı Office, parolalı 7Z ve parçalı RAR açılmaz.

## Lisans
DWG okuyan LibreDWG GPL-3.0 lisanslıdır; dağıtımda kaynak açık kalmalı. Liste: `LISANSLAR.txt`.
