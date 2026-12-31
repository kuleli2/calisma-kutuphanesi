// Günün beş sorusu: gerçek oyunlardan taktikler. Zorluk senin taktik puanına, konu defterindeki hatalara göre seçilir.
import { Konum, yaz, nereden, nereye } from './kurallar.js'; import { bekle } from './tahta.js'; import { kayit, sakla, para } from './kayit.js'; import { e, dugme, tl } from './arac.js'; import { soz, IFADE } from './ece.js'; import { oda } from './oda.js';
export const KONU = {
  bir: ['Tek hamlede mat', 'Şah çeken hamleleri tek tek dene. Zaten birkaç tane.', 'Tek hamlelik mattı.'], iki: ['İki hamlede mat', 'Şah çek, sonra nereye kaçabileceğine bak.', 'İki hamlede mattı.'], uc: ['Üç hamlede mat', 'Üç hamlelik bir av bu. Şahı kendi istediğin yere sür.', 'Üç hamlede mattı. Uzun hesap, kısa sonuç.'],
  sira: ['Son sıra matı', 'Şahın önünde kendi piyonları var. Kaçacak yeri yok.', 'Son sıra zayıftı. Kendi şahına bir kaçış deliği aç ki sana olmasın.'], cift: ['Çift şah', 'Bir taş çekilince arkasındaki de konuşsun.', 'Çift şah. Şah kaçmak zorunda, başka çaresi yok.'], acarak: ['Açarak saldırı', 'Öndeki taş çekilirse arkadaki kime bakar?', 'Buna açarak saldırı denir. Öndeki taş çekilir, asıl vuruşu arkadaki yapar.'],
  catal: ['Çatal', 'İki hedefe birden vuran bir kare ara.', 'Çataldı. Bir taş, iki hedef.'], acmaz: ['Açmaz', 'Yerinden oynayamayan bir taş var. Ona yüklen.', 'Açmazdaki taş korumuş sayılmaz. Oynayamıyor çünkü.'], sis: ['Şiş', 'Öndeki değerli taş kaçınca arkasında ne kalıyor?', 'Şiş. Öndeki kaçar, arkadaki kalır.'],
  koruyan: ['Koruyanı almak', 'Hedefi değil, hedefi koruyanı bul.', 'Koruyanı aldın, korunan ortada kaldı.'], cekme: ['Üstüne çekme', 'Rakibi istemediği bir kareye davet et. Bedeli olabilir.', 'Bir taş verip rakibi kötü kareye çektin. Buna üstüne çekme denir.'], saptir: ['Saptırma', 'Bir taşın iki işi var. Birini bıraktır.', 'Saptırma. İki işi olan taş, ikisini de yapamaz.'],
  kapan: ['Kapana kısılan taş', 'Kaçacak karesi kalmayan bir taş var.', 'Taş kapana kısılmıştı. Önce kaçış karelerini say.'], bedava: ['Korumasız taş', 'Korumasız duranları say. Biri fazla rahat.', 'Korumasız duruyordu. Her hamlede bir kez bunu sor.'], terfi: ['Son sıraya koşan piyon', 'Vezir olmaya en yakın piyona bak.', 'İlerlemiş piyon, küçük bir vezirdir.'],
  piyonsonu: ['Piyon oyunsonu', 'Hamleleri tek tek say. Burada göz kararı olmaz.', 'Piyon oyunsonu hesap işidir. Bir tempo her şeydir.'], kaleson: ['Kale oyunsonu', 'Kaleni çalıştır. Köşede duran kale süs eşyasıdır.', 'Kale oyunsonunda etkin kale, fazla piyondan iyidir.'],
};
// Hata defterindeki konu → soru konuları
const ZAYIF = { 'mat-yedin': ['sira', 'iki', 'bir'], 'mat-kacti': ['bir', 'iki', 'uc'], asili: ['bedava', 'kapan'], koruma: ['koruyan', 'saptir'], catal: ['catal', 'sis'], kacan: ['bedava', 'koruyan'], 'kacan-catal': ['catal', 'acarak'], 'erken-vezir': ['kapan', 'acmaz'], sah: ['sira', 'cekme', 'cift'], gelisim: ['acmaz', 'bedava'], oyunsonu: ['piyonsonu', 'kaleson', 'terfi'], plan: ['acmaz', 'saptir', 'sis'] };
export const gunAdi = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const gunFarki = (a, b) => { const g = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5; }; return Math.round(g(b) - g(a)); };
const FARK = [-160, -80, 0, 60, 130];
export function besSec(liste, { puan, istat = {}, gor = [] }, rast = Math.random) {
  const en = Object.entries(istat).filter(([a]) => ZAYIF[a]).sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => ZAYIF[x[0]]), var_ = new Set(gor), o = [];
  const yer = [en[0], ['bir', 'iki'], en[1] || en[0], null, en[0]];
  for (let i = 0; i < 5; i++) {
    const hedef = puan + FARK[i], uy = k => liste.filter(b => !var_.has(b.no) && !o.includes(b) && (!k || k.includes(b.konu))).sort((a, b) => Math.abs(a.zor - hedef) - Math.abs(b.zor - hedef)).slice(0, 8);
    let l = uy(yer[i]).filter(b => Math.abs(b.zor - hedef) < 250); if (!l.length) l = uy(null); if (!l.length) { var_.clear(); l = uy(null); } o.push(l[Math.floor(rast() * l.length)]);
  }
  return o;
}
export const taktikPuan = (puan, zor, ok, n) => Math.round(Math.max(400, Math.min(2700, puan + (n < 30 ? 48 : 24) * ((ok ? 1 : 0) - 1 / (1 + 10 ** ((zor - puan) / 400))))));
// Beş soru bitince seri: dün de bitirdiysen uzar
export const seriYeni = (son, seri, bugun) => son && gunFarki(son, bugun) === 1 ? seri + 1 : 1;
export const bugunBitti = () => kayit.gun.g === gunAdi() && kayit.gun.s.length >= 5;
export const seriSimdi = () => { const s = kayit.gun.log.at(-1); return s && gunFarki(s[0], gunAdi()) <= 1 ? kayit.gun.seri : 0; };

const isaretler = (s, n) => e('ol.besli', { 'aria-label': `${s.filter(Boolean).length} doğru, ${s.length} soru soruldu` }, [0, 1, 2, 3, 4].map(i => e('li' + (i < s.length ? s[i] ? '.dogruKutu' : '.yanlisKutu' : i === n ? '.simdi' : ''), {}, i < s.length ? s[i] ? '✓' : '✗' : i + 1)));
export async function gunlukEkrani(O, fazla = false) {
  const S = t => soz(t, { yas: kayit.ayar.yas }), buKayit = kayit, G = kayit.gun; O.koy('ders', e('p.soluk', {}, 'Sorular getiriliyor.')); const n0 = O.nesil();
  let BULMACALAR; try { ({ BULMACALAR } = await import('./bulmacalar.js')); } catch { if (O.nesil() === n0) O.koy('ders', e('p', {}, 'Sorular açılamadı. Biraz sonra yeniden dene.'), dugme('Derslere dön', () => O.git('ders'))); return; }
  if (O.nesil() !== n0) return; const bugun = gunAdi(); if (!G.puan) G.puan = Math.max(500, Math.min(2200, kayit.puan));
  const bul = no => BULMACALAR.find(b => b.no === no);
  if (!fazla && (G.g !== bugun || !G.l.every(bul) || G.l.length !== 5)) { G.g = bugun; G.l = besSec(BULMACALAR, { puan: G.puan, istat: kayit.istat, gor: G.gor }).map(b => b.no); G.s = []; sakla(); }
  const l = fazla ? besSec(BULMACALAR, { puan: G.puan, istat: kayit.istat, gor: G.gor }) : G.l.map(bul), sonuc = fazla ? [] : G.s;
  if (sonuc.length >= 5) return ozet(O, S, sonuc, fazla, 0, false);
  const ust = e('div'), o = oda(O, { baslik: fazla ? 'Fazladan beş' : 'Günün beş sorusu', donus: 'Derslere dön', don: () => O.git('ders'), kunye: '', ust }), { tahta } = o; let ilk = true;
  while (sonuc.length < 5) {
    const no = sonuc.length, b = l[no], k = new Konum(b.fen), ben = -k.sira; ust.replaceChildren(isaretler(sonuc, no)); o.kun.textContent = `Soru ${no + 1}. Zorluğu ${b.zor}, taktik puanın ${G.puan}.`; o.alt.textContent = ''; o.islem.replaceChildren(); tahta.kur(k, ben < 0);
    const gorev = ben > 0 ? 'Beyazsın. En iyi hamleyi bul.' : 'Siyahsın. En iyi hamleyi bul.'; o.de(ilk ? `${S('gunBasla')} ${gorev}` : gorev, 'imali', gorev); ilk = false;
    await bekle(650); if (o.dur()) return; await tahta.oyna(k.bul(b.hamle[0])); if (o.dur()) return;
    let hata = 0, yardim = false, goster = false;
    for (let i = 1; i < b.hamle.length; i += 2) {
      for (;;) {
        if (goster) { await bekle(500); if (o.dur()) return; await tahta.oyna(k.bul(b.hamle[i])); break; }
        const c = await o.al([['İpucu', 'ipucu'], hata > 1 && ['Göster', 'goster']]); if (o.dur()) return;
        if (c.istek === 'ipucu') { yardim = true; o.de(KONU[b.konu][1], 'imali'); const h = k.bul(b.hamle[i]); if (hata) tahta.isaret('ipucu', nereden(h)); continue; }
        if (c.istek === 'goster') { goster = true; o.islem.replaceChildren(); continue; } if (c.h === undefined) continue;
        o.islem.replaceChildren(); const y = yaz(c.h); await tahta.oyna(c.h); if (o.dur()) return; const mat = k.bitti(); if (y === b.hamle[i] || mat?.kazanan === ben) { if (mat) i = b.hamle.length; break; }
        hata++; await bekle(350); if (o.dur()) return; tahta.geri(); const s = k.gecmis.at(-1); if (s) tahta.isaret('son', nereden(s.h), nereye(s.h)); o.de(S('gunYanlis'), IFADE.gunYanlis, 'Bu değil. Bir daha bak.');
      }
      if (o.dur()) return; if (b.hamle[i + 1]) { await bekle(300); if (o.dur()) return; await tahta.oyna(k.bul(b.hamle[i + 1])); if (o.dur()) return; }
    }
    if (kayit !== buKayit) return; const ok = !hata && !yardim; sonuc.push(ok ? 1 : 0); G.puan = taktikPuan(G.puan, b.zor, ok, G.n++); G.gor.push(b.no); G.gor = G.gor.slice(-1200); const t = G.t[b.konu] ||= [0, 0]; t[0] += ok ? 1 : 0; t[1]++;
    let odul = 0, seri = false; if (!fazla && sonuc.length === 5) { const d = sonuc.filter(Boolean).length; G.seri = seriYeni(G.log.at(-1)?.[0], G.seri, bugun); G.enSeri = Math.max(G.enSeri, G.seri); seri = G.seri % 7 === 0; G.log.push([bugun, d]); G.log = G.log.slice(-90); odul = para(d * 10 + (seri ? 50 : 0), 'Günün soruları'); }
    sakla(); O.serit(); ust.replaceChildren(isaretler(sonuc, -1)); o.alt.textContent = `Konu: ${KONU[b.konu][0]}. Taktik puanın ${G.puan}.`; o.de((ok ? S('gunDogru') + ' ' : '') + KONU[b.konu][2], ok ? 'gulen' : 'ciddi', KONU[b.konu][2]);
    await o.sor([[sonuc.length < 5 ? 'Sıradaki' : 'Sonuca bak', 1, 'ana']]); if (o.dur()) return; if (sonuc.length === 5) return ozet(O, S, sonuc, fazla, odul, seri);
  }
}
function ozet(O, S, s, fazla, odul, seri) {
  const G = kayit.gun, d = s.filter(Boolean).length, tur = seri ? 'gunSeri' : !odul && !fazla && d ? 'gunTekrar' : d === 5 ? 'gunTam' : d >= 3 ? 'gunIyi' : 'gunKotu', kon = Object.entries(G.t).filter(([a, x]) => KONU[a] && x[1] >= 3).map(([a, x]) => [KONU[a][0], x[0] / x[1], x]).sort((a, b) => a[1] - b[1]);
  O.koy('ders', e('header.bas', {}, e('h1', {}, fazla ? 'Fazladan beş' : 'Günün beş sorusu'), dugme('Derslere dön', () => O.git('ders'), 'ana')), O.ece(tur), e('section', {}, isaretler(s, -1), e('p', {}, `${d} doğru. Taktik puanın ${G.puan}.${odul ? ` Kazancın ${tl(odul)}.` : ''}`), e('p.soluk', {}, `İpucusuz ve ilk denemede bulduğun soru doğru sayılır. ${G.seri > 1 ? `${G.seri} gündür aralıksız geliyorsun, en uzunu ${G.enSeri}. ` : ''}Taktik puanı Elo değildir, yalnız soruların zorluğunu ayarlar.`)),
    kon.length > 1 && e('section', {}, e('h2', {}, 'Konulara göre'), kon.slice(0, 3).map(([a, , x]) => e('p', {}, `${a}: ${x[1]} soruda ${x[0]} doğru`)), e('p.soluk', {}, 'En çok zorlandıkların üstte.')), e('div.sira', {}, dugme('Beş tane daha', () => gunlukEkrani(O, true))));
}
