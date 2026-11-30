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
