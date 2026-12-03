# İZ SÜRÜCÜLER

**İki dedektif. Tek soruşturma. Sayısız gizem.**

İki oyuncunun farklı cihazlardan, farklı zamanlarda sırayla oynadığı, Türkçe, asenkron bir dedektiflik ve macera oyunu.

> **Durum:** AŞAMA 1 – Temel Altyapı kodu tamamlandı (61/61 veritabanı testi geçti; ikinci oyuncu e-postasız, davet koduyla girer; uzmanlık + ekipman sistemi kuruldu). Supabase kuruldu; oyun yayında: https://iz-suruculer.kuleliali2.workers.dev (her `main` güncellemesinde Cloudflare kendiliğinden yeniden yayınlar). Başlamak için: **`KURULUM.md`**.
>
> Komutlar: `npm run test:db` (veritabanı testleri) · `npm run dev` (oyunu çalıştır) · `npm run vaka -- content/cases/<vaka>.json` (vaka doğrula + SQL üret) · `npm run yedek` (yedek al)

---

## Bu klasörde ne var?

| Dosya | İçerik |
|---|---|
| `README.md` | Bu dosya. Projeye giriş ve dosya haritası. |
| `PROJECT_DECISIONS.md` | Verilen kararlar, yapılan varsayımlar, alternatifler ve onay bekleyen sorular. |
| `DEVELOPMENT_PLAN.md` | Aşama aşama geliştirme planı, her aşamanın bitiş ölçütleri ve ilk oynanabilir sürümün kapsamı. |
| `docs/01_GAME_DESIGN_DOCUMENT.md` | Oyun dünyası, tur döngüsü, bölümler, ilerleme. |
| `docs/02_CHARACTER_AND_PLAYER_SYSTEM.md` | Dedektif karakterleri, uzmanlıklar, deneyim, ekipmanlar. |
| `docs/03_CASE_AND_DETECTIVE_ENGINE.md` | Vaka planı yapısı, deliller, şüpheliler, ipucu ve çözüm puanlaması. İlk vaka taslağı burada. |
| `docs/04_TECHNICAL_ARCHITECTURE.md` | Teknoloji karşılaştırması, önerilen ücretsiz mimari, veritabanı, güvenlik, ücretsiz plan sınırları. |
| `docs/05_VISUAL_DESIGN_GUIDE.md` | Görsel dil, renkler, ekranlar, karakter tasarımı. |
| `docs/06_AI_NARRATIVE_ARCHITECTURE.md` | Yapay zekâ anlatıcı adaptörü, kurallar, JSON şeması, doğrulama. |
| `docs/07_OYUN_SISTEMLERI.md` | **Bütün oyun sistemleri tek yerde:** çağrılar, vaka yapısı, teori, ipucu, gelişim, harita, Büyük Gizem, yapım sırası. |
| `docs/test-raporlari/` | Her aşamanın test raporu. |
| `KURULUM.md` | Windows'ta adım adım kurulum ve deneme. |
| `YAYIN.md` | Oyunu internete koyma (Cloudflare Pages, ücretsiz): telefondan her yerden erişim. |
| `app/` | Oyunun arayüzü (React + TypeScript PWA). |
| `supabase/migrations/` | Veritabanı tabloları, güvenlik kuralları, oyun fonksiyonları. |
| `supabase/seed/` | Vakaların veritabanına yüklenecek SQL hâli (otomatik üretilir). |
| `supabase/tests/` | Otomatik kabul testleri. |
| `supabase/email-sablonlari/` | Türkçe e-posta şablonları. |
| `content/cases/` | Vaka planları (JSON). |
| `tools/` | Vaka doğrulayıcı, yedek alma. |

## Oyun tek cümlede

Her vakanın gerçek çözümü baştan yazılmış ve kilitlidir; iki oyuncu sırayla hikâyeyi ilerletir, ortak dosyada delil toplar ve bağlar, sonunda "kim, nasıl, neden ve hangi delille" sorularına birlikte cevap verir. Sistem bu cevabı gerçek vaka planıyla karşılaştırarak puanlar.

## Önerilen teknoloji (özet)

- **Uygulama:** React + TypeScript + Vite, telefona kurulabilen web uygulaması (PWA).
- **Sunucu ve veritabanı:** Supabase ücretsiz plan (hesaplar, PostgreSQL veritabanı, satır düzeyi yetkilendirme).
- **Yayın:** Cloudflare Pages ücretsiz plan.
- **Yapay zekâ:** İlk sürümde zorunlu değil. Hazır yazılmış hikâye metinleri + sahte (mock) anlatıcı. Ollama ile yerel model isteğe bağlı.

Ayrıntı ve gerekçeler: `docs/04_TECHNICAL_ARCHITECTURE.md`.

## Okuma sırası (önerilen)

1. `PROJECT_DECISIONS.md` → önce kararları ve sorularımı gör.
2. `docs/01` ve `docs/03` → oyunun nasıl oynanacağı.
3. `DEVELOPMENT_PLAN.md` → neyi hangi sırayla yapacağız.
4. Diğerleri → ihtiyaç oldukça.
