# Örgü — görsel olay örgüsü (deneme)

Her karakter, yan hikâye ya da sır renkli bir **ip**; her sahne bir **düğüm**. Ortak sahnede ipler birleşir.
Tek dosya, derleme yok: `index.html`'i tarayıcıda aç.

İki görünüm var (sağ üstteki düğme): **Ağ** (örümcek ağı: tel = ip, merkezden dışa = zaman, ortak sahne = telleri bağlayan örgü) ve **İpler** (soldan sağa).

- Sahneye dokun: neyin sonucu, neye yol açıyor (oklar). Basılı tutup sürükle: sırasını değiştir.
- Boş yere dokun, çıkan artıya bas: oraya sahne ekle. İp adına dokun: yalnız o yolculuk parlar.
- **Boşluk**: uzun süre görünmeyen ip (en az 4 sahne, uzun hikâyede sahne sayısının altıda biri), kapanmamış ip, bağsız sahne, nedeninden önce gelen sonuç.
- **Bulgu**: metinde `BULGU:` satırları varsa Boşluk düğmesinin yerini alır; dokununca ilgili sahneler ağda yanar, alıntı gösterilir.
- **Claude**: istek metnini kopyala, cevabı yapıştır, ağ çizilir. Ağ aynı biçimde metin olarak geri alınır (yedek de budur).

Durum: ilk deneme. Tek hikâye tutar, veri yalnız o tarayıcıda (`localStorage`, anahtar `orgu-1`) durur.
Sıradaki olası işler: birden çok hikâye, sesli yakalama, şarkı sözü defteri, telefona kurulum (PWA).
Görünüm `ilmek/` ile akraba: grafit zemin, renk yalnız iplerde.

Gerçek kitapların ağı ve metni bu depoya konmaz (depo Pages'te herkese açık yayınlanır); onlar kişiye özel sayfada tutulur.
