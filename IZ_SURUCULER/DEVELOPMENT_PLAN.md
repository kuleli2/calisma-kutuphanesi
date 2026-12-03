# Geliştirme Planı

**Kural:** Her aşama bitince test raporu hazırlanır ve proje sahibinin onayı alınmadan sonraki aşamaya geçilmez. Ücretli hiçbir hizmet onaysız açılmaz.

## Genel bakış

| Aşama | Ad | Çıktı | Tahmini oturum* |
|---|---|---|---|
| 0 | Analiz ve Tasarım | Bu belgeler | ✅ Tamamlandı |
| 1 | Temel Altyapı | Hesap, eşleşme, boş oyun, sıra değişimi | ✅ Yayında, iki cihazla denendi (3 Aralık 2026) |
| 2 | İlk Oynanabilir Vaka | Uzmanlık + ekipman motoru ✅, "Gece Pusulası" uçtan uca | 4–6 (başladı) |
| 3 | Soruşturma Sistemi | Pano, bağlantılar, ipucu, puanlama | 3–4 |
| 4 | Karakter ve Ekipmanlar | Uzmanlık etkileri, DP, ekipman, başarılar | 2–4 |
| 5 | Dünya ve Uzun Hikâye | Harita, 2. vaka, Büyük Gizem | 4–6 |
| 6 | Yapay Zekâ ve İyileştirme | Ollama, bildirim, performans, güvenlik | 3–5 |

\* "Oturum" = Claude Code ile bir çalışma seansı. Tahmindir.

---

## AŞAMA 1 – Temel Altyapı

**Yapılacaklar**
1. Senin bilgisayarına araç kurulumu (Node.js, Git) – adım adım rehberle.
2. Klasör yapısı, React + TypeScript + Vite PWA iskeleti.
3. Supabase projesi (senin hesabınla; ben komutları ve ekranları anlatırım).
4. Tablolar + RLS + ilk fonksiyonlar: `create_team`, `join_team`, `start_case`, `submit_decision` (sahte 3 turluk test vakasıyla).
5. Ekranlar: Giriş, Davet/Eşleşme, Basit karakter oluşturma, Karargâh, Basit karar ekranı.
6. Realtime ile "Sıra sende" güncellemesi.
7. Yedek alma komutu.

**Bitti sayılması için (kabul testleri)**
- [ ] İki ayrı tarayıcıda (biri gizli pencere veya telefon) iki hesap açılıyor.
- [ ] Davet koduyla ekip kuruluyor; üçüncü bir hesap katılamıyor.
- [ ] A karar veriyor → B'nin ekranında "Sıra sende" çıkıyor.
- [ ] A'nın sırası değilken karar gönderemiyor (sunucu reddediyor).
- [ ] Aynı karar iki kez gönderilince tek kayıt oluşuyor.
- [ ] B, A'nın seçmediği seçenekleri hiçbir yoldan göremiyor.
- [ ] Sayfayı yenileyince/çıkıp girince durum korunuyor.

## AŞAMA 2 – İlk Oynanabilir Vaka

1. `paris-01.json` tam vaka planı (12 tur, 4 şüpheli, ~12 delil, 2 yanıltıcı).
2. Vaka doğrulayıcı (`validate-case`): tüm yolları simüle eder.
3. Hikâye ekranı, soruşturma dosyası (okuma), delil inceleme, şüpheli profilleri, bölüm geçmişi.
4. Basit teori formu ve puanlama (bağlantı panosu olmadan).
5. MockProvider anlatıcı.
6. Cloudflare Pages'e yayın → telefondan erişim.
7. **Sen ve ortağın** gerçek bir deneme oyunu oynarsınız; geri bildirimler toplanır.

**Kabul:** İki kişi iki cihazdan vakayı baştan sona bitirip puan görüyor.

## AŞAMA 3 – Soruşturma Sistemi
Araştırma panosu, delil bağlantıları ve doğrulama, hipotezler, ortak notlar, çözülmemiş sorular, 3 aşamalı ipucu, teori onay akışı, tam puanlama, sonuç ekranı.

## AŞAMA 4 – Karakter ve Ekipmanlar
Uzmanlığa özel seçenekler, DP/seviye, 3 ekipman (UV Fener, Dijital Mercek, Şifre Çözücü), başarılar, avatar parçaları.

## AŞAMA 5 – Dünya ve Uzun Hikâye
Dünya haritası, İstanbul vakası, Büyük Gizem panosu, karargâh odaları, vaka arası hikâye hafızası, hafif dinamik zorluk.

## AŞAMA 6 – Yapay Zekâ ve İyileştirmeler
Ollama adaptörü ve model karşılaştırması, "anlatıcı bilgisayarı" modu, web push bildirimi, performans, güvenlik denetimi, iPhone/Android/Windows testleri.

---

## İlk Oynanabilir Sürüm (AŞAMA 1 + 2) kapsamı

**Var:** Hesap, davet, basit karakter, Karargâh, 12 turluk Paris vakası, 3 seçenekli sıra sistemi, delil toplama, dosya okuma, şüpheliler, bölüm geçmişi, basit teori ve puan, telefonda ve bilgisayarda çalışma.

**Yok:** Dünya haritası, ikinci vaka, pano/bağlantılar, ipuçları, ekipmanlar, DP, başarılar, yapay zekâ, push bildirimi.

## Test raporu şablonu (her aşama sonu)
```
Aşama: …   Tarih: …
Yapılanlar: …
Kabul testleri: [geçti/kaldı] listesi
Bilinen hatalar: …
Ücretsiz plan kullanımı: veritabanı boyutu, yayın sayısı
Senin yapman gerekenler: …
Onay soruları: …
```
