# Yuvarlak Masa Şövalyeleri – Kilitlenmiş tasarım

Kullanıcı bu görünümü onayladı. Değiştirmeden önce sor. Referans dosyalar `docs/tasarim/*.html` (Claude tasarım aracının formatı; `support.js` olmadan tarayıcıda tam açılmayabilir — markup ve stil değerlerini kaynak olarak kullan).

| Dosya                        | Ekran                                 |
| ---------------------------- | ------------------------------------- |
| masaustu-masa.html           | Masaüstü ana ekran: Yuvarlak Masa     |
| masaustu-tartisma.html       | Masaüstü tartışma ekranı              |
| telefon-1-masa.html          | Telefon ana ekran (yay şeklinde masa) |
| telefon-2-tartisma.html      | Telefon tartışma                      |
| telefon-3-sovalye-karti.html | Şövalye kartı (Lancelot)              |
| telefon-4-cuma-meclisi.html  | Cuma Meclisi tutanağı                 |
| telefon-5-kase-arayisi.html  | Kâse arayışı                          |

Not: referans ekranlarda üst köşede "YZA" yazıyor; uygulamada bu "Yuvarlak Masa" olacak. Y · Z · A departman kısaltmaları (Yaratım, Zekâ, Araştırma) aynen kalır.

## Renk (tek vurgu rengi)

| Ad                  | Değer                                        | Kullanım                                                                 |
| ------------------- | -------------------------------------------- | ------------------------------------------------------------------------ |
| zemin               | #111315                                      | Sayfa                                                                    |
| yüzey               | #1B2020                                      | Kart, koltuk                                                             |
| yüzey-2             | #171B1C                                      | Masanın orta diski                                                       |
| çizgi               | #2A2F2C / #23282A                            | Kenarlık, ayraç                                                          |
| metin               | #E9ECEA                                      | Ana metin                                                                |
| metin-ikincil       | #9AA19D                                      | Yardımcı metin                                                           |
| metin-3             | #B9C0BC / #C9CFCB                            | Gövde metni (koyu zeminde)                                               |
| vurgu (nane yeşili) | #8FD3B4                                      | Yalnızca: tartışmadaki şövalye, kullanıcı kararı, ana düğme, aktif sekme |
| vurgu-üstü metin    | #0E1211                                      | Yeşil düğme üzerindeki yazı                                              |
| Mordred             | #E5796B (kenar, kesik çizgi), #F0A69B (yazı) | Yalnızca Mordred                                                         |

Kural: vurgu rengi süs için kullanılmaz; "kullanıcının dikkati/kararı burada" demektir. Başka renk ekleme.

## Yazı tipleri (Google Fonts)

- Arayüz: **Space Grotesk** 400/500/600
- Başlık ve şövalye kartı adı/sözü (telefon): **Instrument Serif** (normal + italik)

## Masa (imza bileşen)

- Masaüstü: 640×640 alan; dış çember r≈230 (#23282A), orta disk r≈118 (#171B1C). 8 koltuk kartı çemberin üstünde (saat yönünde, üstten: Merlin, Kay, Percival, Lancelot, Tristan, Gawain, Galahad, Bedivere). Ortada "ARTHUR'UN YERİ · Sen" + yeşil "N karar bekliyor" düğmesi.
- Koltuk kartı: simge (18px, tek çizgi) + ad (15/600) + görev (12, ikincil) + o anki durum cümlesi (12; tartışmadaysa yeşil). Tartışmadaki koltuk: yeşil kenarlık. Diskten aktif koltuklara yeşil kesik çizgi.
- Masanın enerjisi koltuklardaki **durum cümlelerinden** gelir ("12 kaynak okudu", "boşta"). Koltukları simgeye indirgeme, süs ekleme (kalkan, ibre, derece çizgisi denendi ve reddedildi).
- Telefon: masa ekranın üstünde yarım daire (yay); koltuklar 44px yuvarlak simge; tartışmadakiler 2px yeşil halka; Mordred yayın dışında, kesik kırmızı. Altında "Masada şu an" kartı, Kâse arayışı ve Cuma Meclisi kutuları. Alt menü: Masa · Y · (+) · Z · A.

## Şövalye simgeleri (SVG path, viewBox 0 0 18 18, stroke 1.4, fill none)

- Merlin: `M9 1l2 6 6 2-6 2-2 6-2-6-6-2 6-2z`
- Kay: `circle cx=5 cy=9 r=3` + `M8 9h9M14 9v3M17 9v2`
- Percival: `M4 3h10c0 5-2 7-5 7s-5-2-5-7zM9 10v5M5 16h8`
- Galahad: `M9 1l7 3v5c0 4-3 7-7 8-4-1-7-4-7-8V4z`
- Gawain: `circle cx=9 cy=9 r=3.5` + `M9 1v2.5M9 14.5V17M1 9h2.5M14.5 9H17M3.3 3.3l1.8 1.8M12.9 12.9l1.8 1.8M3.3 14.7l1.8-1.8M12.9 5.1l1.8-1.8`
- Lancelot: `M14 2l2 2-9 9-2-2zM4 11l3 3M2 16l3-3`
- Tristan: `M3 16V3c6 1 10 5 12 13zM7 6v9M11 9v6`
- Bedivere: `M4 17V6h10v11zM4 6V2h2v2h2V2h2v2h2V2h2v4M8 17v-4h2v4`
- Mordred: `M2 14l1.5-9 4 4L9 3l1.5 6 4-4 1.5 9zM9 9l-1 3 2 2`

## Genel kurallar

- Düğmeler hap şeklinde (border-radius 99px), dokunma alanı ≥ 44px.
- Kart köşeleri 12–16px. Gölge ve gradyan yok.
- Görüş etiketleri: "öneriyor" (dolu açık), "destekliyor" (düz kenar), "şartlı" (kesik kenar), "itiraz" — renkle değil biçimle ayrışır.
- Arayüz dili Türkçe; örnek veri "ÖRNEK VERİ" / DEMO etiketli.
- Erişilebilirlik: gerçek `<button>`/`<a>`, simge-düğmelerde `aria-label`, kontrast ≥ 4.5:1.
