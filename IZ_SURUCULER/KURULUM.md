# Kurulum Rehberi (Windows) – AŞAMA 1

Bu rehber, oyunu kendi bilgisayarında çalıştırıp iki hesapla denemen için gereken her şeyi sırayla anlatır. Toplam süre: yaklaşık 45–60 dakika. **Hiçbir adımda ödeme yapılmaz, kredi kartı istenmez.**

> Komut yazman gereken yerlerde **PowerShell** kullan: Başlat menüsüne `PowerShell` yaz → aç. Komutu kopyala, PowerShell'e sağ tıkla (yapıştırır), Enter'a bas.

---

## Adım 1 – Gerekli programları kur (bir kez)

1. **Node.js (LTS sürüm):** https://nodejs.org → "LTS" yazan yeşil düğme → indir → hep "Next" ile kur.
2. **Git:** https://git-scm.com/download/win → indir → varsayılan ayarlarla kur.
3. PowerShell'i **kapatıp yeniden aç** ve kontrol et:
   ```powershell
   node -v
   git --version
   ```
   İkisi de bir sürüm numarası yazmalı (ör. `v22...`). Hata verirse bilgisayarı yeniden başlat.

## Adım 2 – Proje klasörünü yerleştir

1. İndirdiğin zip dosyasını aç.
2. `IZ_SURUCULER` klasörü çalışma kütüphanesinde duruyor: `C:\ALİ\3-KULELİ\Claude Çalışma Kütüphanesi\IZ_SURUCULER`
   (Bu yolda Türkçe karakter ve boşluk olsa da testler ve derleme sorunsuz çalıştı – 30 Kasım 2026.)
3. PowerShell'de:
   ```powershell
   cd "C:\ALİ\3-KULELİ\Claude Çalışma Kütüphanesi\IZ_SURUCULER"
   npm install
   cd app
   npm install
   cd ..
   ```
   Bu komutlar gerekli kütüphaneleri indirir (birkaç dakika sürebilir).
4. Veritabanı kurallarını test et:
   ```powershell
   npm run test:db
   ```
   Sonunda `Sonuç: 61 geçti, 0 kaldı` görmelisin. Bu testler internet veya Supabase gerektirmez.

## Adım 3 – Supabase projesi aç

1. https://supabase.com → **Start your project** → GitHub ya da e-posta ile hesap aç.
2. **New project**:
   - **Name:** `iz-suruculer`
   - **Database Password:** "Generate" ile üret ve **bir yere kaydet**.
   - **Region:** `Central EU (Frankfurt)` (Türkiye'ye en yakın).
   - Plan: **Free**.
3. Projenin hazırlanmasını bekle (1–2 dakika).

## Adım 4 – Veritabanını kur

1. Sol menüde **SQL Editor** → **New query**.
2. Bilgisayarında `supabase\migrations\20261129000001_temel_altyapi.sql` dosyasını **Not Defteri** ile aç → tümünü seç (Ctrl+A) → kopyala → SQL Editor'e yapıştır → **Run**.
   "Success. No rows returned" görmelisin.
3. Yeni bir sorgu aç. Aynı şekilde `supabase\migrations\20261201000001_davet_koduyla_giris.sql` dosyasını yapıştır → **Run**. (Bu, davet koduyla e-postasız girişi ekler.)
4. Aynı şekilde `supabase\migrations\20261204000001_uzmanlik_ve_ekipman.sql` dosyasını yapıştır → **Run**. (Uzmanlık ve ekipman sistemi.)
5. Aynı şekilde `supabase\migrations\20261205000001_paket_a.sql` dosyasını yapıştır → **Run**. (Çağrılar, şüpheliler/mekânlar/zaman çizelgesi, teori ve puan, Nuri Usta ipuçları, deneyim puanı.)
6. Aynı şekilde `supabase\migrations\20261231000001_close_case_yetkisi.sql` dosyasını yapıştır → **Run**. (Vaka kapatmayı girişsiz ziyaretçiye kapatır.)
7. Yeni bir sorgu aç. Bu kez `supabase\seed\deneme-01.sql` dosyasının içeriğini yapıştır → **Run**. (3 turluk deneme vakası.)
8. Aynı şekilde `supabase\seed\gece-pusulasi.sql` → **Run**. (İlk gerçek vaka: Paris, 12 tur.)
9. Kontrol: Sol menü **Table Editor** (Tablo Düzenleyici) → `cases_public` tablosunda "Gece Pusulası" ve "Kayıp Anahtar (Deneme Vakası)" satırları görünmeli.

> Daha önce kurduysan: Yalnızca henüz çalıştırmadığın dosyaları sırayla çalıştır. Seed (vaka) dosyalarını tekrar çalıştırmak zararsızdır.

## Adım 5 – Uygulamayı Supabase'e bağla

1. Supabase'de **Project Settings** (dişli simgesi) → **API Keys** (veya **API**).
2. İki değeri kopyalayacaksın:
   - **Project URL** (ör. `https://abcdxyz.supabase.co`) – "Data API" veya "General" bölümünde.
   - **anon** ya da **publishable** anahtar (herkese açık anahtar).
   - ⚠ **`service_role` / `secret` anahtarını buraya ASLA koyma.** O anahtar her şeye erişir.
3. `app` klasöründeki `.env.example` dosyasını kopyala, adını `.env.local` yap. Not Defteri ile aç, değerleri yapıştır:
   ```
   VITE_SUPABASE_URL=https://abcdxyz.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...  (veya sb_publishable_...)
   ```

## Adım 6 – Şifre sıfırlama e-postası (Gmail ile, ücretsiz)

Supabase'in hazır e-posta servisi yalnızca deneme amaçlı: saatte çok az e-posta gönderir ve sadece Supabase projesinin ekip üyelerine ulaşır. Hesap onayı ve şifre sıfırlama e-postalarının sorunsuz gelmesi için kendi Gmail hesabını bağlayacağız. (Oğlun davet koduyla gireceği için ona e-posta gitmesi gerekmez.)

**6a – Gmail uygulama şifresi al**
1. Google hesabında **2 Adımlı Doğrulama** açık olmalı: https://myaccount.google.com/security
2. https://myaccount.google.com/apppasswords → uygulama adı: `iz-suruculer` → **Oluştur**.
3. Gösterilen 16 harfli şifreyi kopyala (boşluksuz). Bu şifre yalnızca e-posta göndermek içindir; asıl Gmail şifren değildir.

**6b – Supabase'e bağla**
1. Supabase → **Authentication** → **Emails** → **SMTP Settings** → **Enable custom SMTP**.
2. Doldur:
   - Sender email: Gmail adresin
   - Sender name: `İZ SÜRÜCÜLER`
   - Host: `smtp.gmail.com`  · Port: `465`
   - Username: Gmail adresin  · Password: 16 harfli uygulama şifresi
3. **Save**.

**6c – E-postaları Türkçeleştir**
1. Aynı yerde **Templates** sekmesi.
2. **Confirm signup**: Konu `İZ SÜRÜCÜLER – Hesabını onayla`; içerik olarak `supabase\email-sablonlari\hesap-onay.html` dosyasının içeriğini yapıştır.
3. **Reset Password**: Konu `İZ SÜRÜCÜLER – Şifreni yenile`; içerik `sifre-sifirlama.html`.

**6d – Dönüş adreslerini ayarla**
1. **Authentication** → **URL Configuration**.
2. **Site URL:** `http://localhost:5173`
3. **Redirect URLs** → Add URL: `http://localhost:5173`
   (Oyunu internete koyunca buraya Cloudflare adresi (`https://iz-suruculer.kuleliali2.workers.dev`) eklenecek: `YAYIN.md`, Adım 4.)

**6e – Davet koduyla girişi aç (oğlun için, e-postasız)**
1. **Authentication** → **Sign In / Providers** (bazı ekranlarda **Providers**).
2. **Allow anonymous sign-ins** anahtarını **aç** → **Save**.

Böylece oğlun e-posta ve şifre girmeden, yalnızca senin verdiğin davet koduyla girer. Hesabı kendi cihazında saklanır. Cihazı değişirse ya da tarayıcı verileri silinirse: sen **Ayarlar → Yeniden bağlanma kodu üret**'e dokunursun, o da yeni cihazda kodu "Davet kodum var" kutusuna yazar. Dedektifi ve oyunu aynen geri gelir.

## Adım 7 – Oyunu çalıştır ve dene

```powershell
cd "C:\ALİ\3-KULELİ\Claude Çalışma Kütüphanesi\IZ_SURUCULER"
npm run dev
```
Ekranda `Local: http://localhost:5173` yazacak. Tarayıcıda bu adresi aç.

**İki oyunculu deneme (tek bilgisayarda):**
1. Normal Chrome penceresi = Baba. **Gizli pencere** (Ctrl+Shift+N) = Oğul.
2. Baba: e-posta ile hesap aç → e-postadaki onay bağlantısına tıkla → giriş yap → dedektifini oluştur.
3. Baba: **Yeni ekip kur** → davet kodunu kopyala.
4. Oğul (gizli pencere): giriş ekranının altındaki **Davet kodum var** kutusuna kodu yapıştır → **Kodla gir**.
5. Oğul dedektifini oluşturur ve otomatik olarak ekibe katılır.
6. Baba'nın ekranı birkaç saniye içinde Karargâh'a geçer → **Göreve hazırız** → **Karar ver**.
7. Oğul'un ekranında **SIRA SENDE** belirmeli.

**Telefonda denemek:** Telefon ve bilgisayar aynı Wi-Fi'deyse, `npm run dev` çıktısındaki `Network: http://192.168.x.x:5173` adresini telefonda aç. (Her yerden açmak için oyunu internete koy: **`YAYIN.md`**.)

Durdurmak için PowerShell'de **Ctrl+C**.

## Adım 8 – Yedek alma (önerilir)

1. Supabase → **Project Settings** → **API Keys** → **secret / service_role** anahtarını kopyala.
2. `tools` klasöründe `.env.local` adında bir dosya oluştur:
   ```
   SUPABASE_URL=https://abcdxyz.supabase.co
   SUPABASE_SECRET_KEY=...gizli anahtar...
   ```
   ⚠ Bu dosyayı kimseyle paylaşma, GitHub'a yükleme (proje bunu zaten engelleyecek şekilde ayarlı).
3. Yedek almak için:
   ```powershell
   npm run yedek
   ```
   Veriler `yedekler\TARİH` klasörüne kaydedilir. Haftada bir yapman yeterli.

## Sorun giderme

| Belirti | Çözüm |
|---|---|
| `npm.ps1 cannot be loaded because running scripts is disabled` | PowerShell'de bir kez çalıştır: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` → `E` (Evet). Ya da `npm` yerine `npm.cmd` yaz (ör. `npm.cmd run dev`). |
| "Kurulum eksik" ekranı | `app\.env.local` yok ya da değerler yanlış. Dosya adının `.env.local.txt` olmadığından emin ol (Dosya Gezgini → Görünüm → Dosya uzantılarını göster). |
| "E-posta veya şifre hatalı" | Hesap onay e-postasına tıklandı mı? |
| Onay/sıfırlama e-postası gelmiyor | Spam klasörü; Adım 6b'deki bilgiler; Supabase → Authentication → Logs. |
| "Çok fazla e-posta istendi" | Saatlik sınıra takıldın. Authentication → Rate Limits'ten "emails per hour" değerini artırabilirsin (özel SMTP bağlıysa). |
| Ortağın katıldı ama ekran değişmiyor | "Şimdi kontrol et"e dokun ya da sayfayı yenile. |
| "Davet koduyla giriş henüz açılmamış" | Adım 6e'deki **Allow anonymous sign-ins** ayarını aç. |
| Oğlun telefon değiştirdi / giriş kayboldu | Baba: **Ayarlar → Yeniden bağlanma kodu üret**. Oğul yeni cihazda kodu **Davet kodum var** kutusuna yazar. |
| Proje "Paused" | Supabase paneline gir → **Restore project**. Veriler kaybolmaz. |
