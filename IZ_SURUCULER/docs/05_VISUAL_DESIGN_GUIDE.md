# 05 – Görsel Tasarım Rehberi

## 1. Görsel kimlik

**Anahtar kelimeler:** keşif, gece şehirleri, araştırma panosu, sıcak lamba ışığı, modern ekipman.
**Kaçınılacaklar:** kan, karanlık korku estetiği, aşırı çocuksu "şeker" renkler, mevcut oyunların karakterleri ve logoları.

Ton: "Gece yarısı bir müzede fener ışığıyla iz sürmek" – gizemli ama güvenli.

## 2. Renk paleti

| Rol | Renk | Kullanım |
|---|---|---|
| Gece Laciverti | `#14213D` | Ana arka plan |
| Mürekkep | `#0B1426` | Kartların gölgesi, koyu yüzeyler |
| Fener Sarısı | `#FCA311` | Ana düğme, "Sıra sende", vurgular |
| Kâğıt | `#F4EDE1` | Delil kartları, metin kutuları |
| Kırmızı İp | `#D64545` | Araştırma panosundaki bağlantı çizgileri (şiddet çağrışımı yok, pano ipi) |
| Doğrulandı Yeşili | `#3BB273` | Doğru bağlantı, başarı |
| Sis Grisi | `#8D99AE` | İkincil metin, pasif öğe |
| Oyuncu A rengi | `#4CC9F0` (camgöbeği) | Oyuncu A'nın kararları, notları |
| Oyuncu B rengi | `#F28482` (mercan) | Oyuncu B'nin kararları, notları |

- Metin/arka plan kontrastı en az WCAG AA (4.5:1).
- Renk tek başına anlam taşımaz: oyuncu renkleri her zaman avatar veya isimle birlikte kullanılır.

## 3. Yazı tipleri

- **Başlıklar:** "Bitter" veya "Zilla Slab" (dosya/daktilo hissi, Türkçe karakter desteği var, ücretsiz Google Fonts).
- **Metin:** "Inter" veya "Nunito Sans" (okunaklı, Türkçe tam destek).
- Mobilde gövde metni en az 17 px, satır aralığı 1.5. Hikâye paragrafları en çok 3–4 satır.

## 4. Arayüz bileşenleri

| Bileşen | Görünüm |
|---|---|
| **Sıra rozeti** | Ekranın üstünde, oyuncu renginde büyük hap: "SIRA SENDE" (fener sarısı, hafif nabız animasyonu) / "Sıra Deniz'de · 3 saat önce" (gri) |
| **Hikâye kartı** | Kâğıt renginde, kenarları hafif yıpranmış dosya sayfası |
| **Seçenek kartları** | 3 dikey kart; her birinde eylem türü simgesi (büyüteç, konuşma balonu, ayak izi, arşiv kutusu, göz) + kısa etiket. Seçince onay ister: "Bu kararı verdiğinde sıra ortağına geçecek." |
| **Delil kartı** | Polaroid benzeri fotoğraf + etiket + tür rozeti (fiziksel/dijital/ifade) |
| **Araştırma panosu** | Mantar pano dokusu; kartlar sürüklenebilir; iki kart arasına ip çekilir |
| **Ekipman** | Yuvarlak, hafif parlayan simgeler; kalan kullanım sayısı küçük noktalarla |

Dokunma alanları en az 44×44 px. Tüm temel işlemler tek elle (alt yarıdan) yapılabilmeli.

## 5. Ekranlar (15)

| # | Ekran | Ana öğeler | İlk sürüm |
|---|---|---|---|
| 1 | Giriş / Hesap | Logo, e-posta, şifre/bağlantı | ✅ |
| 2 | Davet ve eşleşme | Davet kodu oluştur / gir, paylaş düğmesi | ✅ |
| 3 | Karakter oluşturma | Katmanlı avatar, uzmanlık kartları | ✅ (basit) |
| 4 | Karargâh (ana ekran) | Sıra rozeti, aktif vaka, son gelişme, tek eylem düğmesi | ✅ |
| 5 | Dünya haritası | Stilize harita, şehir iğneleri | ⏸ (ilk sürümde tek şehir kartı) |
| 6 | Aktif vaka | Vaka başlığı, perde, ilerleme çizgisi | ✅ |
| 7 | Hikâye ve karar | Hikâye kartı + 3 seçenek | ✅ |
| 8 | Soruşturma dosyası | Sekmeler: Deliller, Kişiler, Yerler, Zaman, Notlar | ✅ |
| 9 | Delil inceleme | Büyük görsel, yakınlaştırma, ekipman kullan | ✅ |
| 10 | Şüpheli profilleri | Portre, rol, ifade, tutum göstergesi | ✅ |
| 11 | Ekipmanlar | Ekipman listesi, kullanım hakkı | ✅ (3 ekipman) |
| 12 | Karakter profili | Avatar, seviye, DP çubuğu | ✅ (basit) |
| 13 | Başarılar ve ilerleme | Rozet ızgarası | ⏸ |
| 14 | Bölüm geçmişi | Zaman akışı; her turda kim, ne seçti, ne oldu | ✅ |
| 15 | Ayarlar | Yazı boyutu, ses, çıkış, hesabı sil | ✅ (basit) |
| + | Teori panosu | Kim/Nasıl/Neden/Deliller + onay durumu | ✅ |
| + | Sonuç ekranı | Puan, gerçek çözüm anlatımı, ödüller | ✅ |

### Karargâh (ana ekran) mobil taslağı
```
┌─────────────────────────┐
│  İZ SÜRÜCÜLER     ⚙     │
│ ┌─────────────────────┐ │
│ │   ● SIRA SENDE      │ │  ← fener sarısı
│ └─────────────────────┘ │
│ Aktif vaka              │
│ GECE PUSULASI · Paris   │
│ Perde II · Tur 5/12     │
│ ━━━━━━━━░░░░░░░         │
│                         │
│ Son gelişme             │
│ "Deniz bekçiyi sorguladı│
│  ve 20 dakikalık bir    │
│  boşluk ortaya çıktı."  │
│  · 3 saat önce          │
│                         │
│ ┌─────────────────────┐ │
│ │     KARAR VER  →    │ │
│ └─────────────────────┘ │
│ [Dosya] [Pano] [Geçmiş] │
└─────────────────────────┘
```

## 6. Karakterler

- **Oyuncu dedektifleri:** katmanlı, düz renkli (flat) çizim; yarı gerçekçi oranlar (çok büyük kafa yok); belirgin siluet ve bir imza aksesuarı.
- **Vaka karakterleri:** her şüphelinin tek bir tanıtıcı özelliği (Hélène: kollarına sıvanmış iş önlüğü ve büyüteç gözlüğü; Bruno: büyük fener; Theo: kocaman sırt çantası).
- Yüz ifadeleri: nötr, düşünceli, şaşkın, gergin. Öfke abartılmaz.

## 7. Görsel üretim stratejisi (ücretsiz)

| Varlık | İlk sürüm yöntemi |
|---|---|
| Simgeler | Ücretsiz açık lisanslı simge seti (ör. Lucide) |
| Avatarlar | Elle çizilmiş basit SVG parçaları (Claude Code ile üretilebilir) |
| Şüpheli portreleri | Stilize SVG siluet + renk + aksesuar |
| Delil görselleri | Basit SVG/illüstrasyon; gerektiğinde ücretsiz lisanslı fotoğraf |
| Mekân arka planları | Degrade + siluet (Paris çatıları, müze salonu) |

Yapay zekâ ile görsel üretimi ilk sürümde zorunlu değil. Kullanılırsa lisans koşulları PROJECT_DECISIONS.md'ye yazılır.

## 8. Hareket ve ses

- Animasyonlar kısa (150–300 ms): kart çevirme, ip çekme, delil "dosyaya düşme".
- "Hareketi azalt" sistem ayarına uyulur.
- Ses ilk sürümde yok; sonra hafif kâğıt hışırtısı, daktilo tıkırtısı.

## 9. Erişilebilirlik

- Yazı boyutu ayarı (Normal / Büyük / Çok büyük).
- Tüm görsel delillerin metin açıklaması (gözlem katmanını bozmadan: "Fotoğrafta vitrin, kilit ve camdaki yansıma görünüyor").
- Ekran okuyucu etiketleri, klavye ile kullanım (bilgisayar).
