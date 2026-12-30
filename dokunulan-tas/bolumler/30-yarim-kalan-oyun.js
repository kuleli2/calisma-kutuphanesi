// 30. bölüm: Yarım Kalan Oyun. Kurgu. Dedenin masası; karşı sandalye boş.
import { MASA, CIZIM } from './00-ev.js'; import { kayit, sakla } from '../js/kayit.js';
export const bilgi = { no: 30, ad: 'Yarım Kalan Oyun', yer: 'Dedenin evi', yil: 'Bugün', tema: 'ev' };
// Dede: 22. bölüme kadarki ustalardan öğrendikleriyle oynar; sakin, geçer piyonu sever, değişmekten çekinmez.
export const MAC = {
  ad: 'dede', fen: MASA, kural: 'yeni', ben: 1, hamleler: [], oturdu: true, sure: 1000, sinir: 70, pes: -900, rakip: { gecer: 1.2, degis: .4, deger: { 1: 112 }, pay: 30, dalgin: .09 },
  metin: { oneri: 'Karşıdaki sandalye hafifçe geri çekiliyor. Bu, onun berabere teklifiydi.', erken: 'Sandalye kımıldamıyor. Daha erken.', olmaz: 'Bir taş yerinde hafifçe dönüyor. Devam et, demek bu.', fisilti: 'Yolda duyduğun bir ses: önce karşındakinin ne istediğine bak. Gözün bir taşa gidiyor.', donus: 'Saat işliyor. Masa bıraktığın gibi.', sinir: 'Hava kararıyor. Lambayı yakıyorsun ve tahtaya uzun uzun bakıyorsun. Bu oyunun nereye vardığı belli.' },
};
// Toplanan taşlar yardım getirir, hiçbiri şart değildir
export function hazirlik(taslar) { const l = Object.entries(taslar).filter(([n]) => n > 0 && +n !== 30 && n < 38).map(x => x[1]), say = x => l.filter(y => y === x).length, s = say('saglam'), c = say('catlak'), y = say('yarim'); return { s, c, y, eksik: 29 - Object.entries(taslar).filter(([n, t]) => n > 0 && n < 30 && ['saglam', 'catlak', 'yarim'].includes(t)).length, fisilti: Math.min(5, 1 + Math.floor((s + y / 2) / 6)) }; }
export async function oyna(o) {
  o.sahne(CIZIM); const h = hazirlik(kayit.taslar);
  if (!o.suren('dede')) {
    await o.anlat(['Anahtar iki kere dönmüyor bu kez. Kapı açık.', 'Oda bıraktığın gibi. Saat yalnız birkaç dakika ilerlemiş.', 'Masada boş bir tahta ve iki şah var. Ceplerin ağır.']);
    o.diz(MASA, false);
    await o.anlat(['Taşları birer birer yerine koyuyorsun. Her biri kendi karesini biliyor.', ...(h.c ? ['Çatlak olanlar da duruyor. Işık çatlaklarından geçiyor.'] : []), ...(h.y ? ['Yarım taşları yan yana getiriyorsun. Tam değiller ama ayaktalar.'] : []), ...(h.eksik ? ['Eksiklerin yerine kutudaki düğmeleri, bir yüksüğü, bir anahtarı koyuyorsun. Baktıkça onlar da taşa benziyor.'] : []), 'Avucunda son bir taş kalıyor. İlk dokunduğun. Onu da koyuyorsun.', 'Yarım kalan oyun önünde. Sıra beyazda, sende.']);
    o.satir('Karşıdaki sandalye boş. Ama hamle bekliyor.');
  }
  const r = await o.mac({ ...MAC, fisilti: h.fisilti });
  if (r.sonuc === 'kazandi') await o.anlat(['Siyah şah kendiliğinden yana yatıyor. Yavaşça, bir el onu indiriyormuş gibi.', 'Çocukken seni hiç bilerek kazandırmazdı. Bunu da kazandırmadı.']);
  else if (r.sonuc === 'berabere') await o.anlat(['Karşı sandalye geri çekiliyor, sonra yerine dönüyor. Berabere.', 'En çok bunu severdi. “Kimse sofradan kırgın kalkmaz,” derdi.']);
  else if (r.sonuc === 'terk') await o.anlat(['Kalkıyorsun. Oyun masada yarım kalıyor. Yarın da orada olacak.', 'O da böyle yapmıştı.']);
  else await o.anlat(['Şahını yatırıyorsun. Karşıdan ses gelmiyor, ama taşların dizilişi memnun duruyor.', 'Tahtayı bozmuyorsun. O da hiç bozmazdı.']);
  kayit.taslar[30] = 'saglam'; sakla(); o.metniSil();
  await o.anlat(['Takım kutusunu kaldırırken astarı parmağına takılıyor. Altından katlanmış bir kâğıt çıkıyor.', 'Bir telgraf. Gemide verilmiş. Kenarında bir fincanın izi var.', ['', 'TORUNUN DOĞDU. İKİSİ DE İYİ. SENİ BEKLİYORUZ.'], 'Üstündeki tarih, senin doğduğun gün.']);
  await o.anlat(['Arkasında onun el yazısı var, tek satır.', ['', 'Dokunduğum taşı oynadım: eve döndüm.'], 'Saat işliyor. Perde kımıldıyor. Lambayı kapatmıyorsun.']);
}
