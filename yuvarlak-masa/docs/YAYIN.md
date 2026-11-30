# Yuvarlak Masa'yı internete koymak (ücretsiz)

Bu adımlardan sonra uygulama bilgisayarın kapalıyken de telefondan ve bilgisayardan açılır.
Hepsi telefondan yapılabilir. Toplam süre yaklaşık 20 dakika. Hiçbir adımda kredi kartı gerekmez.

Kullanılan ücretsiz servisler:

- **Vercel** uygulamayı çalıştırır.
- **Neon** veritabanını tutar.

## Başlamadan önce: 3 gizli değer hazırla

Bunları bir yere not et (ör. telefonun şifre yöneticisi). Hiçbirini kimseyle, sohbette de paylaşma.

| Ad                   | Ne olmalı                                                                                    |
| -------------------- | -------------------------------------------------------------------------------------------- |
| `BETTER_AUTH_SECRET` | En az 40 karakterlik rastgele harf ve rakam dizisi. Şifre yöneticisinin "güçlü şifre öner" özelliği işini görür. |
| `CRON_SECRET`        | Yine en az 40 karakterlik, ama ilkinden **farklı** bir dizi.                                 |
| `SETUP_CODE`         | En az 16 karakterlik bir kurulum kodu. Yalnızca ilk hesabını açarken bir kez kullanacaksın.  |

## 1. Vercel hesabı

1. **vercel.com** adresine git, **Sign Up** (Kaydol) düğmesine bas.
2. **Hobby** (ücretsiz, kişisel kullanım) seçeneğini seç ve **Continue with GitHub** ile GitHub hesabınla gir.

## 2. Projeyi içeri al

1. **Add New… → Project** yolunu izle.
2. Listede `calisma-kutuphanesi` deposunu bul ve **Import** düğmesine bas.
   - Depo listede yoksa **Adjust GitHub App Permissions** bağlantısına bas, bu depoya erişim izni ver.
3. **Root Directory** (kök klasör) alanında **Edit** düğmesine bas ve `yuvarlak-masa` klasörünü seç. Bu önemli.
4. **Environment Variables** (ortam değişkenleri) bölümünü aç ve şu 4 satırı ekle:
   - `BETTER_AUTH_SECRET` = hazırladığın 1. değer
   - `CRON_SECRET` = hazırladığın 2. değer
   - `SETUP_CODE` = hazırladığın kurulum kodu
   - `ENABLE_EXPERIMENTAL_COREPACK` = `1`
5. **Deploy** düğmesine bas. **İlk deneme hata verecek; bu normal**, çünkü henüz veritabanı yok.

## 3. Ücretsiz veritabanı (Neon)

1. Vercel'de projenin sayfasına git, **Storage** sekmesini aç.
2. **Create Database** düğmesine bas ve **Neon** seçeneğini seç.
3. Sorulan seçenekleri şöyle doldur:
   - Plan: **Free** (ücretsiz)
   - Bölge: **Frankfurt** (AWS eu-central-1)
4. Veritabanını projeye bağla. Bütün ortamlar (Production, Preview, Development) işaretli kalsın. Vercel, veritabanı adresini (`DATABASE_URL`) kendisi ekler.

## 4. Yeniden yayınla

1. **Deployments** sekmesine git.
2. En üstteki kaydın sağındaki **⋯** menüsünü aç ve **Redeploy** seçeneğine bas.
3. Durum **Ready** olunca uygulama yayındadır. Adresi proje sayfasında görürsün (ör. `https://yuvarlak-masa-xxxx.vercel.app`).

## 5. Kendi hesabını aç (bir kez)

1. Adresin sonuna `/ilk-kurulum` ekleyip aç (ör. `https://yuvarlak-masa-xxxx.vercel.app/ilk-kurulum`).
2. Kurulum kodunu, e-postanı ve en az 12 karakterlik şifreni yaz. **Hesabı oluştur** düğmesine bas.
3. Giriş sayfasına yönlendirilirsin. E-posta ve şifrenle giriş yap.
4. İki aşamalı doğrulamayı kur: telefondaki doğrulama uygulamasıyla (Google Authenticator vb.) QR kodu okut.
5. Ekranda çıkan **yedek kodları** güvenli bir yere yaz.

Hesap açıldıktan sonra kurulum sayfası kendiliğinden kapanır. İstersen Vercel'de **Settings → Environment Variables** bölümünden `SETUP_CODE` satırını silebilirsin.

## 6. Uygulama olarak ekle

- **Android (Chrome):** Adresi aç, sağ üstteki **⋮** menüsüne bas, **Ana ekrana ekle** (ya da **Uygulamayı yükle**) seçeneğini seç.
- **Bilgisayar (Chrome / Edge):** Adres çubuğunun sağındaki **yükle** simgesine bas.

## Bilmen gerekenler

- **Bilgisayardaki ile buluttaki veriler ayrıdır.** Bilgisayardaki yerel veritabanı buluta taşınmaz. Buluttaki uygulama boş başlar; masadaki içerik zaten örnek veri.
- **Kodda yapılan değişiklikler kendiliğinden yayına girer.** GitHub'da `main` dalına gelen her değişiklik siteyi günceller. Diğer dallar yayınlanmaz.
- **Ücretsiz sürümün sınırları var.** Vercel'de zamanlanmış işler günde bir kez çalışır (şu an yalnızca küçük bir temizlik işi var). Neon'da 0,5 GB yer var; bu tek kişilik kullanım için fazlasıyla yeterli.
- **Bir şey ters giderse** Vercel'de **Deployments** sekmesinden son kaydı aç ve **Build Logs** bölümüne bak. Hata metnini kopyalayıp Claude'a göster. Gizli değerler bu kayıtlarda görünmez.
