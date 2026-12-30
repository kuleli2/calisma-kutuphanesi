// 38. bölüm: Dede Dönmeseydi. Kurgu. Finalin öbür yüzü: bu kez dede oynanır, karşı sandalyede torun oturur.
import { MASA, CIZIM } from './00-ev.js'; import { CIZIM as GEMI } from './22-gemi.js'; import { kayit, sakla } from '../js/kayit.js';
export const bilgi = { no: 38, ad: 'Dede Dönmeseydi', yer: 'Aynı masa', yil: 'Olmamış bir gün', tema: 'ev' };
export const MAC = {
  ad: 'ya', fen: MASA, kural: 'yeni', ben: -1, hamleler: [], oturdu: true, sure: 1000, sinir: 60, pes: -600, rakip: { saldiri: .7, pay: 32, dalgin: .09 },
  metin: { oneri: 'Karşındaki iki elini açıyor. Berabere demek istiyor, söylemiyor.', erken: 'Başını sallıyor. Daha yeni oturdunuz.', olmaz: 'Tahtayı gösteriyor. Oynayalım.', fisilti: 'Yıllar önce bir gemide duyduğun bir ses: acele etme. Gözün bir taşa gidiyor.', donus: 'Saat işliyor. Karşı sandalye dolu, seni bekliyor.', sinir: 'Hava kararıyor. Karşındaki kalkıp lambayı yakıyor. Oyunun nereye vardığı belli, ikiniz de görüyorsunuz.' },
};
// Torun, yolda topladığı sağlam taşlar kadar iyi oynar
export const torun = taslar => { const s = Object.entries(taslar).filter(([n, t]) => +n !== 30 && +n < 38 && t === 'saglam').length; return { ...MAC.rakip, pay: Math.max(14, 38 - s), dalgin: Math.max(.03, .12 - s * .004) }; };
export async function oyna(o) {
  o.sahne(CIZIM);
  if (!o.suren('ya')) {
    await o.anlat(['Gemideki salon. Ama eller senin değil: yaşlı, sabırlı, birinde nikotin lekesi var.', 'Bu kez sen dedesin.', 'Kamarot masaların arasından geçiyor. Tepsisinde fincanlar var. Telgraf yok.', 'Geri dönmek için bir sebep yok. Taşa dokunuyorsun, yolculuk sürüyor.']);
    o.metniSil(); await o.anlat(['Buenos Aires’te kırkıncı günü görüyorsun. Karlsbad’da bir deftere adını yazıyorlar. Moskova’da kulakların çınlıyor.', 'Bütün oyunları görüyorsun. Hepsini. Ceplerin taş dolu.', 'Bir gün taşların hepsi tamam oluyor. Gidecek başka masa kalmıyor.']);
    o.diz(MASA, true);
    await o.anlat(['Anahtar iki kere dönüyor. Ev soğuk. Masa bıraktığın gibi, ama karşı sandalyede biri oturuyor.', 'Yetişkin biri. Taşı iki parmağıyla bir an tutuyor, sonra bırakıyor. Bunu ona kimse öğretmemiş olmalı.', '“Yarım kalmış bir oyun buldum,” diyor. “Kimin olduğunu bilmiyorum. Siz biliyor musunuz?”', 'Oturuyorsun. Siyahlar senin.']);
  }
  const r = await o.mac({ ...MAC, rakip: torun(kayit.taslar) });
  if (r.sonuc === 'kazandi') await o.anlat(['Kazanıyorsun. Şahını yatırıyor, kızmıyor.', '“Güzel oynadınız,” diyor. “Size.” Sana siz diyor.']);
  else if (r.sonuc === 'berabere') await o.anlat(['Berabere. İkiniz de kalkmıyorsunuz.', '“Kimse sofradan kırgın kalkmasın,” diyorsun. Bu sözü ilk kez duyuyor.']);
  else if (r.sonuc === 'terk') await o.anlat(['Kalkıyorsun. O şaşırmıyor. Birinin bu masadan kalkıp gitmesine alışık.']);
  else await o.anlat(['Yeniliyorsun. Bütün ustaları gördün, bütün oyunları bildin, burada yeniliyorsun.', 'Bundan daha çok sevineceğin bir şey olmamıştı. Söyleyemiyorsun.']);
  o.metniSil(); await o.anlat(['“Bana kimse öğretmedi,” diyor. “Dedem gitmiş ben doğduğumda. Bir gemiye binmiş.”', 'Cebindeki taşları masaya koyuyorsun. Otuza yakın. Bir işe yaramıyorlar.', 'Saat duruyor. Zemin hafifçe sallanıyor. Masanın kenarında bir fincan titriyor.']);
  await o.karart('gemi'); o.sahne(GEMI); await o.anlat(['Salon. Aynı akşam. Kamarot masaların arasından geçiyor.', 'Bu kez tepside bir kâğıt var, katlanmış. Yanında bir satranç taşı duruyor.']);
  const c = await o.sec(['Taşa dokun', 'Telgrafı al']); o.metniSil();
  if (c) await o.anlat(['TORUNUN DOĞDU. İKİSİ DE İYİ. SENİ BEKLİYORUZ.', 'Fincanı kâğıdın üstüne koyuyorsun, uçmasın diye. Kenarında bir halka kalıyor.', 'Kalemini çıkarıp arkasına tek satır yazıyorsun. Ne yazdığını biliyorsun.', 'Kaptana dönüş seferini soruyorsun.']);
  else await o.anlat(['Taş soğuk. Salon dağılıyor, bir başka salon kuruluyor. Yeni bir masa, yeni bir usta.', 'Kâğıt tepside kalıyor. Kamarot onu akşama kadar gezdiriyor, sonra bir çekmeceye koyuyor.', 'Oyun çok güzel. Hep çok güzel olacak.']);
  kayit.taslar[38] = 'saglam'; sakla();
}
