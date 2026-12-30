// 2. bölüm: Gönderilen Bilmece. Rivayet (Çatrang'ın açıklanması anlatısı).
import { kur } from '../js/bolum.js';
export const bilgi = { no: 2, ad: 'Gönderilen Bilmece', yer: 'Sasani sarayı', yil: '500’ler', tema: 'iran', takim: 'hint' };
export const MAC = {
  ad: 'iran', fen: 'rnbqk1nr/pp3ppp/3pp3/2p5/2P5/3PP3/PP3PPP/RNBQK1NR w - - 0 1', kural: 'eski', ben: 1, hamleler: [], oturdu: true, sure: 700, pes: -330, sinir: 40,
  rakip: { deger: { 1: 115 }, degis: -1, pay: 40, dalgin: .1 }, // Elçi: dizilişini bozmaz, taş değişmekten kaçar
  metin: {
    oneri: ['Elçi: ', 'Şahınıza iki tarafın da onurlu olduğunu söyleyelim mi?'], erken: ['Elçi: ', 'Bilmece daha açılmadı.'], olmaz: ['Elçi: ', 'Kralım bir cevap bekliyor, barış değil.'],
    fisilti: 'Büzürgmihr öksürüyor. Tesadüf olamayacak kadar tam zamanında.', donus: 'Buhurdan yeniden doldurulmuş. Elçi kıpırdamamış.', sinir: 'Şah elini kaldırıyor. Üçüncü gün bitti, tahta olduğu gibi sayılacak.',
  },
};
const KURAL = [
  { fen: '4k3/8/8/8/8/4p3/8/2B1K3 w - - 0 1', hedef: 'c1e3', soz: ['Büzürgmihr: ', 'Elçinin fili c8’den e6’ya sıçradı, arada ne var diye bakmadı bile. Sen aynısını yap, piyadeyi al.'], yanlis: ['Büzürgmihr: ', 'Hayır. Onun yaptığını yap, düşündüğünü değil.'] },
  { fen: '4k3/8/8/8/8/3p4/4P3/4K3 w - - 0 1', hedef: 'e2d3', soz: ['Büzürgmihr: ', 'Piyade düz yürüdü, ama vururken yana vurdu. Tıpkı kalkanlı asker gibi. Göster.'], yanlis: ['Büzürgmihr: ', 'Düz giderse kimseye dokunmaz.'] },
];
const CIZIM = `<svg viewBox="0 0 400 120" preserveAspectRatio="xMidYMid slice"><rect width="400" height="120" fill="#1d4f58"/><path d="M110 120V66q0-56 90-62 90 6 90 62v54Z" fill="#0f2f3a"/><path d="M122 120V68q0-46 78-52 78 6 78 52v52Z" fill="#e0b45c"/><path d="M134 120V70q0-37 66-43 66 6 66 43v50Z" fill="#163d49"/>
<g fill="#e0b45c">${[14, 52, 90, 304, 342, 380].map(x => `<path d="M${x - 9} 120V52q0-14 9-20 9 6 9 20v68Z" opacity=".32"/>`).join('')}<path d="M0 14H100V18H0ZM300 14H400V18H300Z"/></g>
<g fill="#0a1f27"><path d="M182 120V84q0-12 13-14a9 9 0 1 1 10 0q13 2 13 14v36Z"/><path d="M188 54l2-10 5 5 5-8 5 8 5-5 2 10Z"/><path d="M60 120v-24q0-12 10-14a8 8 0 1 1 9 0q10 2 10 14v24ZM312 120v-22q0-12 10-14a8 8 0 1 1 9 0q10 2 10 14v22Z"/></g><path d="M165 104H235V120H165Z" fill="#8a3a2c"/></svg>`;
export const veri = {
  no: 2, cizim: CIZIM, mac: MAC,
  once: async o => {
    await o.anlat(['Yanık baharat kokusu. Yüksek bir kemerin altında, kimsenin konuşmadığı bir salondasın.', ['Elçi: ', 'Hint kralı bu tahtayı yolluyor. Adını ve oyununu bilin, haracı biz ödeyelim. Bilemezseniz siz ödersiniz.'], 'Büyüklerin hepsi tahtaya bakıyor, sonra birbirine. Yalnız biri sana bakıyor.', ['Büzürgmihr: ', 'Elçi dün gece kendi kendine oynarken gördüm. İzle, hatırla, bana söyle.']]);
    for (const d of KURAL) await o.ders({ ...d, kural: 'eski' }); o.diz(MAC.fen, false, 'eski');
  },
  giris: [['Büzürgmihr: ', 'Bu bir savaş, efendimiz. Şah yaşadıkça ordu yaşar.'], 'Elçinin yüzü bir an düşüyor. Sonra taşların karşısına oturuyor.', ['Elçi: ', 'Bilmek yetmez. Oynayın.'], ['Büzürgmihr: ', 'Ben gözlerimle çalıştım. Ellerini sen ver.']],
  sonuc: {
    kazandi: [['Elçi: ', 'Kralıma bilmecenin çözüldüğünü söyleyeceğim. Kimin çözdüğünü söylemeyeceğim.'], 'Taşlarından birini masaya bırakıp çekiliyor.'],
    berabere: [['Elçi: ', 'Haraç yok. İki taraf için de.'], 'Bir taşı ikiye kırıyor, yarısını sana uzatıyor.'],
    direndi: [['Elçi: ', 'Bu oyunu bugün öğrendiğinize inanmak güç.'], 'Büzürgmihr taşları geri topluyor, bir yere kadar.'],
    cabuk: [['Elçi: ', 'Adını bildiniz, oyununu bilemediniz.'], 'Şah üç gün daha istiyor. Sana kapı gösteriliyor.'],
    terk: ['Halının ucuna basıp çıkıyorsun. Salonda ilk kez biri nefes veriyor.'],
  },
  kirilma: (a, b) => [[['Büzürgmihr: ', `${a}. Burada yalnız kendi taşına baktın.`]], [['Büzürgmihr: ', `${b} onun taşına da bakan bir hamleydi. Bunu sakla, bir gün lazım olur.`]]],
  yan: {
    giris: ['Kervansarayda develer yatmış. Elçinin seyisi ateşin başında üç beş taşla oynuyor.', ['Seyis: ', 'Efendim her gece çalışır, ben her gece izlerim. Gel, sana onun saklayıp söylemediğini göstereyim.'], ['Seyis: ', 'Tek kalan şah kaybeder. Atımı yakala, tek kalayım.']],
    mac: { ad: 'iran-yan', fen: '8/3k4/2n5/8/8/3K4/R7/5N2 w - - 0 1', rakip: { pay: 20 }, sinir: 35, metin: { oneri: ['Seyis: ', 'Uykum geldi, bitti sayalım mı?'], erken: ['Seyis: ', 'Ateş daha sönmedi.'], olmaz: ['Seyis: ', 'Kovala hele.'], fisilti: 'Bir deve başını çevirip tahtaya bakıyor.', donus: 'Ateş küle dönmüş, seyis odun atıyor.', sinir: 'Ateş sönüyor. Taşlar seçilmez oluyor.' } },
    kazan: [['Seyis: ', 'Sabah bunu sarayda yap, elçinin yüzünü görmek isterim.'], 'Heybesinden çatlak bir taş çıkarıyor. Yolda deve basmış.'], kayip: [['Seyis: ', 'At kaçtı. Olur öyle.'], 'Taşın elçinin sandığında kaldı. Onu bir yerde yeniden göreceksin.'],
  },
  kapanis: ['Çocuklar avluda taşların adını bağırıyor. “Şah!” diyor biri, öteki şahını kaçırıyor.', ['Büzürgmihr: ', 'Şah mat. Şah çaresiz kaldı, demek. Göreceksin, bu iki söz bizim saraydan uzun yaşayacak.']],
  gercek: ['Bu hikâye eski bir Farsça anlatıdan geliyor. Anlatıda Büzürgmihr bilmeceyi çözer, karşılığında Hintlilere tavlayı yollar.', 'Olayın yaşandığı kesin değil. Seyis ve senin yerin kurgu.', '“Şah mat” sözü ise gerçekten Farsçadan dünyaya yayıldı.'],
};
export const oyna = kur(veri);
