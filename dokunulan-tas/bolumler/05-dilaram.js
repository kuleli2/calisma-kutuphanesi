// 5. bölüm: Dilârâm. Rivayet; Dilârâm matı eski yazmalardan bilinir. Yan taşların yeri yeniden kuruldu.
import { kur } from '../js/bolum.js';
export const bilgi = { no: 5, ad: 'Dilârâm', yer: 'Bir konak', yil: 'zamanı belirsiz', tema: 'konak', takim: 'soyut' };
export const MAC = {
  ad: 'dilaram', fen: '1r4k1/8/5PP1/8/6NR/7B/r7/3K3R w - - 0 1', kural: 'eski', ben: 1, hamleler: [], oturdu: true, sure: 700, pes: -5000, sinir: 30,
  rakip: { deger: { 4: 600 }, degis: 1, pay: 5 }, // Kumarbaz: taş görünce alır
  metin: {
    oneri: ['Bey: ', 'Yarı yarıya bölüşelim mi?'], erken: ['Bey: ', 'Zarı attın, oyunu bitir.'], olmaz: ['Bey: ', 'Ortada ne olduğunu unuttun galiba.'],
    fisilti: ['Dilârâm: ', 'Kalelerini ver, beni verme. Piyadenle filini sür, atın da son sözü söylesin.'], donus: 'Perde kıpırdıyor. Hâlâ orada.', sinir: 'Horozlar ötüyor. Sabah, kumarı bitirir.',
  },
};
const CIZIM = `<svg viewBox="0 0 400 120" preserveAspectRatio="xMidYMid slice"><rect width="400" height="120" fill="#3a1830"/><g fill="#5b2646">${[0, 80, 160, 240, 320].map(x => `<path d="M${x + 6} 0h68v70H${x + 6}Z" opacity=".45"/>`).join('')}</g><path d="M130 0H270V120H130Z" fill="#c2663f"/><g fill="#a34f33">${[142, 168, 194, 220, 246].map(x => `<path d="M${x} 0q8 60 0 120h9q8-60 0-120Z"/>`).join('')}</g><path d="M184 120V74q0-10 11-13a8 8 0 1 1 10 0q11 3 11 13v46Z" fill="#7d3426"/><path d="M185 50q3-13 15-13t15 13q3 20-3 30-12-9-24 0-6-10-3-30Z" fill="#7d3426"/>
<g fill="#1a0915"><path d="M54 120V94q0-13 13-15a9 9 0 1 1 10 0q13 2 13 15v26ZM308 120V92q0-13 13-15a9 9 0 1 1 10 0q13 2 13 15v28Z"/><path d="M313 68q2-14 13-14 12 0 13 14-13-5-26 0Z"/></g><path d="M30 24h14l4 10-11 10-11-10Z" fill="#f2c063"/><path d="M37 0V24" stroke="#f2c063"/></svg>`;
export const veri = {
  no: 5, cizim: CIZIM, mac: MAC,
  giris: ['Sedef kakmalı bir tahta. Masada altın yok, çünkü altın bitmiş. At bitmiş, bağ bitmiş, konak bitmiş.', ['Murat Bey: ', 'Yerime sen otur, konuk. Benim elim uğursuz.'], ['Bey: ', 'Son oyunda ortaya kimi koyduğunu da söyle konuğa.'], 'Murat Bey yere bakıyor. Perdenin arkasında biri var. Nefesini tutmuş.', 'Şahın bir hamlede mat olacak. Tek şansın şimdi. Perdenin ardından gelen sesi istersen duyarsın.'],
  sonuc: {
    kazandi: ['Son şahı at çekiyor. Verdiğin iki kale tahtanın kenarında duruyor.', 'Murat Bey sevinçle perdeye dönüyor. Perde açılıyor.', ['Dilârâm: ', 'Oyunu kazandın, bey. Beni değil. Ortaya koyduğun gün kaybettin.'], 'Kapıdan çıkarken avucuna sağlam bir taş bırakıyor.'],
    berabere: ['Kimse kazanmıyor. Dilârâm perdeyi kendi eliyle açıyor.', ['Dilârâm: ', 'O hâlde ben kendimi kazandım.'], 'Ayağının dibindeki kırık taşın yarısını sana itiyor.'],
    direndi: [['Dilârâm: ', 'İyi dövüştün. Ama bu tahta sabır değil, cesaret istiyordu.'], 'Taşları kendi diziyor.'],
    cabuk: ['Bey gülerek ayağa kalkıyor. Perde açılıyor, ama arkasında kimse yok. Avlu kapısı aralık.'],
    terk: ['Kalkıyorsun. Perdenin ardındaki ses bir şey demiyor, bu daha kötü.'],
  },
  kirilma: (a, b) => [[['Dilârâm: ', `${a} oynadın. Kalelerine kıyamadın.`]], [['Dilârâm: ', `${b} vardı. En pahalı taşını veremeyen, en değerlisini kaybeder.`]]],
  yan: {
    giris: ['Avluda, kuyunun başında bir kadın oturuyor. Önünde kendi tahtası var.', ['Dilârâm: ', 'Onlar beni oynadı. Ben hiç oynamadım sanıyorlar.'], ['Dilârâm: ', 'Otur. Bu sefer ortada kimse yok, yalnız oyun var.']],
    mac: { ad: 'dilaram-yan', fen: '2b1k1nr/pp3pp1/2n1p2p/2pp4/3P1P2/2P1PN2/PP4PP/1NB1K2R w - - 0 1', rakip: { saldiri: .8, deger: { 4: 480 }, pay: 30, dalgin: .06 }, pes: -350, metin: { oneri: ['Dilârâm: ', 'Güzel oyundu. Burada bırakalım mı?'], erken: ['Dilârâm: ', 'Daha seni tanımadım.'], olmaz: ['Dilârâm: ', 'Hayır. Bu gece ilk kez keyif alıyorum.'], fisilti: 'Kuyuya bir damla düşüyor. Dilârâm gözünü bir taştan kaçırıyor.', donus: 'Dilârâm kovadan su içiyor, seni bekliyor.' } },
    kazan: [['Dilârâm: ', 'Yenilmek ilk kez canımı sıkmadı.'], 'Çatlak bir taş veriyor. Kapı açık, dışarısı aydınlanıyor.'], kayip: [['Dilârâm: ', 'Bey yanlış kişiyi ortaya koymuş.'], 'Taş onun elinde kalıyor. Belki bir gün geri verir.'],
  },
  kapanis: ['Rüzgâr perdeyi kaldırıyor. Konakta artık kimsenin kimseyi ortaya koyacak hâli yok.', 'Dilârâm eşyasını toplamış bile. Yanına yalnız tahtasını alıyor.'],
  gercek: ['Dilârâm hikâyesi yüzyıllar boyunca satranç yazmalarında anlatıldı. Yeri ve zamanı bilinmiyor.', 'Konumdaki mat dizisi eski kurallarla gerçek: iki kale verilir, fil atın üstünden atlar, piyade ile at bitirir. Öteki taşların yerini biz kurduk.', 'Asıl hikâyede kadın kocasında kalır. Bu sonu biz değiştirdik.'],
};
export const oyna = kur(veri);
