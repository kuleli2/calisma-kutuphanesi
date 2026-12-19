# Kelime Kutusu 🎁

5. sınıf öğrencisi için **Türkçe – İngilizce – Almanca** kelime öğrenme uygulaması.
Telefonu salla, sandığın kapağı açılsın ve o günün kelime kartları dökülsün!

- Telefon ve tablette çalışır, ana ekrana eklenebilir (PWA), **internetsiz** çalışır.
- Hesap yok, sunucu yok: tüm veriler cihazda (IndexedDB) durur.

## Neler var?

- 🎁 **Kutu:** oynak gözlü, konuşan sandık karakteri "Kutucuk". Telefonu salla (ya da "Salla!"), sandıktan günün kartları fizikle dökülür; eğince kayar.
  Karta dokun → çevir → "Biliyorum" (kutuya uçar) / "Tekrar" (yanda bekler). Bazen ✨ altın kart çıkar!
- 🎯 **Dil ve seviye:** Sadece İngilizce / sadece Almanca / ikisi birden; A1, A2, B1, B2 seviyelerinden bir ya da birkaçı (~2.800 kelime). Her dilin ilerlemesi ayrı tutulur.
- 📒 **Defterim:** seviye ve ünite filtresi, arama, kendi kelimeni ekle (emoji seçici).
- 🎮 **Oyunlar:** Eşleştir, Harf Karıştır, der·die·das hızlı tur.
- 🏅 **Rozetlerim:** günlük seri, öğrenilen kelimeler, Leitner kutuları, 17 rozet.
- ⚙️ **Ayarlar:** dil ve seviye, Kutucuk rengi, ses ve hız, günlük yeni kelime, JSON yedek al/yükle.
- Tekrar sistemi: Leitner (1 → 2 → 4 → 7 → 14 gün). Almanca artikeller renkli: der mavi, die kırmızı, das yeşil.

## Kelime listeleri
`src/veri/paketler.ts` (5. sınıf başlangıç paketleri, A1) ve `src/veri/seviyeler/{a1,a2,b1,b2}.txt`.
Seviye dosyası biçimi: `## Ünite|emoji` satırı üniteyi başlatır, sonra her satır
`İngilizce|Türkçe|Almanca|artikel (der/die/das/–)|emoji (isteğe bağlı)`. Satır eklemek güvenlidir;
kimlik İngilizce + Almanca'dan üretildiği için var olan bir satırın bu iki alanını değiştirmek o kelimenin ilerlemesini sıfırlar.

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
