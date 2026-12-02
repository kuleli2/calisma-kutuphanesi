# Oyunu İnternete Koyma (Cloudflare Pages, ücretsiz)

Bunu **bir kez** yaparsın. Sonra oyun `https://iz-suruculer.pages.dev` gibi kalıcı bir adreste açılır:
telefondan, her yerden, bilgisayar kapalıyken de. Bundan sonra yaptığım her güncelleme
GitHub'a gönderildiğinde oyun **kendiliğinden** yenilenir. Ödeme ya da kredi kartı gerekmez.

> Menü adlarının yanına tarayıcının Türkçe çevirisini parantez içinde yazdım; çeviri biraz farklı olabilir.

## Adım 1 – Supabase bilgilerini hazırla
Bilgisayarında `IZ_SURUCULER\app\.env.local` dosyasını Not Defteri ile aç. İçindeki iki değeri
Adım 3'te kullanacaksın:
- `VITE_SUPABASE_URL=...`
- `VITE_SUPABASE_ANON_KEY=...`

(Bu anahtar "herkese açık" anahtardır, sitede zaten görünür; sorun değil.
⚠ `service_role` / `secret` anahtarını **asla** Cloudflare'e yazma.)

## Adım 2 – Cloudflare hesabı ve GitHub bağlantısı
1. https://dash.cloudflare.com/sign-up → e-posta ve şifreyle ücretsiz hesap aç → e-postanı onayla.
2. Sol menü → **Workers & Pages (Çalışanlar ve Sayfalar)** → **Create application (Uygulama oluştur)**.
3. **Pages (Sayfalar)** sekmesini seç. (Ekranda yalnızca Workers görünüyorsa alttaki
   "Looking to deploy Pages? Get started" bağlantısına tıkla.)
4. **Import an existing Git repository (Mevcut bir Git deposunu içe aktar)** → **Get started (Başla)**.
5. **Connect GitHub (GitHub'ı bağla)** → GitHub'da izin ver. Depo seçiminde
   **Only select repositories (Yalnızca seçili depolar)** → `calisma-kutuphanesi` → **Install & Authorize (Yükle ve Yetkilendir)**.
6. Listeden `calisma-kutuphanesi` deposunu seç → **Begin setup (Kurulumu başlat)**.

## Adım 3 – Ayarlar (aynen yaz)
| Alan | Değer |
|---|---|
| **Project name (Proje adı)** | `iz-suruculer` → adresin `iz-suruculer.pages.dev` olur (alınmışsa sonuna bir şey ekle) |
| **Production branch (Üretim dalı)** | `main` |
| **Framework preset (Çerçeve ön ayarı)** | `None` (Yok) |
| **Build command (Derleme komutu)** | `npm run build` |
| **Build output directory (Çıktı dizini)** | `dist` |
| **Root directory (Kök dizin)** – "Advanced" / "Gelişmiş" altında | `IZ_SURUCULER/app` |

**Environment variables (Ortam değişkenleri)** → **Add variable (Değişken ekle)** ile iki satır:
| Variable name (Ad) | Value (Değer) |
|---|---|
| `VITE_SUPABASE_URL` | Adım 1'deki URL |
| `VITE_SUPABASE_ANON_KEY` | Adım 1'deki anahtar |

→ **Save and Deploy (Kaydet ve Dağıt)**. 1–3 dakika bekle. "Success" çıkınca adresin görünür.

## Adım 4 – Supabase'e yeni adresi bildir
Supabase → projen → **Authentication (Kimlik doğrulama)** → **URL Configuration (URL Yapılandırması)**:
- **Site URL:** `https://iz-suruculer.pages.dev` (kendi adresin) → **Save (Kaydet)**
- **Redirect URLs (Yönlendirme URL'leri)** → **Add URL (URL ekle)** → aynı adres → **Save**

(Bu, hesap onayı ve "şifremi unuttum" e-postalarındaki bağlantıların yeni adrese gitmesi içindir.)

## Adım 5 – Telefonda dene
- Telefonda adresi aç. Chrome menüsü → **Ana ekrana ekle** dersen uygulama gibi simgesi olur.
- Oğluna adresi ve davet kodunu gönder. O da "Davet kodum var" kutusuyla girer.

## İsteğe bağlı – gereksiz yeniden derlemeyi kapat
Depoda başka projeler de var; onlar değişince de oyun yeniden derlenir (zararı yok, sadece gereksiz).
Kapatmak için: Cloudflare → projen → **Settings (Ayarlar)** → **Builds (Derlemeler)** →
**Build watch paths (Derleme izleme yolları)** → Include (Dahil et): `IZ_SURUCULER/*`.

## Sorun giderme
| Belirti | Çözüm |
|---|---|
| Sitede "Kurulum eksik" | Adım 3'teki iki değişken eksik/yanlış. Cloudflare → projen → Settings → Variables and Secrets'ten düzelt → **Deployments → Retry deployment (Yeniden dene)**. |
| Derleme "Failed" (Başarısız) | Root directory `IZ_SURUCULER/app` mi? Hata yazısının ekran görüntüsünü Claude'a gönder. |
| Telefonda eski sürüm görünüyor | Sayfayı kapatıp yeniden aç; güncelleme kendiliğinden gelir. |
