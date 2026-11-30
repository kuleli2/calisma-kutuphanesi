# Yuvarlak Masa Şövalyeleri

Tek kullanıcılı, kişisel yapay zekâ ajansı. Şu an **V0.2 – dış çerçeve**: giriş + iki aşamalı doğrulama, Yuvarlak Masa ekranları (ÖRNEK VERİ), onaylar, projeler, arşiv, PWA. Yapay zekâ henüz çalışmıyor.

## Gerekenler

- Windows 10/11 (macOS/Linux da çalışır)
- [Git](https://git-scm.com/)
- [Node.js](https://nodejs.org/) LTS (24 veya üstü)
- pnpm: `npm install -g pnpm`

Yönetici yetkisi, Docker veya WSL **gerekmez**. PostgreSQL, `embedded-postgres` npm paketiyle proje içinde çalışır.

## Sıfırdan kurulum (yaklaşık 15 dakika)

Her komutu proje klasöründe, sırayla çalıştırın.

1. Paketleri kurun:
   ```
   pnpm install
   ```
2. Ortam dosyasını oluşturun (`.env.example` → `.env.local`):
   ```
   copy .env.example .env.local
   ```
   Sonra gizli anahtar üretin ve çıkan satırı `.env.local` içindeki `BETTER_AUTH_SECRET=` değerinin yerine yapıştırın:
   ```
   pnpm secret
   ```
3. Veritabanını başlatın (ilk seferde kurulum yapar; veriler `.data/` klasöründe durur):
   ```
   pnpm db:start
   ```
4. Tabloları oluşturun ve Y/Z/A departmanlarını ekleyin:
   ```
   pnpm db:migrate
   pnpm db:seed
   ```
5. Kendi hesabınızı oluşturun (yalnızca bir kez; uygulama tek kullanıcılıdır, şifre en az 12 karakter):
   ```
   pnpm user:create
   ```
6. Uygulamayı açın, sonra tarayıcıda http://localhost:3000 adresine gidin:
   ```
   pnpm dev
   ```
7. E-posta ve şifrenizle giriş yapın. İlk girişte **iki aşamalı doğrulama** kurulur: telefonunuzdaki doğrulama uygulamasıyla (Google Authenticator, Microsoft Authenticator vb.) QR kodu okutun ve 6 haneli kodu girin. Ekranda çıkan **yedek kodları** güvenli bir yere yazın.

İşiniz bitince veritabanını durdurun: `pnpm db:stop`

## Komutlar

| Komut                       | Ne yapar                                                         |
| --------------------------- | ---------------------------------------------------------------- |
| `pnpm dev`                  | Uygulamayı geliştirme modunda açar                               |
| `pnpm worker`               | Arka plan işçisini (worker) başlatır; 5 dakikada bir sağlık logu |
| `pnpm db:start` / `db:stop` | Yerel PostgreSQL'i başlatır / durdurur                           |
| `pnpm db:migrate`           | Veritabanı sürüm geçişlerini (migration) uygular                 |
| `pnpm setup:local`          | Yeni makinede tek komutla kurulum (env + veritabanı)             |
| `pnpm user:create`          | Tek kullanıcı hesabını oluşturur (bir kez)                       |
| `pnpm db:seed`              | Varsayılan departmanları ekler (tekrar çalıştırmak güvenli)      |
| `pnpm db:generate`          | Şema değişince yeni migration dosyası üretir                     |
| `pnpm db:backup`            | Veritabanı yedeği alır → `backups/<tarih>/`                      |
| `pnpm db:restore <ad>`      | Yedeği geri yükler; mevcut veri silinmez, yanında saklanır       |
| `pnpm check`                | Tip kontrolü + lint + testler (her değişiklikten sonra)          |
| `pnpm test:e2e`             | Uçtan uca testler (masaüstü + telefon görünümü)                  |

İlk kez `pnpm test:e2e` çalıştırmadan önce test tarayıcısını kurun: `pnpm exec playwright install chromium`

## Sorun giderme

- **"DATABASE_URL tanımlı değil"**: 2. adımı yapın (`.env.local` dosyası eksik).
- **Veritabanı bağlantı yok**: `pnpm db:start` çalıştırın. Hata sürerse ayrıntı için `.data/pg.log` dosyasına bakın.
- **Klasör yolunda Türkçe karakter var**: PostgreSQL bu tür yolları okuyamaz. Betikler Windows'un kısa yolunu (ör. `C:\AL9F15~1\...`) otomatik kullanır. Bu da çalışmazsa projeyi `C:\projeler\yuvarlak-masa` gibi bir klasöre taşıyın.

## Yapı

```
src/app          ekranlar (Next.js App Router)
src/modules      iş kuralları: core, audit, approvals
src/lib          ortak altyapı: db, env, errors, logger, security, queue
src/worker       arka plan işçisi
tests            unit, integration, e2e
scripts          veritabanı, migration, seed, yedekleme betikleri
drizzle          migration dosyaları
docs             plan, tasarım, sprint ve sürüm raporları
```

## İnternette yayın (ücretsiz)

Vercel + Neon ile, bilgisayar kapalıyken de telefondan kullanmak için adım adım rehber: [`docs/YAYIN.md`](docs/YAYIN.md).

## Bulut oturumu (Claude Code on the web)

Bilgisayar kapalıyken telefondan (Claude uygulaması → Code) ya da claude.ai/code'dan çalışmak için oturum GitHub'daki `kuleli2/calisma-kutuphanesi` deposunda açılır. Proje bu deponun `yuvarlak-masa/` klasöründedir. Yeni bir makinede tek komutla kurulum:

```
cd yuvarlak-masa
pnpm install
pnpm setup:local
```

`.env.local` yoksa rastgele gizli anahtarla oluşturulur; veritabanı başlatılır, tablolar ve departmanlar eklenir. Bulut makinesinin veritabanı boştur; bilgisayardaki `.data/` oraya taşınmaz.
