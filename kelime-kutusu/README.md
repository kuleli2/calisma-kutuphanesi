# Kelime Kutusu 🎁

5. sınıf öğrencisi için **Türkçe – İngilizce – Almanca** kelime öğrenme uygulaması.
Telefonu salla, sandığın kapağı açılsın ve o günün kelime kartları dökülsün!

- Telefon ve tablette çalışır, ana ekrana eklenebilir (PWA), **internetsiz** çalışır.
- Hesap yok, sunucu yok: tüm veriler cihazda (IndexedDB) durur.

## Çalıştırma

```bash
npm install
npm run dev      # geliştirme sunucusu (telefondan da açılabilir)
npm test         # birim testleri
npm run build    # yayın derlemesi (dist/)
```

Yayın: `main` dalına her gönderimde GitHub Actions uygulamayı GitHub Pages'e koyar
(`/calisma-kutuphanesi/kelime-kutusu/`).

İlerleme notları: [ILERLEME.md](ILERLEME.md) · Proje talimatı: [CLAUDE.md](CLAUDE.md)
