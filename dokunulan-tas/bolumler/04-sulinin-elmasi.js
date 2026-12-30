// 4. bölüm: Sûlî'nin Elması. Kişiler belgeli, oyun kaydı yok; konum kurgu. Dedenin ilk izi burada.
import { kur } from '../js/bolum.js';
export const bilgi = { no: 4, ad: 'Sûlî’nin Elması', yer: 'Bağdat', yil: '900’lerin başı', tema: 'bagdat', takim: 'soyut' };
export const MAC = {
  ad: 'suli', fen: 'r3k2r/pp1q1pp1/2nppn1p/2p5/2P1PP2/2NP1N2/PP1Q2PP/R3K2R w - - 0 1', kural: 'eski', ben: 1, hamleler: [], sure: 700, pes: -380, sinir: 40, seyir: 9,
  rakip: { saldiri: 1, degis: -.5, pay: 40, dalgin: .09 }, // el-Mâverdî: seyirciye oynar, gösterişi sever
  usta: { pay: 45, dalgin: .12 },
  metin: {
    sor: [['es-Sûlî: ', 'Ey genç, halifenin huzurunda el taşa bir kez değer. Değdi mi, o taş oynanır. Hangisi?'], ['es-Sûlî: ', 'Yine sen. Peki, dinliyorum.']], vazgec: [['es-Sûlî: ', 'Söz de taş gibidir. Uzandıysan tutacaksın.']], ayni: [['es-Sûlî: ', 'Aynı kapıyı iki kere çalmaya gerek yoktu.']],
    red: [['es-Sûlî: ', 'Güzel görünüyor. Güzel görünen hamleyi ona bırakalım.']], kabul: [['es-Sûlî: ', 'Olur. Bundan zarar gelmez.'], ['es-Sûlî: ', 'Bunu şiire koysam kafiye tutardı. Oynuyorum.']], parlak: ['es-Sûlî’nin eli havada kalıyor. Sonra senin gösterdiğin taşa iniyor.', ],
    otur: [['es-Sûlî: ', 'Efendimiz izin verirse, bundan sonrasını konuğum oynasın.'], 'Halife merakla başını sallıyor.'], bikti: [['es-Sûlî: ', 'Kulağımda bu kadar sözle oynayamam. Buyur, otur.']],
    oneri: ['el-Mâverdî: ', 'Efendimiz sıkıldı galiba. Berabere bitirelim mi?'], erken: ['el-Mâverdî: ', 'Seyirci daha yeni yerleşti.'], olmaz: ['el-Mâverdî: ', 'Alkışı duymadan kalkmam.'], fisilti: 'es-Sûlî bir beyit mırıldanıyor. İçinde bir taşın adı geçiyor.', donus: 'Misk kokusu dağılmamış. Halife de.', sinir: 'Halife esnemesini elinin tersiyle saklıyor. Oyun olduğu yerde sayılacak.',
  },
};
const CIZIM = `<svg viewBox="0 0 400 120" preserveAspectRatio="xMidYMid slice"><rect width="400" height="120" fill="#0f3b3a"/><circle cx="330" cy="28" r="13" fill="#efe3b8"/><circle cx="336" cy="25" r="12" fill="#0f3b3a"/><g fill="#092827"><path d="M30 120V66q0-20 30-32 30 12 30 32v54ZM56 34V22h8v12ZM250 120V78q0-16 24-26 24 10 24 26v42Z"/><path d="M110 120V30l7-14 7 14v90ZM0 92H400V120H0Z"/></g>
<g fill="#c9a24a"><path d="M52 120V88q0-9 8-13 8 4 8 13v32ZM268 120V94q0-6 6-9 6 3 6 9v26Z" opacity=".8"/></g><g fill="#041615"><path d="M164 120V98q0-13 12-15a9 9 0 1 1 9 0q12 2 12 15v22ZM214 120v-22q0-13 12-15a9 9 0 1 1 9 0q12 2 12 15v22Z"/><path d="M169 72q2-13 12-13 11 0 12 13-12-4-24 0ZM219 72q2-13 12-13 11 0 12 13-12-4-24 0Z"/></g></svg>`;
export const veri = {
  no: 4, cizim: CIZIM, mac: MAC,
  giris: ['Gece. Dicle’nin kokusu bahçeye kadar geliyor.', 'Halifenin gözdesi el-Mâverdî yaygının bir yanında, kalabalığa gülümsüyor. Öteki yanda şair kılıklı bir adam var, yalnız tahtaya bakıyor.', ['Vezir: ', 'Efendimiz el-Mâverdî’yi tutuyor. es-Sûlî’nin işi zor.'], ['es-Sûlî: ', 'Yanıma otur, konuk. Alkışlayan çok, bana düşünen biri lazım.']],
  sonuc: {
    kazandi: ['Önce kimse sevinmiyor. Sonra halife el-Mâverdî’ye dönüyor.', ['Halife: ', 'Gülsuyun sidiğe döndü, dostum.'], 'es-Sûlî fildişi bir taşı avucuna koyuyor. Beklediğinden ağır.'],
    berabere: [['el-Mâverdî: ', 'İkimiz de alkışlandık say.'], 'Fildişi taş ikiye ayrılıyor. Yarısı senin.'],
    direndi: ['el-Mâverdî kalabalığı selamlıyor. es-Sûlî ona bakmıyor bile.', ['es-Sûlî: ', 'Gel, gürültü bitmeden şuna bakalım.']],
    cabuk: ['Alkış senin için değil. es-Sûlî omzuna dokunuyor.', ['es-Sûlî: ', 'Çarşıya in. Sahafta bir yazma var, ona bakan üzülmeyi unutur.']],
    terk: ['Bahçe kapısından çıkıyorsun. Arkanda biri bir beyit okuyor, galiba senin hakkında.'],
  },
  kirilma: (a, b) => [[['es-Sûlî: ', `Burada ${a}. Alkış geldi, sen de inandın.`]], [['es-Sûlî: ', `Oysa ${b} kimsenin alkışlamayacağı, doğru hamleydi. Alkışı duyunca bir daha bak.`]]],
  yan: {
    giris: ['Çarşıda tek ışık sahafın dükkânında.', ['Sahaf: ', 'Bakmak bedava, dokunmak bir hamle. Şu yaprakta beyaz oynar, kazanır. Ben kaleyi hep yanlış yere götürüyorum.']],
    mac: { ad: 'suli-yan', oturdu: true, fen: '1k6/8/1K1N4/8/8/8/6r1/R7 w - - 0 1', rakip: { pay: 15 }, sinir: 30, metin: { oneri: ['Sahaf: ', 'Kapatıyorum, berabere diyelim mi?'], erken: ['Sahaf: ', 'Yaprağı yeni açtık.'], olmaz: ['Sahaf: ', 'Yazıyor işte: beyaz kazanır.'], fisilti: 'Kandil titriyor. Taşlardan birinin gölgesi uzuyor.', donus: 'Sahaf yaprağın üstüne taş koymuş, uçmasın diye.', sinir: 'Bekçi geçiyor. Sahaf kepengi indiriyor.' } },
    kazan: [['Sahaf: ', 'Demek kale oraya gidiyormuş. Kırk yıldır soruyorum.'], 'Tezgâhın altından çatlak bir fildişi taş çıkarıyor.'], kayip: [['Sahaf: ', 'Olsun. Yarın yine buradayım, yaprak da burada.'], 'Taşın el-Mâverdî’de kaldı. Onu bir yerde yeniden göreceksin.'],
  },
  kapanis: ['Ayrılırken es-Sûlî eline bir yaprak tutuşturuyor. Üstünde birkaç taşlık bir konum var.', ['es-Sûlî: ', 'Bunu benden başka çözen yok. Dünyada da yok.'], 'Yaprağın kenarına başka bir kalemle bir şey yazılmış. Harfler Arap harfi değil. Mavi tükenmez kalemle, Türkçe: “Şahı acele ettirme.”', 'es-Sûlî’ye soruyorsun. Omuz silkiyor.', ['es-Sûlî: ', 'Bir yolcu karaladı. Haklıydı.']],
  gercek: ['es-Sûlî, Halife Müktefî’nin sarayında onun tuttuğu el-Mâverdî’yi yendi. Halifenin ağır şakası da eski kaynaklarda anlatılır.', 'Oyunun kaydı yok; konumu biz kurduk.', '“Sûlî’nin Elması” denen konumun doğru çözümünü 1980’lerde büyükusta Yuri Averbah yayımladı. Kenardaki not ise bizim hikâyemizden.'],
};
export const oyna = kur(veri);
