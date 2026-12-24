# Hikâye kitapları (A1-A2)

## Klasikler (yetişkin seti, asıl set)
Siluet resimli 10 klasik (5 A1, 5 A2); PDF'ler `klasikler/` içinde. Metin ve sahneler `k1.mjs`, `k2.mjs`; çizim takımı `siluet.mjs`; üretmek için `NODE_PATH=$(npm root -g) node uret-klasik.mjs`.

## Masallar (ilk set, çizgi film tarzı)

Bilinen klasiklerden uyarlanmış 10 resimli İngilizce okuma kitabı (5 A1, 5 A2). Hazır PDF'ler `kitaplar/` içinde.

- Metin ve sahneler: `a1.mjs`, `a2.mjs` (`[[kelime|Türkçesi]]` sayfa altı sözlüğe düşer). Çizim takımı: `cizim.mjs`.
- PDF üretmek: `NODE_PATH=$(npm root -g) node uret.mjs` (Playwright gerekir; metin taşarsa ekrana yazar).
- Yalnızca telifi bitmiş masallar kullanılır; metinler ve resimler bu depo için hazırlandı.
