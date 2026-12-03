# Proje Kararları ve Varsayımlar

Durum işaretleri: ✅ Önerildi (onay bekliyor) · ❓ Senin kararın gerekiyor · 🔒 Ana talimattan gelen değişmez kural

## A. Değişmez kurallar (ana talimattan)

| # | Kural |
|---|---|
| 🔒 R-1 | Her vakanın sabit, değiştirilemez gerçek çözümü vardır. |
| 🔒 R-2 | Turda tam 3 seçenek; yalnızca aktif oyuncu karar verir; seçilmeyenler diğer oyuncuya gösterilmez. |
| 🔒 R-3 | Çevrimdışı oyuncu için otomatik karar yok; oyun bekler. |
| 🔒 R-4 | Arayüz, hikâyeler ve belgeler Türkçe. |
| 🔒 R-5 | Ücretli API/abonelik/sunucu zorunlu değil; onaysız satın alma yok. |
| 🔒 R-6 | Çocuklara uygun içerik: şiddet, kan, cinsel içerik, aşırı korku yok. |
| 🔒 R-7 | Onay olmadan bir sonraki aşamaya geçilmez. |

## B. Teknik kararlar

| # | Karar | Gerekçe | Alternatif |
|---|---|---|---|
| ✅ K-1 | Arayüz: React + TypeScript + Vite, PWA | Tek kod, telefon + bilgisayar, ücretsiz | Expo (mağaza ücreti, daha karmaşık) |
| ✅ K-2 | Sunucu/veritabanı: Supabase ücretsiz plan | Hesap + PostgreSQL + yetkilendirme hazır, ayrı sunucu gerekmez | Neon + ayrı auth; kendi sunucumuz |
| ✅ K-3 | Oyun kuralları veritabanı fonksiyonlarında (RPC) | Hile ve çift kaydı sunucuda engeller | Ayrı backend (Edge Functions) – gerekirse eklenir |
| ✅ K-4 | Vaka gerçeği `case_secrets` tablosunda, oyunculara tamamen kapalı | Çözüm tarayıcıya hiç gitmez | — |
| ✅ K-5 | Yayın: Cloudflare Pages ücretsiz | Sınırsız bant genişliği | Vercel, Netlify |
| ✅ K-6 | İlk sürümde yapay zekâ yok; MockProvider + hazır metin | Ücretsiz ve her zaman açık model sunucusu yok; tutarlılık | Ollama'yı baştan zorunlu yapmak (ortağın oyunu senin PC'ne bağlı kalırdı) |
| ✅ K-7 | Vaka planları JSON + otomatik doğrulayıcı | Hikâye tutarlılığını makine kontrol eder | Elle kontrol |
| ✅ K-8 | Giriş: e-posta + şifre | Basit; kişisel veri minimum | Google ile giriş (sonra eklenebilir) |

## C. Oyun tasarımı kararları

| # | Karar | Gerekçe |
|---|---|---|
| ✅ K-9 | Sırası olmayan oyuncu karar veremez ama dosyayı okuyabilir, bağlantı/hipotez/not ekleyebilir | Bekleyen oyuncu da katkı verir |
| ✅ K-10 | Teori iki oyuncunun onayıyla gönderilir, tur sırasından bağımsız | "Ortak teori" şartı |
| ✅ K-11 | Puanlama: Kim 35, Nasıl 20, Neden 15, Deliller 30, ipucu kesintisi | Tahmin ile kanıtı ayırır |
| ✅ K-12 | Büyük Gizem çalışma adı: "Pusula Cemiyeti", sembol: sekiz kollu yıldız | Geçici; değiştirilebilir |
| ✅ K-13 | Gerçek şehirler, **kurgusal** kurumlar (Musée Lumière) | Gerçek kurumlara suç isnadından kaçınma |
| ✅ K-14 | İlk vaka 12 tur | Test edilebilir uzunluk (yaklaşık 6 tur/kişi) |
| ✅ K-15 | Kritik deliller en az 2 yoldan bulunur; hiçbir seçim oyunu kilitlemez | Zorluk kimseyi oyundan koparmasın |
| ✅ K-16 | Ekip başına aynı anda tek aktif vaka (ilk sürüm) | Basitlik |
| ✅ K-17 | Bir hesap = bir karakter = bir ekip (ilk sürüm) | Basitlik; sonradan genişletilebilir |

## D. Varsayımlar

| # | Varsayım |
|---|---|
| V-1 | İki oyuncu birbirini tanıyor (aile/arkadaş); herkese açık eşleştirme yok, yalnızca davet kodu. |
| V-2 | Oyunculardan biri çocuk olabilir; bu yüzden içerik ve kişisel veri kuralları buna göre. Yaş sorulmaz. |
| V-3 | Geliştirme Windows bilgisayarda yapılacak; oyun Android telefon ve bilgisayardan oynanacak (iPhone da desteklenir ama push bildirimi sınırlı). |
| V-4 | Oyuncular en az haftada bir oynar (Supabase uyku kuralı için). |
| V-5 | Kendi alan adı gerekmiyor; `*.pages.dev` adresi yeterli. |
| V-6 | Görseller ilk sürümde basit SVG çizimler olacak. |

## E. Riskler

| Risk | Etki | Önlem |
|---|---|---|
| Supabase projesi 1 hafta etkinlik olmazsa uyur | Oyun açılmaz (veri kaybolmaz) | Uyarı e-postasında panele gir; gerekirse Pro plan kararı |
| Ücretsiz planda otomatik yedek yok | Veri kaybı riski | Elle/komutla düzenli yedek |
| Ücretsiz plan koşulları değişebilir | Maliyet | Standart PostgreSQL kullanıyoruz → başka sağlayıcıya taşınabilir |
| Vaka yazımı zaman alır | İçerik darboğazı | Vaka şablonu + doğrulayıcı; Claude Code ile birlikte yazım |
| Dallanan hikâyede tutarsızlık | Oyun güveni bozulur | Otomatik yol simülasyonu (03, bölüm 2) |
| Yerel modellerin Türkçe kalitesi düşük olabilir | Anlatım kalitesi | Yapay zekâ isteğe bağlı; hazır metin her zaman yedek |
| iPhone'da web push kısıtlı | Bildirim gelmeyebilir | Ana ekrana ekleme rehberi; e-posta seçeneği sonra |
| Çocuk kullanıcı verisi (KVKK/GDPR) | Hukuki | Minimum veri, hesap silme, ebeveyn hesabından davet önerisi |

## F. Onaylanan kararlar (29 Kasım 2026)

| # | Karar |
|---|---|
| ✅ O-1 | Oyuncular baba–oğul ikilisi: 49 yaşında baba, 11 yaşında oğul. Metinler 11 yaşın rahat okuyacağı uzunlukta (paragraf başına 2–4 kısa cümle, sahne başına en çok ~600 karakter); derinlik, analiz ve çıkarım katmanlarında. |
| ✅ O-2 | Giriş: e-posta + şifre. "Şifremi unuttum" ile e-postaya sıfırlama bağlantısı gelir. |
| ✅ O-3 | İlk vaka: "Gece Pusulası" (Paris). |
| ✅ O-4 | Büyük Gizem: "Pusula Cemiyeti", sembol: sekiz kollu yıldız. (K-12 kesinleşti.) |
| ✅ O-5 | Supabase uyku uyarısı gelince panele girilecek. |
| ✅ O-6 | AŞAMA 1'e geçiş onaylandı. |

### Şifre sıfırlama e-postası için önemli not (K-18)

Supabase'in hazır e-posta servisi yalnızca deneme amaçlıdır: saatte çok az e-posta gönderir ve **yalnızca Supabase projesinin ekip üyelerine** gönderir. Yani oğlunun e-postasına şifre sıfırlama bağlantısı gitmeyebilir. Ayrıca yeni ücretsiz projelerde hazır servisle e-posta metinleri değiştirilemez (İngilizce kalır).

**Karar:** Ücretsiz bir "özel SMTP" (e-posta gönderme hesabı) bağlanacak. İki ücretsiz seçenek:
- **Gmail + uygulama şifresi** (önerilen, en kolay): Babanın Gmail hesabından gönderilir. İki adımlı doğrulama açık olmalı.
- **Brevo** ücretsiz planı: Ayrı bir gönderim hesabı; günlük gönderim sınırı var.

Bu bağlantı yapılınca e-posta metinleri Türkçeleştirilebilir. Kurulum: `KURULUM.md`, Adım 6.

### Çocuk hesabı (K-19) – güncellendi 1 Aralık 2026
Oğlun için yaş sorulmaz, hiçbir kişisel bilgi alınmaz.

✅ **O-7 (1 Aralık 2026): İkinci oyuncu yalnızca davet koduyla girer.** E-posta ve şifre yok. Supabase'in ücretsiz "anonim giriş" özelliğiyle cihaza özel bir hesap açılır.
- E-postasız hesap ekip **kuramaz**, yalnızca katılır (ekip, e-postalı babanın hesabına bağlı kalır).
- Cihaz değişirse/veri silinirse: baba **Ayarlar**'dan tek kullanımlık, 1 gün geçerli bir **yeniden bağlanma kodu** üretir. Oğul bu kodu aynı "Davet kodum var" kutusuna yazar; karakteri, ekibi ve oyun kayıtları yeni cihaza taşınır, eski cihazdaki giriş kapanır.
- İstenirse e-postayla hesap açma yolu da açık kalır.

## G. Onaylanan kararlar (3–4 Aralık 2026)

| # | Karar |
|---|---|
| ✅ O-8 | Yazı boyutu seçeneklerine **Küçük** eklendi. |
| ✅ O-9 | Uzmanlık avantajı iki yoldan: **uzman seçeneği** + **gizli katman/kişisel ekipman** (ayrıntı: `docs/02`, "Uzmanlık sistemi"). |
| ✅ O-10 | İki oyuncu aynı uzmanlığı seçebilir (serbest). |
| ✅ O-11 | Yol haritası: 1) uzmanlık + ekipman motoru ✅ → 2) "Gece Pusulası" tam vakası → 3) dünya haritası ve Büyük Gizem. Oyun uzun soluklu, sonsuz bir macera olarak tasarlanır. |
| ✅ O-12 | Yayın: Cloudflare Workers (GitHub'a bağlı), adres `https://iz-suruculer.kuleliali2.workers.dev`. `main`'e her gönderim siteyi kendiliğinden günceller. |
