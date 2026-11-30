# Sprint 2 – Dış çerçeve (V0.2)

Hedef: Girişi korunan, tasarıma uygun Yuvarlak Masa iskeleti. Masaüstü ve telefonda açılır, DEMO veriyle çalışır. AI çağrısı yok.

## Görevler

**1. Giriş ve güvenlik**

- [x] Better Auth: e-posta + şifre, tek kullanıcı. Kayıt kapalı; ilk kullanıcı `pnpm user:create` betiğiyle oluşturulur.
- [x] TOTP iki aşamalı doğrulama zorunlu (ilk girişte kurulum, QR kod)
- [x] Giriş ekranı; girişsiz hiçbir sayfa açılmaz
- [x] CSRF: kaynak (origin) kontrolü; giriş denemelerinde hız sınırlama; giriş audit log'a düşer (çıkış kaydı henüz yok, Sprint 3)

**2. Ekranlar (TASARIM.md, DEMO veri)**

- [x] Masaüstü Yuvarlak Masa (`tasarim/masaustu-masa.html`)
- [x] Telefon: masa ve şövalye kartı (`tasarim/telefon-1-masa.html`, `telefon-3-sovalye-karti.html`)
- [x] Y / Z / A "yakında" sayfaları
- [x] Projeler ve Arşiv iskeleti; silme önce çöp kutusuna (yumuşak silme)
- [x] Onay ekranı: bekleyen kararlar, onayla/reddet (onay servisi + audit)

**3. Altyapı**

- [x] PWA: manifest, simge, çevrimdışı uyarısı
- [x] Dosya depolama arayüzü + yerel klasör sürücüsü (R2 sürücüsü dağıtımla)
- [x] CSP sıkılaştırma

**4. Kapanış**

- [x] Playwright: giriş + 2FA akışı, ekranlar masaüstü ve telefonda
- [x] `pnpm check` hatasız; `docs/releases/v0.2.md`
- [x] Bulut dağıtımı hazırlığı: Vercel + Neon (ücretsiz), bkz. `docs/YAYIN.md` ve `docs/releases/v0.2.1.md`. Hesapları kullanıcı açar.

## Kabul ölçütü

Şifre ve TOTP kodu olmadan hiçbir sayfa açılmaz; masa ekranı tasarıma uygun ve telefonda yatay kaydırma yok; `pnpm check` hatasız.

## Bu sprintte YAPILMAYACAKLAR

AI çağrısı, gerçek tartışma akışı, model yöneticisi, Kitap/Müzik stüdyosu, bütçe.
