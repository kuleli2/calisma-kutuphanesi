// 3. bölüm: Yenilen Üstat. Kişiler belgeli, oyun kaydı yok; konum kurgu.
import { kur } from '../js/bolum.js';
export const bilgi = { no: 3, ad: 'Yenilen Üstat', yer: 'Abbasi sarayı', yil: '840’lar', tema: 'abbasi', takim: 'soyut' };
export const MAC = {
  ad: 'adli', fen: 'r2qkb1r/pp3pp1/2nppn1p/2p5/2P1P3/2NP1N1P/PP3PP1/R1BQK2R w - - 0 1', kural: 'eski', ben: 1, hamleler: [], sure: 700, pes: -380, sinir: 40, seyir: 9,
  rakip: { degis: -.4, pay: 30, dalgin: .07 }, // er-Râzî: sabırlı, bekler
  usta: { degis: .6, pay: 70, dalgin: .22 },   // el-Adlî: yorgun, alışkanlıkla oynar
  metin: {
    sor: [['el-Adlî: ', 'Çırağım beni durduruyor. Huzurda. Peki, söyle.'], ['el-Adlî: ', 'Söyle. Zaten hepsi seni duydu.']], vazgec: [['el-Adlî: ', 'Söyleyecek sözün yoksa elimi de tutma.']], ayni: [['el-Adlî: ', 'Benim düşündüğüm de buydu. Beni ne diye durdurdun?']],
    red: [['el-Adlî: ', 'Kitabımda bunun cevabı var. Kötü bir cevap.']], kabul: [['el-Adlî: ', 'Bunu sana ben öğretmedim. Oyna.'], 'Üstat taşa bakıyor, sonra senin dediğin yere koyuyor.'], parlak: ['er-Râzî ilk kez başını kaldırıp üstada değil, sana bakıyor.'],
    otur: [['el-Adlî: ', 'Elim titriyor, görüyorsun. Otur. Benim adımla oyna.']], bikti: [['el-Adlî: ', 'Yirmi yıldır bu yaygının başındayım. Bir kez de ayakta durayım. Otur.']],
    oneri: ['er-Râzî: ', 'Üstadın hatırına, burada duralım mı?'], erken: ['er-Râzî: ', 'Daha başındayız.'], olmaz: ['er-Râzî: ', 'Saygımdan oynamayı sürdürüyorum.'], fisilti: 'el-Adlî’nin parmağı yaygının kenarında bir kez kıpırdıyor.', donus: 'Şerbetler tazelenmiş. Kimse yerinden kalkmamış.', sinir: 'Müezzinin sesi geliyor. Halife ayağa kalkıyor; oyun olduğu yerde sayılacak.',
  },
};
const CIZIM = `<svg viewBox="0 0 400 120" preserveAspectRatio="xMidYMid slice"><rect width="400" height="120" fill="#23304f"/>${[40, 120, 200, 280, 360].map(x => `<path d="M${x - 32} 120V58q0-34 32-48 32 14 32 48v62Z" fill="${x === 200 ? '#c98f3f' : '#18223c'}"/>`).join('')}<path d="M176 120V62q0-24 24-36 24 12 24 36v58Z" fill="#f0d9a0"/>
<g stroke="#c98f3f" stroke-width="1.500"><path d="M120 0V34M280 0V34"/></g><g fill="#f0c86a"><path d="M112 34h16l5 12-13 12-13-12ZM272 34h16l5 12-13 12-13-12Z"/></g><g fill="#0d1426"><path d="M134 120V98q0-13 12-15a9 9 0 1 1 9 0q12 2 12 15v22ZM234 120v-20q0-13 11-15a8 8 0 1 1 9 0q12 2 12 15v20Z"/><path d="M139 72q2-12 11-12 10 0 12 12-12-4-23 0Z"/></g><path d="M160 112H240V120H160Z" fill="#7a2f33"/></svg>`;
export const veri = {
  no: 3, cizim: CIZIM, mac: MAC,
  giris: ['Yaygının üstünde taşlar var ama hiçbiri bir şeye benzemiyor. Ne fil fil, ne şah şah.', ['el-Adlî: ', 'Sureti yok, çünkü gereği yok. Bakmayı bilen neyin ne olduğunu görür.'], 'Halifenin satrançta en üstün saydığı adam bu. Sen onun çırağısın. Karşısında ondan çok genç biri diz çökmüş.', ['er-Râzî: ', 'Üstadım, kitabınızı ezberledim. Bu yüzden özür dilerim.'], 'Üstat gülümsüyor, ama eli taşa geç gidiyor.'],
  sonuc: {
    kazandi: ['er-Râzî eğiliyor. Önce üstada, sonra sana.', ['el-Adlî: ', 'Bugün benim adım yaşadı. Senin adın yazılmayacak, buna da alış.'], 'Avucuna kendi taşlarından birini koyuyor.'],
    berabere: [['er-Râzî: ', 'Ne kitap yetti ne ezber.'], 'Bir taşı ikiye ayırıp yarısını sana uzatıyor.'],
    direndi: [['er-Râzî: ', 'Son on hamledir üstadı değil, sizi yenmeye çalışıyordum.'], 'el-Adlî taşları sessizce geriye diziyor.'],
    cabuk: ['Salon bir an sessiz kalıyor, sonra herkes gence dönüyor. Üstat senin kolunu tutuyor.', ['el-Adlî: ', 'Beni eve götür.']],
    terk: ['Yaygının kenarından çekiliyorsun. el-Adlî arkanda tek başına kalıyor.'],
  },
  kirilma: (a, b) => [[['el-Adlî: ', `Burası. ${a} dedin, ben de sustum.`]], [['el-Adlî: ', `${b} lazımdı. Kaybettiğin yeri bilirsen, orada bir daha kaybetmezsin.`]]],
  yan: {
    giris: ['Üstadın evinde kandil kısık. Satranç kitabı rahlede açık, son sayfası boş.', ['el-Adlî: ', 'Buraya bir konum koyacaktım, çözümünü unuttum. Kale ile at, kaleye karşı. Beyaz kazanır, bunu biliyorum. Yolunu sen bul.']],
    mac: { ad: 'adli-yan', oturdu: true, fen: '3k4/1R6/8/2N5/8/8/5r2/4K3 w - - 0 1', rakip: { pay: 15 }, sinir: 35, metin: { oneri: ['el-Adlî: ', 'Berabere mi yazayım?'], erken: ['el-Adlî: ', 'Acele etme, gece uzun.'], olmaz: ['el-Adlî: ', 'Hayır, kazanç vardı. Eminim.'], donus: 'Kandilin yağı azalmış.', sinir: 'Kandil sönüyor.' } },
    kazan: [['el-Adlî: ', 'Evet. Evet, buydu.'], 'Son sayfayı yazıyor. Sana rafından çatlak bir taş veriyor.'], kayip: [['el-Adlî: ', 'Boş kalsın o hâlde. Her kitabın boş bir sayfası olmalı.'], 'Taşın er-Râzî’de kaldı. Onu bir yerde yeniden göreceksin.'],
  },
  kapanis: ['Üstat kitabını kapatmadan önce adını yazıyor. Altına, küçük harflerle, onu yenenin adını da.', ['el-Adlî: ', 'Yenildiğini saklayan, neden yenildiğini de unutur.']],
  gercek: ['el-Adlî ile er-Râzî gerçek kişiler. el-Adlî döneminin en iyisi sayılıyordu; Halife Mütevekkil zamanında ya da hemen öncesinde er-Râzî’ye yenildi.', 'Oyunun kaydı günümüze ulaşmadı. Tahtadaki konumu ve konuşmaları biz kurduk.', 'el-Adlî’nin satranç üzerine bir kitap yazdığı biliniyor.'],
};
export const oyna = kur(veri);
