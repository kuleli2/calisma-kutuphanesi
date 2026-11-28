# Yuvarlak Masa Şövalyeleri – başlangıç

## 1. Programları kontrol et

Başlat menüsüne "PowerShell" yaz, aç, sırayla çalıştır:

```
git --version
node -v
pnpm -v
docker --version
wsl --status
claude --version
```

Hata veren olursa kur:

- Git: git-scm.com (varsayılan ayarlar)
- Node.js: nodejs.org → "LTS" sürüm
- pnpm: Node kurulduktan sonra `corepack enable pnpm`
- Docker Desktop: docker.com (WSL2'yi etkinleştirmeni isteyebilir; bilgisayarı yeniden başlat)

## 2. Klasörü hazırla

1. Zip'i aç; çıkan klasörün adını `yuvarlak-masa` yap. Proje klasörünün adında Türkçe harf ve boşluk olmasın; geliştirme araçları bunlarda sorun çıkarabiliyor.
2. Klasörü şuraya taşı:
   `C:\ALİ\3-KULELİ\Claude Çalışma Kütüphanesi\yuvarlak-masa`
3. PowerShell'de (tırnaklarla birlikte):
   `cd "C:\ALİ\3-KULELİ\Claude Çalışma Kütüphanesi\yuvarlak-masa"`
4. `claude` yazıp Claude Code'u başlat. Masaüstü uygulamasını kullanıyorsan: yeni Code oturumu → bu klasörü seç.

Not: Docker veya pnpm, üst klasördeki Türkçe harf ya da boşluk yüzünden hata verirse klasörü olduğu gibi `C:\projeler\yuvarlak-masa` gibi sade bir yola taşı; başka hiçbir şey değişmez.

## 3. Claude Code'a ilk mesaj (aynen yapıştır)

```
Merhaba. Bu klasör "Yuvarlak Masa Şövalyeleri" projesi. Önce CLAUDE.md'yi, sonra docs/SPRINT-1.md'yi oku.
docs/PLAN.md ve docs/TASARIM.md'yi yalnızca gerektiğinde, ilgili bölümüyle oku.
Bilgisayarımdaki kurulu araçları kontrol et ve eksik varsa adım adım söyle.
Sonra Sprint 1 için en fazla 10 maddelik bir plan yaz ve onayımı bekle.
Onaydan sonra görevleri sırayla yap; her bölüm bitince kısa durum ver.
Token tasarrufu önemli: gereksiz dosya okuma, tekrar ve kapsam dışı iş yapma.
```

## 4. Sprint bitince

Claude Code `docs/releases/v0.1.md` raporunu yazacak. Raporu claude.ai'deki sohbete getir; birlikte değerlendirip Sprint 2'ye karar verelim.

## Tasarruf ipuçları

- Her sprinti yeni bir Claude Code oturumunda başlat; CLAUDE.md bağlamı zaten taşır.
- Uzun hata çıktısını yapıştırmak yerine "son hatayı özetle" de.
- Bir şey çalışmıyorsa aynı isteği tekrar tekrar yazma; Claude Code'dan durumu özetlemesini iste.
