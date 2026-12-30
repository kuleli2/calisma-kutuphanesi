// 7. bölüm: Kralın Kitabı. Kitap belgeli, olay kurgu.
import { kur, sozler } from '../js/bolum.js';
export const bilgi = { no: 7, ad: 'Kralın Kitabı', yer: 'Kastilya', yil: '1283', tema: 'kastilya', takim: 'soyut' };
export const MAC = {
  ad: 'kastilya', fen: 'rnbqk1nr/ppp2ppp/3pp3/8/8/3PP3/PPP2PPP/RNBQK1NR w - - 0 1', kural: 'eski', ben: 1, hamleler: [], oturdu: true, sure: 700, pes: -340, sinir: 38,
  rakip: { degis: -.8, deger: { 1: 112 }, pay: 35, dalgin: .1 }, // Nakkaş: düzenini bozmaktan hoşlanmaz
  metin: sozler('Nakkaş', 'Nakkaş', { oneri: 'İki taraf da birbirine benzedi. Resmi böyle bırakayım mı?', erken: 'Daha altınını sürmedim.', olmaz: 'Hayır, sayfanın bir sonu olmalı.', fisilti: 'Boya kabındaki su titriyor. Yansımasında bir taş ötekilerden parlak.', donus: 'Mürekkep kurumuş, nakkaş yenisini eziyor.', sinir: 'Çan çalıyor. Kâtipler kalemlerini siliyor; sayfa olduğu gibi kalacak.' }),
};
const CIZIM = `<svg viewBox="0 0 400 120" preserveAspectRatio="xMidYMid slice"><rect width="400" height="120" fill="#d8c08a"/><path d="M0 0H400V10H0ZM0 110H400V120H0Z" fill="#8e2f2a"/><g fill="#2f4f86"><path d="M20 110V52q0-26 26-36 26 10 26 36v58ZM328 110V52q0-26 26-36 26 10 26 36v58Z"/></g><g fill="#c79a35"><circle cx="46" cy="40" r="6"/><circle cx="354" cy="40" r="6"/><path d="M96 14h4v92h-4ZM300 14h4v92h-4Z"/></g>
<path d="M150 88H250L262 110H138Z" fill="#6d4526"/><path d="M168 66l32 10 32-10v20l-32 9-32-9Z" fill="#fbf2d5"/><path d="M200 76v19M176 74l18 5M176 80l18 5M206 79l18-5M206 85l18-5" stroke="#8e2f2a"/><g fill="#3b2a35"><path d="M108 110V74q0-14 13-16a9 9 0 1 1 10 0q12 2 13 16l14 14-4 5-14-9v26ZM292 110V74q0-14-13-16a9 9 0 1 0-10 0q-12 2-13 16l-14 14 4 5 14-9v26Z"/></g></svg>`;
export const veri = {
  no: 7, cizim: CIZIM, mac: MAC,
  once: async o => {
    o.diz('4k3/2p2p2/8/3n4/3N4/4P3/8/P3K3 w - - 0 1', false, 'eski');
    await o.anlat(['Tebeşir ve altın varak kokusu. Uzun bir masada kâtipler, her birinin önünde bir sayfa.', 'Bu tahtanın kareleri iki renk. İlk kez dedeninkine benziyor.', ['Nakkaş: ', 'Kral Alfonso oyunların kitabını istiyor. Bu sayfada bir yanlış var, kâtipler sabahtan beri bulamıyor. Bir taş, oyunda asla duramayacağı bir karede.']]);
    o.satir(['Nakkaş: ', 'Göster hangisi.']); await o.bulKare('a1', ['Nakkaş: ', 'O orada durabilir. Başka bak: hangisi oraya hiçbir hamleyle gelemezdi?']);
    await o.anlat([['Nakkaş: ', 'Piyade! Geriye yürümez ki kendi ilk sırasında dursun. Gözün iyiymiş.']]); o.diz(MAC.fen, false, 'eski');
  },
  giris: [['Nakkaş: ', 'Karşılıklı oynayalım, iyi bir yerde durup onu çizeyim. Kaybeden boya ezer.']],
  sonuc: {
    kazandi: ['Nakkaş fırçasını bırakıyor, sayfaya bakıyor.', ['Nakkaş: ', 'Bunu çizersem beni yenilmiş gösterecek. Çizeceğim.'], 'Boya lekeli bir taşı avucuna koyuyor.'], berabere: [['Nakkaş: ', 'Ne güzel, iki yanı eşit. Kral bakışımı sever.'], 'Bir taşı ikiye ayırıp yarısını veriyor.'],
    direndi: [['Nakkaş: ', 'Boyayı sen ezeceksin. Ama önce şuna bak, sayfa sayfa hatırlıyorum.']], cabuk: [['Nakkaş: ', 'Boya şurada, havan şurada.'], 'Yan masada üç kâtip tek tahtanın başında kavga ediyor.'], terk: ['Kapıyı çekince masadaki bütün sayfalar aynı anda havalanıyor.'],
  },
  kirilma: (a, b) => [[['Nakkaş: ', `${a}. Resim burada bozuldu.`]], [['Nakkaş: ', `${b} dengeyi korurdu. Düzeni yalnız gerektiğinde boz.`]]],
  yan: {
    giris: ['Biri Müslüman, biri Yahudi, biri Hristiyan üç kâtip. Sırayla birer hamle yapıyorlar, sırayla birbirlerini suçluyorlar.', ['Kâtipler: ', 'Üçümüz bir şahız. Sen tek başına. Adil sayılır.']],
    mac: { ad: 'kastilya-yan', fen: '4k3/8/3n4/8/2P5/2N5/8/R3K3 w - - 0 1', rakip: { pay: 45, dalgin: .12 }, sinir: 35, pes: -900, metin: sozler('', 'Kâtipler', { oneri: 'İkimiz berabereye razıyız, üçüncü düşünüyor.', erken: 'Daha sıra üçüncüye gelmedi.', olmaz: 'Bu sefer üçümüz de hayır diyoruz.', fisilti: 'Üç kâtip aynı anda aynı taşa bakıyor, sonra aynı anda başka yere.', donus: 'Kâtipler hâlâ kimin sırası olduğunu tartışıyor.' }) },
    kazan: [['Kâtipler: ', 'Onun yüzünden!'], 'Üçü üç ayrı kişiyi gösteriyor. Aralarından çatlak bir taş sana yuvarlanıyor.'], kayip: [['Kâtipler: ', 'Kazandık! İlk kez!'], 'Birbirlerine sarılıyorlar. Taşını isteyecek yüzün kalmıyor.'],
  },
  kapanis: ['Nakkaş kitabın son sayfasına bir vezir çiziyor. Kadın giysisi giydiriyor ona.', ['Nakkaş: ', 'Danışman dediler, ama bana hep kraliçe gibi geldi.'], 'Boyası kurumadan vezire dokunuyorsun. Taş kayıyor. Bir kare değil, iki değil. Tahtayı boydan boya geçiyor.'],
  gercek: ['Kastilya Kralı X. Alfonso’nun oyunlar kitabı 1283’te tamamlandı. Avrupa’nın bilinen en eski satranç metnini içerir.', 'Kitap Arapça kaynaklardan yararlanır; Toledo’daki çeviri geleneğinin ürünüdür.', 'Yanlış çizilmiş sayfa, nakkaş ve üç kâtip kurgu.'],
};
export const oyna = kur(veri);
