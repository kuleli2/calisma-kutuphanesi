# 06 – Yapay Zekâ Anlatı Mimarisi

## 1. Temel ayrım

- **Claude Code** = geliştirme aracı. Kodu ve vaka içeriğini **birlikte yazdığımız** araç. Oyun çalışırken devrede değildir.
- **Oyun içi anlatıcı** = oyun çalışırken metni süsleyen/uyarlayan servis. İlk sürümde **gerekli değildir**.

## 2. Neden ilk sürüm yapay zekâsız çalışacak?

1. Ücretsiz ve her zaman açık bir yapay zekâ sunucusu yok. Ollama yalnızca senin bilgisayarında çalışır; ortağın oynarken bilgisayarın kapalı olabilir.
2. Dedektiflik oyununda tutarlılık her şeydir. Elle yazılmış (Claude Code'la birlikte hazırladığımız) metinler hata yapmaz.
3. Yapay zekâ olmadan oyun tam oynanabilir olmalı ki yapay zekâ bozulduğunda oyun durmasın.

**Strateji:** Tüm hikâye metinleri vaka planında hazır yazılı olur. Anlatıcı adaptörü yalnızca bu metinleri **kişiselleştirir** (oyuncu adları, önceki seçime atıf, ton). Anlatıcı çalışmazsa hazır metin gösterilir.

## 3. Anlatıcı adaptörü

```ts
interface NarrativeProvider {
  id: "mock" | "ollama" | "remote";
  narrateScene(input: SceneInput): Promise<SceneOutput>;
  narrateEvidence(input: EvidenceInput): Promise<EvidenceOutput>;
  commentTheory(input: TheoryInput): Promise<TheoryComment>; // puanı ETKİLEMEZ
}
```

| Sağlayıcı | Ne zaman | Açıklama |
|---|---|---|
| `MockProvider` | Varsayılan, testler | Hazır metni şablonla doldurur ("{oyuncu} kapıyı araladı…"). Her zaman çalışır. |
| `OllamaProvider` | Geliştirme ve isteğe bağlı "anlatıcı bilgisayarı" modu | Yerel modelle metni yeniden anlatır. |
| `RemoteProvider` | Gelecek, isteğe bağlı, ücretli olabilir | Ücretli API'ler (Claude API vb.). **Şimdilik yalnızca belgelenir, kurulmaz.** |

### "Anlatıcı bilgisayarı" modu (AŞAMA 6, isteğe bağlı)
Senin bilgisayarında Ollama açıkken, bilgisayarın bir sonraki bölümün metnini **önceden** zenginleştirip veritabanına yazar. Ortağın oynarken bu hazır zengin metni görür. Bilgisayarın kapalıysa hazır temel metin görünür. Oyun hiçbir zaman beklemez.

## 4. Anlatıcıya ne gönderilir? (bağlam kuralları)

Bütün geçmiş **gönderilmez**. Her istekte:

| Gönderilir | Gönderilmez |
|---|---|
| Şu anki düğümün temel metni | Vakanın gerçek çözümü |
| Seçilen seçenek ve etkileri | Failin kim olduğu |
| Bu sahnede **görünebilir** delil açıklamaları | Delillerin gerçek anlamı |
| Kısa vaka özeti (oyuncunun bildiği kadar, 5–8 cümle) | Seçilmemiş seçenekler |
| Son 2 turun özeti | Diğer oyuncunun gizli bilgileri |
| Ton ve güvenlik kuralları | Kişisel veriler (e-posta vb.) |

Anlatıcı gerçeği **bilmediği** için gerçeği bozamaz ve ağzından kaçıramaz. Bu, "lütfen çözümü söyleme" demekten çok daha güvenlidir.

## 5. Çıktı biçimi (JSON) ve doğrulama

```json
{
  "sahne_metni": "string, 300–900 karakter",
  "kullanilan_delil_idleri": ["ev_uv_iz"],
  "kullanilan_kisi_idleri": ["suspect_restorator"],
  "ton": "gerilimli | merakli | sakin"
}
```

Doğrulama (zod şeması + kurallar):
1. JSON geçerli mi, alanlar tam mı?
2. `kullanilan_delil_idleri` → yalnızca girdide verilen delillerden mi?
3. Metinde, girdide olmayan bir **özel isim** var mı? (izin verilen isim listesiyle karşılaştırma)
4. Uzunluk sınırları.
5. Uygunsuz kelime listesi (şiddet, korku, argo).
6. Seçenek metinleri anlatıcıdan **gelmez**; seçenekler her zaman vaka planından gelir.

Herhangi biri başarısızsa → 1 kez yeniden dene → yine başarısızsa hazır temel metin.

## 6. Yapay zekâ ne yapabilir, ne yapamaz

| Yapabilir | Yapamaz |
|---|---|
| Sahneyi yeniden anlatmak, atmosfer eklemek | Yeni delil, yeni kişi, yeni yer uydurmak |
| Oyuncu adlarını ve önceki kararlarını anmak | Vakanın gerçeğini değiştirmek |
| Şüpheli diyaloğunu, plandaki ifadeye sadık kalarak canlandırmak | Plandaki ifadeyle çelişen bilgi vermek |
| Teoriye "dedektif şefi" yorumu yazmak (puandan sonra, gerçek çözüm bilgisiyle) | Puanı değiştirmek |
| — | Seçenek üretmek veya oyuncu kararını yok saymak |

**İstisna:** Teori yorumu, vaka **bittikten sonra** yazıldığı için gerçek çözümü görebilir; artık gizlenecek bir şey kalmamıştır.

## 7. Model önerisi (Ollama, Türkçe)

- Türkçe kalitesi modelden modele çok değişir. AŞAMA 6'da 2–3 güncel açık modeli (7–9 milyar parametre aralığı) aynı 10 test sahnesiyle karşılaştıracağız: Türkçe dilbilgisi, JSON'a uyum, uydurma oranı, hız.
- Hangi modelin güncel olarak en iyi olduğu o tarihte araştırılacak; şimdiden model adı sabitlemiyoruz.
- Donanım: 8 GB RAM'de küçük modeller yavaş ama çalışır; 16 GB önerilir.

## 8. Test

- **Altın sahne seti:** 10 sahne + beklenen kısıtlar. Her sağlayıcı değişikliğinde otomatik çalışır.
- **Uydurma testi:** Anlatıcıya bilerek eksik bağlam ver; yeni isim/delil uydurursa test kırmızı.
- **Kesinti testi:** Sağlayıcı kapalıyken oyun hazır metinle devam ediyor mu?
