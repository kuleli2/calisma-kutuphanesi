# Sesli öğretmen paketi

A1-A2 kitabını ve 10 klasik hikâyeyi, sesli yapay zekâ (Gemini Live vb.) ile işlenecek 66 ders dosyasına çevirir.
Her dosya kendi kendine yeter: konu, dinleme metni, alıştırma, kelimeler, cevaplar, önceki derslerin tekrarı ve öğretmen talimatı.

- `kelimeler.mjs`: ders başına yeni kelimeler (A1 616, A2 720). `metinler.mjs`: okuma metni olmayan derslerin dinleme metinleri.
- `talimat.mjs`: öğretmen talimatı ve başlatma mesajı. `uret.mjs`: `../kaynak/kitap.md` ile birleştirip PDF üretir.
- Çalıştır: `NODE_PATH=$(npm root -g) node uret.mjs [klasör]` (varsayılan `cikti/`, depoya konmaz).
