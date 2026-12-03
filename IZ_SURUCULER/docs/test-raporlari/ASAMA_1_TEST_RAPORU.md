# AŞAMA 1 – Test Raporu

**Tarih:** 29 Kasım 2026 · **Durum:** Kod tamamlandı; gerçek Supabase üzerinde senin denemen bekleniyor.

## Yapılanlar
- Veritabanı: 9 tablo, satır düzeyi güvenlik, 6 oyun fonksiyonu (`save_profile`, `create_team`, `renew_invite_code`, `join_team`, `start_case`, `submit_decision`).
- Vaka doğrulayıcı + SQL üretici (`npm run vaka`), 3 turluk deneme vakası.
- Uygulama (PWA): Giriş / Hesap açma / Şifremi unuttum / Yeni şifre, Karakter oluşturma, Ekip kurma–katılma, Karargâh, Karar ekranı, Soruşturma dosyası (basit), Bölüm geçmişi, Ayarlar (yazı boyutu).
- Anlık "Sıra sende" güncellemesi (Realtime) + uygulamaya dönünce ve 30 sn'de bir yedek kontrol.
- Türkçe e-posta şablonları, yedek alma komutu, Windows kurulum rehberi.

## Otomatik kabul testleri (`npm run test:db`) – 29/29 geçti
Veritabanı kuralları gerçek PostgreSQL motoruyla (PGlite) test edildi:

| Kabul ölçütü (DEVELOPMENT_PLAN) | Sonuç |
|---|---|
| Davet koduyla ekip kuruluyor; üçüncü hesap katılamıyor | ✅ |
| A karar verince sıra B'ye geçiyor | ✅ |
| Sırası olmayan oyuncu karar gönderemiyor (sunucu reddediyor) | ✅ |
| Aynı karar iki kez gönderilince tek kayıt | ✅ |
| B, A'nın seçmediği seçenekleri hiçbir yoldan göremiyor | ✅ |
| Oyuncu vaka gerçeğini okuyamıyor, tablolara doğrudan yazamıyor | ✅ |
| Önceki karar sonraki seçenekleri etkiliyor | ✅ |
| Delilin gizli anlamı oyuncuya gitmiyor | ✅ |

## Arayüz kontrolü
- TypeScript tür denetimi ve üretim derlemesi hatasız.
- Giriş, Karargâh ve Karar ekranları 390 px telefon genişliğinde, sahte sunucu verisiyle görüntülendi.

## Henüz doğrulanamayanlar (senin denemende)
- Gerçek Supabase projesinde kurulum (SQL'in Supabase SQL Editor'de çalışması).
- E-posta onayı ve şifre sıfırlama e-postalarının gelmesi (Gmail SMTP).
- İki ayrı cihaz arasında anlık güncelleme.
- Sayfayı yenileyince / çıkıp girince durumun korunması.

## Bilinen sınırlar
- Teori aşaması yok: vaka bitince "teori aşaması yakında" yazar (AŞAMA 2–3).
- Telefona push bildirimi yok (AŞAMA 6).
- Uygulama henüz internette değil; aynı Wi-Fi'den telefonla denenebilir (AŞAMA 2'de Cloudflare Pages).

## Ücretsiz plan kullanımı
Veritabanı boyutu: birkaç yüz KB (sınır 500 MB). Yayın: henüz yok.

## Senin yapman gerekenler
`KURULUM.md` → Adım 1–7. Sonra bana: (1) `npm run test:db` sonucu, (2) iki pencerede deneme oyununun tamamlanıp tamamlanmadığı, (3) şifre sıfırlama e-postasının gelip gelmediği.

---

## Ek: Davet koduyla giriş (1 Aralık 2026)

**Yapılanlar:** İkinci oyuncu e-posta/şifre olmadan, yalnızca davet koduyla girer. Giriş ekranına "Davet kodum var" kutusu eklendi. Cihaz değişirse baba Ayarlar'dan yeniden bağlanma kodu üretir. Yeni veritabanı dosyası: `supabase/migrations/20261201000001_davet_koduyla_giris.sql`.

**Otomatik testler: 43/43 geçti** (14 yeni):

| Ölçüt | Sonuç |
|---|---|
| Giriş yapmamış kullanıcı yalnızca kodun geçerli olup olmadığını öğrenebiliyor, ekip bilgisi göremiyor | ✅ |
| E-postasız hesap ekip kuramıyor, davet koduyla katılabiliyor ve oynayabiliyor | ✅ |
| Yeniden bağlanma kodunu yalnızca e-postalı üye, yalnızca e-postasız ortak için üretebiliyor | ✅ |
| Yeni cihazda karakter, sıra, seçenekler ve geçmiş geri geliyor; eski cihaz erişimi kapanıyor | ✅ |
| Yeniden bağlanma kodu tek kullanımlık | ✅ |

**Arayüz:** Tür denetimi ve derleme hatasız; giriş ekranı 390 px genişlikte kontrol edildi.

**Senin yapman gereken:** Supabase'de ikinci SQL dosyasını çalıştırmak ve "Allow anonymous sign-ins" ayarını açmak (KURULUM.md, Adım 4 ve 6e).

---

## Ek: Uzmanlık ve ekipman motoru (4 Aralık 2026)

**Yapılanlar:** Uzman seçeneği, kişisel ekipmanla gizli katman inceleme, hikâyeyle açılan dolambaçlı yol, uzmanlık kilidi; Küçük yazı boyutu.
Vaka doğrulayıcı artık her yolu beş uzmanlığın her biri için ayrı ayrı dener ve her gizli katman için dolambaçlı yol arar.
Deneme vakasına bir analiz seçeneği ve iki gözlem katmanı eklendi.

**Otomatik testler: 61/61 geçti** (18 yeni): uzman seçeneğini yalnızca o uzman görür · ekipman doğru katmanı bulur, başka
ekipman bulamaz · ortak sonucu görür, yabancı göremez · aynı inceleme tekrarlanamaz · hak sınırı · bulunmamış delil incelenemez ·
hikâye yolu katmanı açar · tabloya doğrudan yazılamaz · açık vakada uzmanlık değişmez.

**Senin yapman gereken:** Supabase SQL Editor'de `20261204000001_uzmanlik_ve_ekipman.sql`, ardından `supabase/seed/deneme-01.sql` çalıştırılacak.

---

## Ek: Paket A ve "Gece Pusulası" (3 Aralık 2026)

**Yapılanlar:** Çağrı sistemi (7 tür; iki dedektif de "Davayı alıyoruz" deyince vaka başlar) · dosyada Şüpheliler, Mekânlar,
Zaman çizelgesi bölümleri · Teori (Kim? Nasıl? Neden? + en çok 3 delil; biri önerir, ortağı onaylar) · 100 puanlık puanlama,
derece ve üç farklı final sahnesi · Nuri Usta ipuçları (puandan düşer) · deneyim puanı ve seviye · ilk tam vaka **Gece Pusulası**
(Paris, 12 tur, 4 şüpheli, 13 delil, beş uzmanlığın her birine gizli katman ve uzman seçeneği, Pusula parçası 1).

Arayüz, veritabanı güncellenene kadar eski akışla çalışmaya devam eder (çağrı yerine "Göreve hazırız" düğmesi).

**Otomatik testler: 96/96 geçti.** Gece Pusulası bir ekip tarafından 12 tur baştan sona oynanıyor: her turda 3 seçenek,
uzman seçeneği yalnızca uzmana, hikâyeyle açılan katman, kusursuz teoriye 100 puan ve tam final.

**Senin yapman gereken (bir kez, bilgisayarda):** Supabase SQL Editor'de sırayla
`20261204000001_uzmanlik_ve_ekipman.sql`, `20261205000001_paket_a.sql`, `seed/deneme-01.sql`, `seed/gece-pusulasi.sql`.
