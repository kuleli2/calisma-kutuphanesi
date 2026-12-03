# Oyunu İnternete Koyma (Cloudflare Pages, ücretsiz)

Bunu **bir kez** yaparsın. Sonra oyun `https://iz-suruculer.….workers.dev` gibi kalıcı bir adreste açılır:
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

## Adım 2 – GitHub bağlantısı
1. Cloudflare → sol menü **Compute (Hesapla)** → **Workers & Pages (Çalışanlar ve Sayfalar)**.
2. **Create application (Uygulama oluştur)** → **From Git repository (Git deposundan)** → **Connect GitHub (GitHub'ı bağlayın)**.
3. GitHub'da izin ver: **Only select repositories (Yalnızca seçili depolar)** → `calisma-kutuphanesi` → **Install & Authorize (Yükle ve Yetkilendir)**.
4. Listeden `calisma-kutuphanesi` deposunu seç → **Next (İleri)**.

## Adım 3 – Ayarlar (aynen yaz)
| Alan | Değer |
|---|---|
| **Project name (Proje adı)** | `iz-suruculer` (tam olarak bu; ayar dosyasındaki adla aynı olmalı) |
| **Build command (Derleme komutu)** | `npm run build` |
| **Deploy command (Dağıtım komutu)** | `npx wrangler deploy` (genelde zaten yazılıdır) |
| **Path / Root directory (Yol / Kök dizin)** – "Advanced settings" / "Gelişmiş ayarlar" altında | `IZ_SURUCULER/app` |
| **Production branch (Üretim dalı)** | `main` |

**Build variables (Derleme değişkenleri)** → **Add variable (Değişken ekle)** ile iki satır
(⚠ "Build" değişkeni olmalı; oyun derlenirken kullanılır):
| Variable name (Ad) | Value (Değer) |
|---|---|
| `VITE_SUPABASE_URL` | Adım 1'deki URL |
| `VITE_SUPABASE_ANON_KEY` | Adım 1'deki anahtar |

→ **Deploy (Dağıt)**. 1–3 dakika bekle. Bitince adresin görünür: `https://iz-suruculer.<hesap-adın>.workers.dev`.

## Adım 4 – Supabase'e yeni adresi bildir
Supabase → projen → **Authentication (Kimlik doğrulama)** → **URL Configuration (URL Yapılandırması)**:
- **Site URL:** Cloudflare'in verdiği adres (ör. `https://iz-suruculer.kuleliali2.workers.dev`) → **Save (Kaydet)**
- **Redirect URLs (Yönlendirme URL'leri)** → **Add URL (URL ekle)** → aynı adres → **Save**

(Bu, hesap onayı ve "şifremi unuttum" e-postalarındaki bağlantıların yeni adrese gitmesi içindir.)

## Adım 5 – Telefonda dene
- Telefonda adresi aç. Chrome menüsü → **Ana ekrana ekle** dersen uygulama gibi simgesi olur.
- Oğluna adresi ve davet kodunu gönder. O da "Davet kodum var" kutusuyla girer.

## İsteğe bağlı – gereksiz yeniden derlemeyi kapat
Depoda başka projeler de var; onlar değişince de oyun yeniden derlenir (zararı yok, sadece gereksiz).
Kapatmak için: Cloudflare → projen → **Settings (Ayarlar)** → **Build (Derleme)** →
**Build watch paths (Derleme izleme yolları)** → Include (Dahil et): `IZ_SURUCULER/*`.

## Sorun giderme
| Belirti | Çözüm |
|---|---|
| Sitede "Kurulum eksik" | Adım 3'teki iki değişken eksik/yanlış. Cloudflare → projen → Settings → Build → **Build variables** bölümünden düzelt → **Deployments (Dağıtımlar)** → yeniden derle. |
| Derleme "Failed" (Başarısız) | Root directory `IZ_SURUCULER/app` mi? Hata yazısının ekran görüntüsünü Claude'a gönder. |
| Telefonda eski sürüm görünüyor | Sayfayı kapatıp yeniden aç; güncelleme kendiliğinden gelir. |
