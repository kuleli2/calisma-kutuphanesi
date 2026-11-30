# 04 – Teknik Mimari

Bu belge teknik terimleri mümkün olduğunca sade anlatır. Parantez içindeki İngilizce terimler, internette arama yaparken işine yarasın diye var.

## 1. Çözmemiz gereken asıl problem

İki oyuncu **farklı evlerde, farklı cihazlarda** aynı oyunu görmeli. Bu yüzden oyun durumu internette, ikisinin de erişebildiği **tek bir yerde** durmalı. Bilgisayarındaki yerel bir dosya (ör. SQLite) bunu tek başına çözmez: senin bilgisayarın kapalıyken ortağın oynayamaz.

Ayrıca:
- Vakanın gerçek çözümü oyuncuların tarayıcısına gitmemeli (yoksa meraklı biri kaynak koddan çözümü okuyabilir).
- Sırası olmayan oyuncu karar gönderememeli; bu kontrol **sunucuda** yapılmalı, sadece ekranda düğmeyi gizlemek yetmez.
- Aynı karar iki kez gönderilirse (internet koptu, düğmeye iki kez basıldı) çift kayıt oluşmamalı.

## 2. Seçeneklerin karşılaştırması

| Seçenek | Maliyet | Kurulum | İki oyuncu senkronu | Mobil | Uzun vade | Karar |
|---|---|---|---|---|---|---|
| **React + TS + Vite PWA** | 0 | Kolay | — (arayüz) | Telefona "uygulama gibi" kurulur | Çok iyi | ✅ Arayüz |
| Expo / React Native | 0 (mağaza yayını ücretli) | Orta | — | Gerçek mobil uygulama | İyi | ⏸ Sonra (isteğe bağlı) |
| SQLite (yerel) | 0 | Kolay | ❌ Tek cihaz | — | Testte kullanışlı | ❌ Ana veritabanı olarak değil |
| PostgreSQL (kendi sunucumuz) | Sunucu gerekir | Zor | ✅ | — | İyi | ❌ İlk sürüm için fazla |
| **Supabase (barındırılan PostgreSQL + hesaplar)** | 0 (ücretsiz plan) | Kolay–Orta | ✅ | — | İyi, gerekirse kendi sunucuna taşınabilir | ✅ Sunucu |
| Kendi bilgisayarında backend (Node + ngrok vb.) | 0 | Zor | ⚠ Bilgisayar açık olmalı | — | Zayıf | ❌ |
| Ollama (yerel yapay zekâ) | 0 | Orta | ⚠ Yalnızca senin bilgisayarında çalışır | — | İyi (geliştirme için) | ⏸ İsteğe bağlı, bkz. 06 |

**Neden Expo değil?** Mağazaya yayın (Apple yıllık ücretli), iki ayrı derleme, daha fazla karmaşıklık. PWA ile aynı kod hem bilgisayarda hem telefonda çalışır. İleride gerekirse aynı mantık Expo'ya taşınabilir.

## 3. Önerilen mimari

```
 ┌──────────────┐      ┌──────────────┐
 │ Oyuncu A     │      │ Oyuncu B     │
 │ (telefon/PC) │      │ (telefon/PC) │
 └──────┬───────┘      └──────┬───────┘
        │   HTTPS              │
        ▼                      ▼
 ┌─────────────────────────────────────┐
 │ Cloudflare Pages (ücretsiz)         │  → Oyunun arayüz dosyaları (PWA)
 └─────────────────────────────────────┘
        │
        ▼
 ┌─────────────────────────────────────┐
 │ Supabase (ücretsiz plan)            │
 │  • Auth: hesaplar, giriş            │
 │  • PostgreSQL: oyun verisi          │
 │  • RLS: kim neyi görebilir          │
 │  • RPC fonksiyonları: oyun kuralları│
 │    (karar ver, teori gönder, ipucu) │
 │  • Realtime: "sıra sende" anında    │
 └─────────────────────────────────────┘
        ▲
        │ (isteğe bağlı, AŞAMA 6)
 ┌─────────────────────────────────────┐
 │ Anlatıcı adaptörü: Mock / Ollama    │
 └─────────────────────────────────────┘
```

### Neden oyun kuralları veritabanı fonksiyonlarında?
Supabase'de "RPC fonksiyonu" denen, veritabanının içinde çalışan küçük programlar yazabiliriz. Kararı kaydetme, sırayı değiştirme, delil ekleme **tek bir işlemde** ve **sunucuda** olur. Ayrı bir sunucu kiralamaya gerek kalmaz. Gerçek çözüm tabloları oyunculara kapalıdır; yalnızca bu fonksiyonlar okuyabilir.

## 4. Veritabanı taslağı

| Tablo | İçerik | Oyuncu erişimi |
|---|---|---|
| `profiles` | Hesap ↔ dedektif adı, görünüm, uzmanlık, DP, seviye | Kendi satırını yazar; ekip ortağınınkini okur |
| `teams` | Ekip, davet kodu, ortak ilerleme | Üyeler okur |
| `team_members` | Ekip ↔ oyuncu (en çok 2) | Üyeler okur |
| `cases_public` | Vaka başlığı, şehir, brifing | Herkes okur |
| `case_secrets` | Vaka planının tamamı (gerçek, düğümler, çözüm) | **Kimse** (yalnızca fonksiyonlar) |
| `games` | Ekip + vaka, aktif oyuncu, tur no, durum, bayraklar, saat, `version` | Üyeler okur, **yazamaz** |
| `turns` | Tur no, kim, seçilen seçenek, sonuç metni, zaman | Üyeler okur, yazamaz |
| `pending_options` | Aktif turun 3 seçeneği | **Yalnızca aktif oyuncu** okur |
| `found_evidence` | Bulunan delillerin görünen hâli | Üyeler okur |
| `player_links` | Oyuncu bağlantıları (+ sistem doğrulaması) | Üyeler okur/yazar |
| `hypotheses`, `notes` | Hipotez, ortak notlar | Üyeler okur/yazar |
| `theories` | Teori taslağı, onaylar, puan | Üyeler okur; gönderim fonksiyonla |
| `hint_log` | Kullanılan ipuçları | Üyeler okur |
| `equipment_state` | Kullanım hakları | Sahibi okur |

### Ana fonksiyon: `submit_decision`
```
girdi: game_id, beklenen_tur_no, secenek_id, istek_anahtari (benzersiz)
1. Oyunu kilitle (aynı anda iki istek gelirse sıraya girsin).
2. Bu istek anahtarı daha önce işlendiyse → önceki sonucu döndür (çift kayıt yok).
3. Çağıran kişi aktif oyuncu mu? Değilse → reddet.
4. beklenen_tur_no == oyunun tur no'su mu? Değilse → "Bu tur zaten oynandı".
5. Seçenek, pending_options içinde mi? Değilse → reddet.
6. Etkileri uygula (delil ekle, bayrak, saat, tutum).
7. Tur kaydını yaz, tur no'yu artır, aktif oyuncuyu değiştir.
8. Sonraki düğümün 3 seçeneğini hesapla, pending_options'a yaz (yeni aktif oyuncu için).
9. Hepsi tek işlemde (transaction): biri hata verirse hiçbiri olmaz.
```

Diğer fonksiyonlar: `create_team`, `join_team(davet_kodu)`, `start_case`, `use_equipment`, `request_hint`, `propose_link`, `save_theory_draft`, `approve_theory`, `submit_theory` (puanlama burada).

## 5. Güvenlik kontrol listesi

- [x] Tüm tablolarda RLS açık; varsayılan "kimse göremez", sonra izin eklenir.
- [x] `case_secrets` için hiçbir okuma izni yok.
- [x] Oyuncu yazma işlemleri yalnızca fonksiyonlar üzerinden; fonksiyonlar `auth.uid()` ile kimliği doğrular.
- [x] Seçilmeyen seçenekler, tur bitince `pending_options`'tan silinir; geçmişe yalnızca seçilen yazılır.
- [x] İstek anahtarı (idempotency key) ile çift gönderim engellenir.
- [x] Davet kodu tek kullanımlık, 7 gün geçerli, tahmin edilemez (8+ karakter).
- [x] Kişisel veri olarak yalnızca e-posta tutulur.
- [x] Anahtarlar: Supabase'in **anon (herkese açık)** anahtarı arayüzde olabilir; **service_role** anahtarı asla arayüze ve GitHub'a konmaz.
- [x] Otomatik testler: "Sırası olmayan oyuncu karar veremez", "Oyuncu case_secrets okuyamaz", "Aynı istek iki kez → tek kayıt".

> Not: Supabase, 30 Mayıs 2026'dan sonra açılan yeni projelerde tabloların veri arayüzüne (Data API) açılmasıyla ilgili bir değişiklik duyurdu. AŞAMA 1'de güncel belgeye bakıp tabloları buna göre açıkça tanımlayacağız.

## 6. Bağlantı kopması ve çevrimdışı durum

- Arayüz her açılışta oyun durumunu sunucudan çeker; "doğru" olan hep sunucudur.
- Karar gönderilirken internet koparsa, aynı istek anahtarıyla tekrar denenir → çift kayıt olmaz.
- Telefonda okuma için son durum önbellekte tutulur (çevrimdışı okunabilir), ama karar yalnızca çevrimiçi verilir.
- Ortak çevrimdışıysa oyun "Ortağın bekleniyor" durumunda kalır. **Otomatik karar yok.**

## 7. Bildirimler

| Yöntem | Maliyet | İlk sürüm |
|---|---|---|
| Uygulama açıkken anında güncelleme (Realtime) | Ücretsiz | ✅ |
| Sekme başlığında / simgede "Sıra sende" | Ücretsiz | ✅ |
| Web push bildirimi (telefona) | Ücretsiz ama kurulumu orta; iPhone'da yalnızca ana ekrana eklenmiş PWA'da çalışır | AŞAMA 4–6 |
| E-posta bildirimi | Ücretsiz planda e-posta gönderimi sınırlı | ⏸ Sonra |

## 8. Ücretsiz planların sınırları (dürüst tablo)

Bu bilgiler Kasım 2026 itibarıyla kontrol edildi; şirketler bunları değiştirebilir.

**Supabase Free**
- 2 aktif proje; her projede 0,5 GB veritabanı, 1 GB dosya depolama, aylık 5 GB veri çıkışı, 50.000 aylık aktif kullanıcı. Bizim için fazlasıyla yeterli.
- ⚠ **En önemli sınır:** Bir hafta boyunca yeterli veritabanı etkinliği olmazsa proje **duraklatılır**. Elle, panelden yeniden başlatmak gerekir. Duraklatmadan yaklaşık bir hafta önce uyarı e-postası gelir.
  - Asenkron oyunumuz için risk: İki oyuncu bir hafta oynamazsa oyun açılmaz (veri kaybolmaz, yalnızca uyur).
  - Çözüm seçenekleri: (a) Uyarı e-postası gelince panele girmek, (b) haftada bir oynamak, (c) ileride Pro plan (aylık 25 $). Otomatik "uyandırma" betikleri Supabase'in amacına aykırı sayılabileceği için **önermiyorum**.
- ⚠ Ücretsiz planda **otomatik yedek yok**. Çözüm: AŞAMA 1'de, verileri bilgisayarına dışa aktaran basit bir yedek komutu hazırlayacağım.

**Cloudflare Pages Free**
- Sınırsız site, istek ve bant genişliği; ayda 500 yayın (build), aynı anda 1 yayın, yayın başına 20 dakika süre. Bizim için yeterli.
- Ücretsiz bir `*.pages.dev` adresi verir. Kendi alan adın (ör. izsuruculer.com) istersen yıllık ücretlidir; şart değil.

**GitHub Free:** Kodu saklamak için. Özel (private) depo ücretsiz.

**Ollama:** Ücretsiz ama yalnızca **senin bilgisayarında** çalışır; donanıma bağlıdır (en az 8 GB RAM, rahat kullanım için 16 GB). Ortağının oyunu için senin bilgisayarının açık olması gerekirdi → bu yüzden oyunun çalışması Ollama'ya bağlı olmayacak.

**Sonuç:** İlk sürüm 0 TL ile çalışır. Tek gerçek ödün: haftalık uyku kuralı ve otomatik yedeğin olmaması.

## 9. Klasör yapısı (AŞAMA 1'de kurulacak)

```
IZ_SURUCULER/
├─ docs/                    ← bu belgeler
├─ app/                     ← React arayüzü (PWA)
│  ├─ src/
│  │  ├─ screens/           ← ekranlar
│  │  ├─ components/        ← düğme, kart, delil kartı…
│  │  ├─ game/              ← arayüz tarafı oyun yardımcıları (gizli bilgi YOK)
│  │  ├─ narrative/         ← anlatıcı adaptörü (Mock, Ollama)
│  │  └─ lib/supabase.ts
│  └─ public/               ← simgeler, görseller
├─ supabase/
│  ├─ migrations/           ← tablolar, RLS, fonksiyonlar (SQL)
│  └─ tests/                ← güvenlik ve tur testleri
├─ content/
│  └─ cases/paris-01.json   ← vaka planları
├─ tools/
│  ├─ validate-case.ts      ← vaka doğrulayıcı (03, bölüm 2)
│  ├─ seed-case.ts          ← vakayı veritabanına yükler
│  └─ backup.ts             ← yedek alma
├─ DEVELOPMENT_PLAN.md
├─ PROJECT_DECISIONS.md
└─ README.md
```

## 10. Senin bilgisayarına gerekenler (AŞAMA 1 başında)

Hepsi ücretsiz:
1. **Node.js (LTS sürüm)** – uygulamayı bilgisayarında çalıştırmak için.
2. **Git** – kod geçmişini tutmak için.
3. **GitHub hesabı** – kodu internette saklamak ve Cloudflare'e bağlamak için.
4. **Supabase hesabı** – kredi kartı gerekmez.
5. **Cloudflare hesabı** – yayın için (AŞAMA 2 sonunda yeterli).
6. (İsteğe bağlı) **Supabase CLI** ve **Docker Desktop** – veritabanını bilgisayarında test etmek için. Docker Windows'ta biraz ağır olabilir; zorunlu değil, istersek doğrudan ücretsiz bulut projesinde de test edebiliriz.

Her kurulumu AŞAMA 1'de adım adım, ekran ekran anlatacağım.
