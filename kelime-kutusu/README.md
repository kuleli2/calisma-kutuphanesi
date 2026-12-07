# Kelime Kutusu 🎁

5. sınıf öğrencisi için **Türkçe – İngilizce – Almanca** kelime öğrenme uygulaması.
Telefonu salla, sandığın kapağı açılsın ve o günün kelime kartları dökülsün!

- Telefon ve tablette çalışır, ana ekrana eklenebilir (PWA), **internetsiz** çalışır.
- Hesap yok, sunucu yok: tüm veriler cihazda (IndexedDB) durur.

## Neler var?

- 🎁 **Kutu:** oynak gözlü, konuşan sandık karakteri "Kutucuk". Telefonu salla (ya da "Salla!"), sandıktan günün kartları fizikle dökülür; eğince kayar.
  Karta dokun → çevir → "Biliyorum" (kutuya uçar) / "Tekrar" (yanda bekler). Bazen ✨ altın kart çıkar!
- 📒 **Defterim:** 10 hazır ünite (187 kelime), arama, ünite filtresi, kendi kelimeni ekle (emoji seçici).
- 🎮 **Oyunlar:** Eşleştir, Harf Karıştır, der·die·das hızlı tur.
- 🏅 **Rozetlerim:** günlük seri, öğrenilen kelimeler, Leitner kutuları, 17 rozet.
- ⚙️ **Ayarlar:** diller (EN/DE), ses ve hız, günlük yeni kelime, JSON yedek al/yükle.
- Tekrar sistemi: Leitner (1 → 2 → 4 → 7 → 14 gün). Almanca artikeller renkli: der mavi, die kırmızı, das yeşil.

## Çalıştırma

```bash
npm install
npm run dev      # geliştirme sunucusu (telefondan da açılabilir)
npm test         # birim testleri
npm run build    # yayın derlemesi (dist/)
```

Yayın: `main` dalına her gönderimde GitHub Actions uygulamayı GitHub Pages'e koyar
→ https://kuleli2.github.io/calisma-kutuphanesi/kelime-kutusu/

İlerleme notları: [ILERLEME.md](ILERLEME.md) · Proje talimatı: [CLAUDE.md](CLAUDE.md)
