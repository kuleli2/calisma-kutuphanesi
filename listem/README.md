# Listem

Ailece (en fazla 3 kişi) paylaşılan hafta sonu alışveriş ve iş listesi. Telefona kurulabilen bir web uygulaması (PWA).

**Şu anki durum — 1. aşama:** uygulamanın kendisi hazır, ama liste yalnızca kullanılan cihazda saklanıyor.
Aile paylaşımı (Firebase), telefon bildirimleri ve planlı hatırlatmalar sonraki aşamalarda geliyor.
Firebase kurulum adımları o aşamada bu dosyaya eklenecek.

## Denemek için

Önizleme: <https://kuleli2.github.io/calisma-kutuphanesi/listem/> (depo `main`'e birleşince güncellenir)

Kendi bilgisayarında:

```bash
cd listem
npm install
npm run dev      # tarayıcıda açılacak adresi yazar
npm test         # liste ayrıştırma ve iş kuralı testleri
npm run build    # yayın için dist/ klasörü
```

## Klasörler

- `src/App.tsx` — ekran (onaylı tasarımın React'e taşınmış hali)
- `src/styles.css` — onaylı tasarımın stilleri
- `src/lib/parse.ts` — "Liste yapıştır" ayrıştırıcısı (onaylı tasarımdaki `parse()` birebir)
- `src/lib/logic.ts`, `src/lib/dates.ts` — gruplar, özet, işaretleme, tarih kuralları
- `src/lib/store.ts` — veri katmanı (şimdilik cihazda; sonra Firebase)
- `tests/` — birim testleri
- `scripts/logo.mjs` — logo (siyah zemin, gri file); `npm run icons` tüm ikon boyutlarını `public/icons/` içine üretir
- `tasarim/` — onaylı tasarım (`onayli-tasarim.html`) ve logo taslakları
