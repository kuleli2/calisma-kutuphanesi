# Yuvarlak Masa Şövalyeleri – Proje planı (özet)

Kaynak: claude.ai'de hazırlanan "YZA Çalışma Kitapçığı" (proje sonradan "Yuvarlak Masa Şövalyeleri" adını aldı) ve "Planlama ve Teknik Tasarım Raporu". Bu dosya onların Claude Code için sıkıştırılmış hâlidir.

## 1. Ne?

Kitap, müzik, araştırma ve yazılım işlerini tek çatı altında yöneten kişisel AI ajansı. Döngü:
Araştır → Anla → Değerlendir → Öner → Onay al → Üret → Kontrol et → Arşivle.

## 2. Altı modül

| #   | Modül                      | İçerik                                                                                          |
| --- | -------------------------- | ----------------------------------------------------------------------------------------------- |
| 1   | Ana Merkez ve Onaylar      | Yuvarlak Masa, onay bekleyenler, bildirimler, AI harcaması, hızlı not                           |
| 2   | Projeler ve Arşiv          | Proje (kitap/albüm/yazılım/kanal/fikir), görev, not, karar; sürümlü dosyalar, çöp kutusu, yedek |
| 3   | Kitap Stüdyosu             | Bölüm/sahne editörü (Tiptap), Story Bible, tutarlılık kontrolü                                  |
| 4   | Müzik Stüdyosu             | Söz sürümleri, Suno arşivi (elle kayıt — resmi API yok), albüm, ISRC/metadata, yayın listesi    |
| 5   | Değerlendirme Kurulu       | Kitap ve şarkı için ortak: şövalyeler değerlendirir, masada tartışır, kullanıcı karar verir     |
| 6   | Araştırma ve Fırsat Radarı | Araştır → puanla (A/B/C) → arşivle → raporla; konu ayarlı; tekrar öneri yok                     |

Departmanlar: Y (3, 4), Z ve A (6, farklı konu ayarları). 1, 2, 5 ortak.

## 3. Beyin

- **Kurallar (kod):** zamanlama, kim masaya oturur, onay, bütçe. Worker'da çalışır.
- **Düşünen kısım:** Anthropic API. "Güçlü" = Claude Sonnet 5.5, "ekonomik" = Claude Haiku 5.5. Acil olmayan toplu iş Batch API (%50 indirim).
- **Hafıza:** PostgreSQL. Modele yalnızca gereken parça gider.
- Claude Code aboneliği uygulamanın API kullanımını karşılamaz.

## 4. Yuvarlak Masa – şövalyeler

| Şövalye              | Simge     | Görev            | Bakış / soru                                                                                                           | Model                |
| -------------------- | --------- | ---------------- | ---------------------------------------------------------------------------------------------------------------------- | -------------------- |
| Sen (Arthur'un yeri) | —         | Masanın başı     | Son söz                                                                                                                | —                    |
| Merlin               | yıldız    | Ajans yöneticisi | "Neden şimdi?" Tartışmayı yönetir, özetler                                                                             | Güçlü                |
| Kay                  | anahtar   | İş koordinatörü  | "Vaktimiz var mı?" Huysuz, şüpheci                                                                                     | Ekonomik             |
| Percival             | kâse      | Araştırmacı      | "Kim daha önce denedi?" Kaynak getirir                                                                                 | Ekonomik + web arama |
| Galahad              | kalkan    | Kalite bekçisi   | "Gerçekten değerli mi?" Zayıfı eler, tutarlılık                                                                        | Güçlü                |
| Gawain               | güneş     | Yayın yönetmeni  | "Kim okur, kim alır?"                                                                                                  | Güçlü                |
| Lancelot             | kılıç     | Editör           | "Daha iyi yazılabilir."                                                                                                | Güçlü                |
| Tristan              | arp       | Müzik prodüktörü | "Kulağa nasıl geliyor?"                                                                                                | Güçlü                |
| Bedivere             | kule      | Teknoloji mimarı | "Nasıl, kaça inşa ederiz?"                                                                                             | Güçlü                |
| Mordred              | kırık taç | Şeytanın avukatı | Her önergeye itiraz eder, bir kez söz kapar. Oy veremez, işlem yapamaz; somut olmak zorunda. "Mordred, otur" ile susar | Ekonomik             |

Yetki: şövalyeler okur/yazar/önerir; metin değiştiremez, dışarı gönderemez, para harcayamaz. Her biri yalnızca görevi için gereken veriye erişir.

## 5. Tartışma akışı

1. Önerge (kullanıcı ya da şövalye açar; "bekleyen önerge" olarak durur, tartışmayı kullanıcı başlatır, maliyet önceden gösterilir)
2. Bağımsız görüşler: 3–5 ilgili şövalye, birbirini görmeden; her biri destek / şartlı / itiraz + pasaj + gerekçe + güven
3. Mordred araya girer (bir kez, oy yok)
4. Karşılıklı tur
5. Merlin'in özeti: uzlaşı, açık nokta, kim ne dedi, güven; sahte uzlaşı yok
6. Kullanıcı: kabul / değiştirerek kabul / reddet / bir tur daha (en fazla 2 tur). Kabul = yeni sürüm. Karar, şövalyenin isabet geçmişine yazılır.

## 6. Masanın kişiliği

- Gerilimler: Lancelot–Galahad, Gawain–Tristan, Kay–Bedivere, Mordred–herkes.
- Güvene göre oturma düzeni: isabeti yüksek şövalye Arthur'a yaklaşır (yeterli geçmiş birikince).
- Ritüeller: Cuma Meclisi (haftalık rapor, her şövalye tek cümle + Merlin önerisi), Kâse arayışı (uzun vadeli hedef, adımlar), Masanın yemini (onay kuralları).
- Sade mod: karakterler kapalı, düz rapor. Ses: ileride.

## 7. Maliyet (tahmini)

- Kısa replik (Haiku) ~0,001 USD · ciddi görüş (Sonnet) ~0,02 USD · tam tartışma ~0,10–0,25 USD.
- Aylık: barındırma ~5–15 USD (Railway önerisi) + masa ~5–10 USD. Önerilen AI tavanı: 20 USD/ay (%80 uyarı, %100'de yalnızca kullanıcının başlattığı işler).
- "Sıfır bütçe" modu: yerel model; bilgisayar açıkken çalışır, kalite düşer.

## 8. Yol haritası (önce dış çerçeve)

1. **Teknik temel** — `docs/SPRINT-1.md` (yerel, ücretsiz)
2. **Dış çerçeve** — giriş + 2FA, Yuvarlak Masa ana ekranı (masaüstü + telefon, DEMO veriyle), Y/Z/A "yakında" sayfaları, Projeler ve Arşiv iskeleti, onay sistemi, PWA, bulut dağıtımı. Sonunda telefondan açılır.
3. **Masa canlanır** — Merlin, Lancelot, Galahad, Mordred; tartışma akışı; model yöneticisi; bütçe tavanı; sade mod
4. **Kitap Stüdyosu**
5. **Müzik Stüdyosu** (Tristan)
6. **Araştırma ve Fırsat Radarı** (Percival, Gawain), Cuma Meclisi, Kâse arayışı
7. İleride: güvene göre oturma, ses, Claude uygulaması bağlantısı

## 9. Açık kararlar

- ~~Barındırma~~ **Karar (2026-11-30): ücretsiz başlangıç.** Vercel (Hobby, ücretsiz) + Neon PostgreSQL (ücretsiz). Arka plan işleri günlük Vercel Cron ile; sürekli çalışan işçi yalnızca yerelde. Yetmezse Railway'e (~5 USD/ay) geçilir. Kurulum: `docs/YAYIN.md`.
- ~~Model~~ **Karar (2026-11-30): sıfır bütçe.** Google Gemini API ücretsiz katmanı ile başlanır (kullanıcının Gemini aboneliği API'yi kapsamaz). Ücretsiz katmanda Google verileri model geliştirmek için kullanabilir: şövalyelere gizli bilgi verilmez. Model yöneticisi sağlayıcıdan bağımsız kurulur; ileride Claude ya da yerel modele tek ayarla geçilir.
- Aylık AI tavanı: ücretsiz katmanda 0 USD (sağlayıcının günlük sınırı geçerli); ücretli modele geçerken yeniden karar verilir.

## 10. Veri modeli (ilk taslak, modül modül eklenir)

Sistem: users, user_settings, sessions, two_factor, departments · Yönetim: approvals, audit_logs, notifications, budgets, reports · Projeler: projects, project_tasks, project_notes, project_links · Dosya: assets, asset_versions, backups · Kitap: books, chapters, chapter_versions, scenes, scene_versions, characters, character_relations, locations, story_facts, timelines, story_rules · Kurul/Masa: agents (şövalyeler), motions (önergeler), agent_opinions, debate_rounds, decisions, agent_track_record · Müzik: songs, lyrics_versions, music_generations, albums, album_tracks, contributors, rights_records, release_checklists · Araştırma: research_runs, research_items, opportunities, opportunity_scores, opportunity_history, youtube_videos · AI: agent_runs, model_configs, token_usage.
Ortak: UUID, created_at/updated_at, deleted_at (yumuşak silme), bilgi kayıtlarında `data_class`, AI kayıtlarında agent_run_id + confidence.
