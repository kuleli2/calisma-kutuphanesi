// 6. bölüm: Bir Şehir İçin. Rivayet (el-Merrâküşî anlatır). Dönem sonu, tam ordu.
import { kur } from '../js/bolum.js';
export const bilgi = { no: 6, ad: 'Bir Şehir İçin', yer: 'İşbiliye önleri', yil: '1078 civarı', tema: 'endulus', takim: 'soyut' };
export const MAC = {
  ad: 'alfonso', fen: 'rnbqkbnr/p5pp/1pppp3/5p2/5P2/1PPPP3/P5PP/RNBQKBNR w - - 0 1', kural: 'eski', ben: 1, hamleler: [], sure: 800, pes: -400, sinir: 45, seyir: 8,
  rakip: { saldiri: 1.6, degis: .5, pay: 40, dalgin: .1 }, // VI. Alfonso: doğrudan saldırır, savunmayı küçümser
  usta: { pay: 45, dalgin: .1 },
  metin: {
    sor: [['İbn Ammâr: ', 'Kralım, yardımcım bir sinek gördü. Söyle, hangi sinek?'], ['İbn Ammâr: ', 'Bir sinek daha. Dinliyorum.']], vazgec: [['İbn Ammâr: ', 'Uçup gitmiş. Devam edelim.']], ayni: [['İbn Ammâr: ', 'Ben de o sineği kovalıyordum.']],
    red: [['İbn Ammâr: ', 'Şiirde güzel dururdu. Burada bir şehir var.']], kabul: [['İbn Ammâr: ', 'Kralım, izninizle fikrimi değiştirdim.'], 'İbn Ammâr gülümsüyor ve senin dediğini oynuyor.'], parlak: ['İbn Ammâr’ın gülümsemesi bir an gerçek oluyor.'],
    otur: [['İbn Ammâr: ', 'Kralım, elim yoruldu. Yardımcım taşları benim için oynatsın. Aklım yine benim, tabii.'], 'Göz kırpıyor. Değil.'], bikti: [['İbn Ammâr: ', 'Peki, peki. Kralım, bu genç kulağımı yedi. Bırakalım oynasın.']],
    oneri: ['Alfonso: ', 'Ordumu yormayalım. Berabere?'], erken: ['Alfonso: ', 'Bu kadar yol geldim, iki hamle için mi?'], olmaz: ['Alfonso: ', 'Şehir orada duruyor. Oynayacağız.'], fisilti: 'İbn Ammâr çadırın direğine yaslanıp bir şiir mırıldanıyor. Duraksadığı yerde bir taş var.', donus: 'Çadırın önünde atlar değiştirilmiş. Kral aynı yerde.', sinir: 'Borazan çalıyor. Kral ayağa kalkıyor: ordunun yürüyeceği saat geldi, tahta sayılacak.',
  },
};
const CIZIM = `<svg viewBox="0 0 400 120" preserveAspectRatio="xMidYMid slice"><rect width="400" height="120" fill="#9fb7b4"/><circle cx="70" cy="30" r="14" fill="#f4e7bb"/><g fill="#6e7f74"><path d="M236 74V50h10V34h7V22h9v12h7v16h22v-8h8v8h30V40h10v10h30v24Z"/></g><path d="M0 78q90-20 200-6t200-4V120H0Z" fill="#7c7a4b"/><path d="M0 96q120-14 240 0t160-4V120H0Z" fill="#4d4f31"/>
<g fill="#7b2430"><path d="M120 112l34-56 34 56Z"/><path d="M154 56V44l14 5-14 4" /><path d="M44 104l20-32 20 32Z" opacity=".85"/></g><path d="M146 112l8-26 8 26Z" fill="#2c0f14"/><g stroke="#23271a" stroke-width="2">${[210, 219, 228, 237, 330, 340, 350, 360, 370].map(x => `<path d="M${x} 110V70"/>`).join('')}</g><g fill="#23271a">${[210, 219, 228, 237, 330, 340, 350, 360, 370].map(x => `<circle cx="${x + 4}" cy="93" r="4"/><path d="M${x} 114v-14h8v14Z"/>`).join('')}</g></svg>`;
export const veri = {
  no: 6, cizim: CIZIM, mac: MAC,
  giris: ['Bir tepedesin. Aşağıda beyaz bir şehir, etrafında bir ordu var.', 'Kral Alfonso’nun çadırında sandal ağacı ve abanozdan bir tahta duruyor. Kral gözünü ondan alamıyor.', ['İbn Ammâr: ', 'Kazanırsanız tahta sizin, kralım. Ben kazanırsam küçük bir dileğim olacak.'], ['Alfonso: ', 'Ne dileği?'], ['İbn Ammâr: ', 'Küçük, dedim ya.'], 'Sana eğiliyor.', ['İbn Ammâr: ', 'Dilek şu gördüğün şehir. Yanımda dur ve gerekirse sinekleri göster.']],
  sonuc: {
    kazandi: [['İbn Ammâr: ', 'Dileğim şu, kralım: ordunuz evine dönsün.'], 'Alfonso uzun süre susuyor. Tahtaya, şehre, sonra yanındaki tanıklara bakıyor.', ['Alfonso: ', 'Söz verdim.'], 'Abanoz bir taş senin avucunda kalıyor.'],
    berabere: [['Alfonso: ', 'Ne şehir ne tahta. Yarın konuşuruz.'], 'Bir taş ikiye ayrılıyor. Yarısı sende.'],
    direndi: [['Alfonso: ', 'Tahta benim. Ama şu yardımcını bana ver, vezir.'], ['İbn Ammâr: ', 'O satılık değil. Gel, bakalım nerede kaybettik.']],
    cabuk: [['Alfonso: ', 'Güzel tahta. Şehir de güzel.'], 'İbn Ammâr’ın gülümsemesi yerinde duruyor, ama elleri titriyor. Seni dışarı yolluyor.'],
    terk: ['Çadırdan çıkıyorsun. İbn Ammâr arkandan bir şaka yapıyor. Kral gülmüyor.'],
  },
  kirilma: (a, b) => [[['İbn Ammâr: ', `${a}. İşte burada şehrin kapısı aralandı.`]], [['İbn Ammâr: ', `${b} kapıyı tutardı. Saldıran bağırır, savunan sayar.`]]],
  yan: {
    giris: ['Ordugâhta bir nöbetçi davulun üstüne kömürle kare çizmiş.', ['Nöbetçi: ', 'Yarın yürüyecek miyiz, bilen yok. Benim atıma karşı senin kalen. Kazanırsan sabah uyuyakalırım, kapı açık kalır.']],
    mac: { ad: 'alfonso-yan', oturdu: true, fen: '8/5k2/3n1p2/8/4P3/3N1K2/8/7R w - - 0 1', rakip: { pay: 25 }, sinir: 35, metin: { oneri: ['Nöbetçi: ', 'Berabere de, ben de gözümü yarım kapatayım.'], erken: ['Nöbetçi: ', 'Gece yeni başladı.'], olmaz: ['Nöbetçi: ', 'Olmaz, sıkılıyorum zaten.'], fisilti: 'Davulun derisi bir taşın altında hafifçe çöküyor.', donus: 'Nöbetçi kömürle kareleri tazelemiş.', sinir: 'Nöbet değişiyor. Davul lazım.' } },
    kazan: ['Nöbetçi mızrağına yaslanıp gözlerini kapatıyor.', ['Nöbetçi: ', 'Uyuyorum. Yerdeki çatlak taşı da görmedim.']], kayip: [['Nöbetçi: ', 'Yazık. Şehri severdim.'], 'Taşın kralda kaldı. Onu bir yerde yeniden göreceksin.'],
  },
  kapanis: ['Sabah tepeden bakıyorsun. Ordu çekilmiş. Çadırların yeri toprakta soluk kareler hâlinde duruyor.', ['İbn Ammâr: ', 'Şehirde kimse ne olduğunu bilmeyecek. En iyi kazanılmış savaş, anlatılmayandır.']],
  gercek: ['Tarihçi el-Merrâküşî’ye göre İbn Ammâr, VI. Alfonso’yu satrançta yenerek İşbiliye’den döndürdü. Olayın gerçekliği kesin değil.', 'İbn Ammâr gerçek bir şair ve vezirdi. Sonu iyi olmadı; İşbiliye’de hapsedildi.', 'Oyunun kaydı yok. Nöbetçi kurgu.'],
};
export const oyna = kur(veri);
