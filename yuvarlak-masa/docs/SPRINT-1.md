# Sprint 1 – Teknik temel (V0.1)

Hedef: `pnpm dev` ile açılan, yerel PostgreSQL'e bağlanan, testleri ve güvenlik kontrolleri geçen boş Yuvarlak Masa iskeleti. Departman, ajan, otomasyon YOK. Bulut hesabı YOK. Tamamen yerel ve ücretsiz.

## Kullanıcının hazırlığı

- [x] Git, Node.js (LTS), pnpm kurulu (Docker/WSL yok: yönetici yetkisi yok, PostgreSQL npm ile gelir)
- [ ] GitHub'da özel `yuvarlak-masa` deposu

## Görevler

**1. İskelet**

- [ ] Next.js App Router + TypeScript strict, pnpm
- [ ] Klasörler: `src/app`, `src/modules/{core,audit,approvals}`, `src/lib/{db,env,errors,logger,security,queue}`, `src/components`, `src/worker`, `tests/{integration,e2e}`, `scripts`, `docs/releases`
- [ ] ESLint + Prettier, `.gitignore` (`.env*` dahil), `.env.example`
- [ ] Tasarım temeli: `TASARIM.md` renkleri CSS değişkeni olarak, Space Grotesk + Instrument Serif yüklü (yalnızca token'lar; ekran yok)

**2. Veritabanı**

- [ ] `embedded-postgres` ile yerel PostgreSQL: `pnpm db:start` / `pnpm db:stop`, veri `.data/` klasöründe (gitignore'da); geliştirme + test veritabanı. Yönetici yetkisi gerektirmez.
- [ ] Drizzle bağlantısı ve migration komutları
- [ ] İlk tablolar: users, user_settings, departments (Y/Z/A seed), audit_logs, approvals
- [ ] Boş veritabanında migration'ın sıfırdan çalıştığını gösteren test

**3. Ortam ve hata yönetimi**

- [ ] Ortam değişkenleri Zod ile doğrulanır; eksikse anlaşılır Türkçe hata
- [ ] Ortak hata sınıfları; kullanıcıya Türkçe mesaj, logda ayrıntı
- [ ] Logger gizli alanları maskeler

**4. Güvenlik temeli**

- [ ] Güvenlik başlıkları (CSP, HSTS, X-Frame-Options…)
- [ ] Basit hız sınırlama
- [ ] Audit log servisi (her yazma işleminde kim/ne/ne zaman)
- [ ] Onay servisi iskeleti: işlem "bekliyor" kaydı açar; onaysız yürütülemez (birim testle kanıtla)

**5. Kuyruk ve worker**

- [ ] pg-boss kurulumu, `src/lib/queue` ince arayüzü
- [ ] `src/worker` giriş noktası; örnek bir zamanlanmış "sağlık" işi (yalnızca log)

**6. Test**

- [ ] Vitest (birim + test veritabanıyla entegrasyon)
- [ ] Playwright: ana sayfa masaüstü ve telefon boyutunda açılıyor
- [ ] `pnpm check` = typecheck + lint + test
- [ ] GitHub Actions: her push'ta `pnpm check`

**7. Kapanış**

- [ ] Geçici ana sayfa: "Yuvarlak Masa çalışıyor" + veritabanı bağlantı durumu (gerçek kontrol)
- [ ] Yedek alma ve geri yükleme betiği + bir kez denendi
- [ ] README: sıfırdan kurulum adımları
- [ ] `docs/releases/v0.1.md` raporu → kullanıcı onayı

## Kabul ölçütü

Temiz bir bilgisayarda README ile 15 dakikada çalışır hâle gelir; `pnpm check` hatasız geçer.

## Bu sprintte YAPILMAYACAKLAR

Giriş ekranı, Yuvarlak Masa ekranları, AI çağrısı, bulut dağıtımı, dosya yükleme. (Sprint 2 ve sonrası.)
