// Maç masası: Ece ile çalışma, seviye oyunu ve turnuva oyunu aynı masada döner.
import { Konum, yaz, nereden, nereye, tasAdi, P } from './kurallar.js';
import { Tahta, bekle } from './tahta.js'; import { incele } from './incele.js'; import { ustunluk } from './grafik.js'; import { yigin } from './yigin.js'; import { gezinti, yanMasalar } from './gezinti.js'; import { oynat, tart } from './beyin.js'; import { kayipYuzde, anlik } from './seviye.js';
import { neden, takas, hamleSoz } from './neden.js'; import { kitapHamlesi, acilisAdi } from './acilis.js'; import { soz, IFADE } from './ece.js';
import { kayit, sakla, para, eceye, arsiv } from './kayit.js'; import { e, dugme, dinle, saatYaz, pencere, tl } from './arac.js'; import { yuz, tisort } from './yuz.js'; import { TISORT_SOZ } from './hikaye.js'; import { saatSesi, oku as seslendir } from './ses.js'; import { rakip } from './rakipler.js'; import { IDDIA, iddiaBak } from './iddia.js'; import { gecmisi, selam } from './ezeli.js'; import { TEMPO, turnuva, benimMac } from './turnuva.js';

export const GERI_BEDEL = 10, IPUCU_BEDEL = 5;
const hediye = () => ({ cerceve: kayit.esya.includes('cerceve'), atki: kayit.esya.includes('atki') });
export const eceYuz = ifade => yuz('ece', ifade, hediye());
const S = tur => soz(tur, { yas: kayit.ayar.yas });

// İpucu: önce söz, sonra taş, sonra hamle
function ipucuSoz(k, iyi, puan) {
  const m = nereye(iyi), n = nereden(iyi), t = Math.abs(k.t[n]); if (puan > 25000) return 'Şaha giden bir yol var. Şah çeken hamleleri tek tek dene.';
  k.oyna(iyi); const sah = k.sahta(); k.geri(); if (k.t[m] && takas(k, m) > 0) return 'Rakibin bir taşı bedava ya da ucuz duruyor. Alabileceklerini say.';
  if (sah) return 'Şah çekmek burada işe yarıyor.'; k.sira = -k.sira; const teh = takas(k, n); k.sira = -k.sira; if (teh > 0) return `Tehdit altında bir taşın var. ${tasAdi(t)[0].toLocaleUpperCase('tr') + tasAdi(t).slice(1)} sana bakıyor.`;
  if (k.no < 12 && t > P && t < 5) return 'Evde bekleyen bir taşı oyuna çağır.'; if (t === P) return 'Bir piyon hamlesi yer kazandırıyor.'; return 'En az çalışan taşını bul, ona daha iyi bir kare ara.';
}

export function macMasasi(kok, { son, cik }) {
  const m = kayit.mac, konum = new Konum(); for (const y of m.hamleler) konum.oyna(konum.bul(y));
  const egitim = m.tur === 'ece', turnuvada = m.tur === 'turnuva', tr = turnuvada && turnuva(kayit.turnuva.id), rk = turnuvada ? rakip(benimMac(kayit.turnuva).rakip.id) : m.tur === 'serbest' ? rakip(m.rakip) : null, tempo = turnuvada ? tr.tempo : m.tempo;
  let canli = true, iptal = null, istek = '', aktif = 0, sonAn = performance.now(), seri = 0, telafi = false, adSon = '', uzunZ = 0, sonPuan = [], uyari = false, onceki = null;
  const portre = e('div.portre'), balon = e('p.balon', { role: 'log', 'aria-live': 'polite' }), saatR = e('span.saat'), saatB = e('span.saat'), el = e('span.el'), islem = e('div.islem'), liste = e('ol.hamleler', { tabindex: 0, 'aria-label': 'Hamleler' });
  const iddiaYazi = e('p.iddia', { hidden: !m.iddia }); const kutu = e('div#tahta', { role: 'group', 'aria-label': 'Satranç tahtası' }); kutu.dataset.tahta = kayit.tahta; const tahta = new Tahta(kutu); tahta.takim = kayit.takim;
  // Rakibin aldıkları onun yanında, senin aldıkların senin önünde yığılır
  const onun = yigin(m.ben, kayit.takim), benim = yigin(-m.ben, kayit.takim), yiginlar = k => { onun.kur(k); benim.kur(k); };
  const de = (metin, ifade = 'ciddi', ek = '') => { portre.replaceChildren(rk ? yuz(rk) : eceYuz(ifade)); balon.replaceChildren(metin, ek ? e('strong', {}, ' ' + ek) : ''); seslendir(metin + ' ' + ek); };
  const ece = (tur, ek) => de(S(tur), IFADE[tur], ek);
  kok.replaceChildren(e('div.mac', {},
    e('div.ust', {}, portre, e('div.soz', {}, e('div.isim', {}, e('b', {}, rk ? rk.ad : 'Ece'), e('span', {}, rk ? `${m.guc}` : m.tur === 'seviye' ? 'seviye oyunu' : `~${Math.round(m.guc)} gücünde oynuyor`), m.sure && saatR), balon, e('div.sozAlt', {}, dinle(() => balon.textContent), onun.kutu))),
    e('div.masa', {}, kutu), e('div.alt', {}, benim.kutu, e('div.isim', {}, m.tur !== 'seviye' && kayit.tisort && tisort(kayit.tisort.no), e('b', {}, 'Sen'), egitim ? el : e('span', {}, turnuvada ? `${tr.ad}, tur ${kayit.turnuva.tur + 1}` : m.tur === 'serbest' ? 'Puanlı oyun' : ''), m.sure && saatB), islem, iddiaYazi, liste)));
  tahta.kur(konum, m.ben < 0); tahta.dedi = null;
  const sonIsaret = () => { const g = konum.gecmis.at(-1); if (g) tahta.isaret('son', nereden(g.h), nereye(g.h)); }; sonIsaret();
  const listele = () => { const k = new Konum(), o = []; m.hamleler.forEach((y, i) => { const h = k.bul(y), s = k.soyle(h); if (i % 2) o.at(-1).append(' ' + s); else o.push(e('li', {}, s)); k.oyna(h); }); yiginlar(konum); iddiaYaz(); liste.replaceChildren(...o); liste.scrollLeft = liste.scrollWidth; };
  const iddiaYaz = () => { if (!m.iddia) return; const s = iddiaBak(m.iddia, m.hamleler, m.ben, { geri: m.geri }); iddiaYazi.textContent = `İddia: ${IDDIA[m.iddia].kisa}.${s === 1 ? ' Tuttu.' : s === 0 ? ' Bozuldu.' : ''}`; iddiaYazi.classList.toggle('bozuk', s === 0); };
  const elYaz = () => { el.textContent = m.kayip.length > 3 ? `bu oyunda elin ~${anlik(m.kayip, kayit.puan)}` : 'elin ölçülüyor'; };
  listele(); elYaz();

  // Kalk, dolaş: hamlenden sonra salona çıkılır, rakip oynayınca masaya dönülür. Yıldırımda buna vakit yok.
  let gez = null, kalkacak = false, donus = 0; const gezer = m.sure && tempo !== 'yildirim';
  const kalk = () => { kalkacak = false; dugmeler(); if (gez || !canli) return; gez = gezinti({ masalar: yanMasalar(turnuvada ? kayit.turnuva : null, rk.id), bilgi: turnuvada ? tr.bilgi : [], kus: !!kayit.kus, takim: kayit.takim, tahtaAdi: kayit.tahta, kapaninca: () => { gez = null; donus = performance.now(); } }); ciz(); };

  // Saat
  const ciz = () => { if (!m.sure) return; saatB.textContent = saatYaz(m.sure[0]); saatR.textContent = saatYaz(m.sure[1]); saatB.classList.toggle('isler', aktif === 1); saatR.classList.toggle('isler', aktif === 2); saatB.classList.toggle('az', m.sure[0] < 30000); gez?.saat(`Rakip düşünüyor, saati ${saatYaz(m.sure[1])}. Seninki duruyor: ${saatYaz(m.sure[0])}.`); };
  const zaman = setInterval(() => { const s = performance.now(), g = s - sonAn; sonAn = s; if (!m.sure || !aktif || document.hidden || g > 3000) return; m.sure[aktif - 1] = Math.max(0, m.sure[aktif - 1] - g); if (aktif === 1 && m.sure[0] < 30000 && !uyari) { uyari = true; saatSesi(); } if (!m.sure[aktif - 1]) { istek = aktif === 1 ? 'suremBitti' : 'suresiBitti'; aktif = 0; iptal?.abort(); } ciz(); }, 200);
  const say = kim => { sonAn = performance.now(); aktif = kim; ciz(); }; ciz();

  const bitir = (sonuc, nd) => { if (!canli) return; kapat(); kayit.mac = null; son({ mac: m, sonuc, neden: nd, konum, tahta, kok }); };
  function kapat() { canli = false; gez?.kapat(); clearInterval(zaman); clearTimeout(uzunZ); iptal?.abort(); sakla(); globalThis.speechSynthesis?.cancel?.(); }

  const dugmeler = () => {
    const l = []; const bedel = m.geri ? Math.min(GERI_BEDEL, kayit.para) : 0;
    if (egitim) { l.push(dugme(bedel ? `Geri al · ${tl(bedel)}` : 'Geri al', () => { istek = 'geri'; iptal?.abort(); }, '', { disabled: m.hamleler.length < 2 }), dugme('İncele', () => { istek = 'incele'; iptal?.abort(); }, '', { disabled: !m.hamleler.length }), dugme('İpucu · ' + tl(Math.min(IPUCU_BEDEL, kayit.para)), () => ipucuVer())); }
    if (m.tur !== 'seviye') l.push(dugme('Berabere', async () => { istek = 'berabere'; iptal?.abort(); }, '', { disabled: m.hamleler.length < 30 }));
    l.push(dugme('Bırak', async () => { if (await pencere({ baslik: 'Oyunu bırakıyor musun?', ic: e('p', {}, turnuvada ? 'Bu tur kaybedilmiş sayılır.' : 'Ece bunu bir yere yazacak.'), dugmeler: [['Devam et', false, true], ['Bırak', true]] }) && canli) { istek = 'birak'; iptal?.abort(); } }), dugme(m.sure ? 'Ara ver' : 'Masadan kalk', () => { kapat(); cik(); }, '', { 'data-hep': 1, title: 'Oyun kaydedilir, sonra kaldığın yerden sürer' }));
    if (gezer) l.unshift(dugme(kalkacak ? 'Hamleni yap, kalkacaksın' : 'Kalk, dolaş', () => { if (konum.sira !== m.ben) return kalk(); kalkacak = !kalkacak; dugmeler(); }, '', { 'data-hep': 1, 'aria-pressed': String(kalkacak) }));
    if (konum.sira !== m.ben) l.forEach(x => { x.disabled = !x.dataset.hep; });
    islem.replaceChildren(...l);
  };
  let ipucuKat = 0, bakis = null;
  async function ipucuVer() {
    if (!bakis || konum.sira !== m.ben) return; const b = await bakis; if (!canli || !b?.iyi) return; const h = konum.bul(b.iyi); if (!h) return;
    const o = ipucuKat < 3 ? para(-IPUCU_BEDEL, 'İpucu') : 0; eceye(o); m.ipucu++; ipucuKat++; dugmeler(); sakla();
    if (ipucuKat === 1) de(S('ipucu'), 'imali', ipucuSoz(konum, h, b.puan)); else if (ipucuKat === 2) { de('Şu taş. Nereye gideceğini sen bul.', 'imali'); tahta.temiz('ipucu'); tahta.isaret('ipucu', nereden(h)); } else { de(`Tamam, ben söyleyeyim: ${hamleSoz(konum, h)}.`, 'bikkin'); tahta.oklar([[nereden(h), nereye(h)]], 'mavi'); }
  }
  const geriAl = async n => { tahta.geri(n); m.hamleler.length -= n; sonIsaret(); listele(); sakla(); };
  const geriOde = () => { if (m.geri) eceye(para(-GERI_BEDEL, 'Hata kumbarası')); m.geri++; };

  // Çalışmada oynanan hamleyi tartar. true: hamle kaldı, false: geri alındı.
  async function yorumla(h, once) {
    const y = yaz(h);
    konum.geri(); const onceK = new Konum(konum.fen()); onceK.gecmis = konum.gecmis.slice(); const sozH = onceK.soyle(h); konum.oyna(h);
    let sonra = await tart(undefined, m.hamleler, { dugum: 60000 }); if (!canli) return true;
    const olc = () => y === once.iyi ? 0 : kayipYuzde(once.puan, -sonra.puan); let kayip = olc(); if (kayip >= 8) { sonra = await tart(undefined, m.hamleler, { dugum: 200000, sure: 1500 }); if (!canli) return true; kayip = olc(); } // kızmadan önce bir daha bak
    const p = -sonra.puan; if (!telafi && Math.abs(once.puan) < 900) m.kayip.push(Math.round(kayip * 10) / 10); telafi = false; elYaz();
    const esik = kayit.puan < 800 ? 13 : kayit.puan < 1300 ? 10 : 8;
    if (kayip >= esik && once.iyi) {
      seri = 0; const iyi = onceK.bul(once.iyi), c = sonra.iyi ? konum.bul(sonra.iyi) : 0, n = neden(onceK, { h, iyi, c, en: once.puan, p });
      kayit.hatalar.push({ fen: onceK.fen(), oynanan: y, iyi: once.iyi, tema: n.tema, metin: n.metin, cozuldu: 0 }); if (kayit.hatalar.length > 60) kayit.hatalar.shift(); kayit.istat[n.tema] = (kayit.istat[n.tema] || 0) + 1; sakla();
      de(S(n.tema), IFADE[n.tema], n.metin); tahta.oklar(n.oklar);
      const sec = await new Promise(r => { sorVazgec = () => r('kapandi'); const bedel = m.geri ? Math.min(GERI_BEDEL, kayit.para) : 0;
        const ciz = bak => islem.replaceChildren(...[dugme(bedel ? `Geri al · ${tl(bedel)}` : 'Geri al', () => r('geri'), 'ana'), bak && dugme('Doğrusu neydi?', () => { balon.replaceChildren(`${onceK.soyle(iyi)} oynamak vardı: ${hamleSoz(onceK, iyi)}. Senin hamlen ${sozH}.`); tahta.oklar([[nereden(iyi), nereye(iyi)]], 'mavi'); ciz(false); }), dugme('Böyle kalsın', () => r('kalsin'))].filter(Boolean).map(b => (b.classList.add('buyuk'), b))); ciz(true); });
      if (!canli) return true;
      if (sec === 'geri') { geriOde(); telafi = true; await geriAl(1); de(S('geri'), 'imali'); return false; }
      tahta.oklar(); de(S('kalsin'), 'ciddi'); await bekle(500); return true;
    }
    if (kayip < 2 && m.hamleler.length > 10) {
      seri++; const geriAlis = konum.gecmis.at(-2)?.al && nereye(konum.gecmis.at(-2).h) === nereye(h), feda = Math.abs(konum.t[nereye(h)]) > P && takas(konum, nereye(h)) >= 2 && p > -50 && y === once.iyi;
      if (feda || (onceki !== null && once.puan - onceki > 150 && y === once.iyi && !geriAlis)) ece(feda ? 'harika' : Math.random() < .5 ? 'iyi' : 'harika'); else if (seri === 4) ece('seri'); else if (y === once.iyi && !geriAlis && Math.random() < .22) ece('iyi');
    } else if (kayip >= 5) seri = 0;
    onceki = p; return true;
  }
  let sorVazgec = null;

  async function rakipOynar() {
    say(2); const t0 = performance.now(), guc = m.guc, sever = rk ? rk.sever : ['İtalyan', 'İspanyol', 'Vezir Gambiti', 'Sicilya', 'Fransız']; let y = Math.random() < (guc < 700 ? .6 : .95) ? kitapHamlesi(m.hamleler, sever) : null;
    let r = null; if (!y || !konum.bul(y)) { r = await oynat(undefined, m.hamleler, { guc, tarz: rk ? rk.tarz : null }); y = r.hamle; sonPuan.push(r.puan); }
    const ar = !m.sure ? [450, 1100] : tempo === 'klasik' ? [1200, 6500] : tempo === 'hizli' ? [800, 3800] : [400, 1700]; const olagan = r ? ar[0] + Math.random() * (ar[1] - ar[0]) : ar[0];
    // Sen salondayken rakip de acele etmez; ama saatinin onda birinden fazlasını harcamaz
    const uzun = Math.min((m.sure?.[1] || 0) * .1, tempo === 'klasik' ? 18000 + Math.random() * 20000 : 9000 + Math.random() * 11000);
    while (canli && istek !== 'suresiBitti') { const s = performance.now() - t0, hedef = gez ? Math.max(olagan, uzun) : Math.max(olagan, donus > t0 ? donus - t0 + 700 : 0); if (s >= hedef) break; await bekle(Math.min(150, hedef - s)); } if (!canli) return;
    const salondaydi = !!gez; gez?.kapat();
    if (istek === 'suresiBitti') return bitir(1, 'sure');
    if (rk && guc >= 1200 && m.hamleler.length > 40 && sonPuan.length > 2 && sonPuan.slice(-3).every(p => p < -900)) return bitir(1, 'birakti');
    if (m.sure) m.sure[1] += m.ek; aktif = 0; const h = konum.bul(y); await tahta.oyna(h); m.hamleler.push(y); listele(); sakla(); if (salondaydi) de('Oynadım. Saat sende.');
    const ad = m.hamleler.length <= 12 ? acilisAdi(m.hamleler) : ''; if (egitim && ad && ad !== adSon && m.hamleler.length >= 4 && !/Piyonu|^Réti|^İngiliz Açılışı/.test(ad)) { adSon = ad; de(`Bunun adı var: ${ad}. Ezberleme, tanı yeter.`, 'ciddi'); }
  }

  (async () => {
    dugmeler(); if (!m.hamleler.length) { if (rk) de(kayit.tisort && rk.id !== 'koray' && Math.random() < (gecmisi(arsiv, rk.ad).son ? .15 : .4) ? TISORT_SOZ[Math.floor(Math.random() * TISORT_SOZ.length)].replace('{no}', kayit.tisort.no) : rk.id !== 'koray' && selam(gecmisi(arsiv, rk.ad)) || rk.selam); else if (egitim) ece(m.ben > 0 ? 'baslaBeyaz' : 'baslaSiyah'); else de('Ben karışmayacağım, yalnız bakacağım. Bildiğin gibi oyna. Bilmediğin gibi de olur.', 'ciddi'); } else de(rk ? 'Kaldığın yerden. Saatler yeniden işliyor.' : 'Nerede kalmıştık? Ben biliyorum, sen hatırla.', 'imali');
    while (canli) {
      const b = konum.bitti(); if (b) { await bekle(500); return bitir(b.kazanan === 0 ? .5 : b.kazanan === m.ben ? 1 : 0, b.tur); }
      if (konum.sira !== m.ben) { dugmeler(); if (kalkacak) kalk(); await rakipOynar(); continue; }
      say(1); ipucuKat = 0; dugmeler(); bakis = egitim ? tart(undefined, m.hamleler, { dugum: 60000 }) : null; iptal = new AbortController(); istek = '';
      clearTimeout(uzunZ); if (egitim) uzunZ = setTimeout(() => canli && !document.hidden && ece('uzun'), 120000);
      const h = await tahta.iste({ sinyal: iptal.signal }); clearTimeout(uzunZ); if (!canli) return;
      if (h === null) {
        if (istek === 'geri' && m.hamleler.length > 1) { geriOde(); telafi = true; await geriAl(2); ece('geri'); }
        else if (istek === 'incele') { // yalnız süresiz çalışma oyununda; saatli oyunda ve turnuvada düğmesi hiç çıkmaz
          tahta.oklar(); const cb = ustunluk(m.ben), mk = kutu.parentNode; mk.classList.add('cubuklu'); mk.prepend(cb.kutu); const s = await incele({ ustun: p => cb.kur(p), gor: yiginlar, tahta, islem, soyle: (x, ara) => { portre.replaceChildren(eceYuz('ciddi')); balon.replaceChildren(x); if (!ara) seslendir(x); }, hamleler: m.hamleler, ben: m.ben, don: 'Oyuna dön', rakipAd: 'Ece', canli: () => canli }); if (!s || !canli) return; cb.kutu.remove(); mk.classList.remove('cubuklu'); yiginlar(konum);
          tahta.kur(konum, m.ben < 0); sonIsaret(); if (s.buradan) { geriOde(); telafi = true; onceki = null; await geriAl(m.hamleler.length - s.yer); ece('geri'); } else de('Döndük. Sıra sende.', 'ciddi');
        }
        else if (istek === 'birak') return bitir(0, 'biraktin');
        else if (istek === 'suremBitti') return bitir(konum.t.some(x => Math.abs(x) !== 6 && x * m.ben < 0) ? 0 : .5, 'sure');
        else if (istek === 'berabere') { const t = await tart(undefined, m.hamleler, { dugum: 60000 }); if (!canli) return; if (t.puan > -40) return bitir(.5, 'anlasma'); de(rk ? 'Rakibin başını iki yana salladı.' : 'Hayır. Ben buradan bir şey çıkarırım.', 'imali'); }
        continue;
      }
      aktif = 0; if (m.sure) m.sure[0] += m.ek; islem.querySelectorAll('button').forEach(x => { x.disabled = true; }); const once = bakis; await tahta.oyna(h); m.hamleler.push(yaz(h)); listele(); sakla();
      if (egitim) await yorumla(h, await once);
    }
  })().catch(x => { console.error(x); if (canli) de('Taşlar karıştı. Oyundan çıkıp dönersen kaldığın yerden sürer.', 'saskin'); });
  return { kapat: () => { sorVazgec?.(); kapat(); } };
}
export function yeniMac({ tur, ben, guc, tempo, rakip = '', iddia = '' }) { const t = tempo && TEMPO[tempo]; kayit.mac = { tur, ben, hamleler: [], guc, rakip, tempo: tempo || '', sure: t ? [t.dk * 60000, t.dk * 60000] : null, ek: t ? t.ek * 1000 : 0, geri: 0, ipucu: 0, kayip: [], iddia }; sakla(); }
