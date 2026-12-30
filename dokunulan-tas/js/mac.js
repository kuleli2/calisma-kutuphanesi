// Bir bölümün uzun oyunu: gerçek oyunu izle, söz al, devral, bitir.
import { Konum, yaz, nereden, nereye, tasAdi } from './kurallar.js'; import { zorla } from './motor.js'; import { bekle } from './tahta.js'; import { yazSatir, sec, dugmeler, dugmeSil } from './anlati.js'; import { kayit, sakla } from './kayit.js';
let isci, sayac = 0; const bekleyen = new Map();
export function sor(is, konum, a) {
  if (!isci) { isci = new Worker(new URL('./isci.js', import.meta.url), { type: 'module' }); isci.onmessage = ({ data }) => { bekleyen.get(data.no)?.[0](data.c); bekleyen.delete(data.no); }; isci.onerror = () => { for (const [, r] of bekleyen.values()) r(new Error('motor')); bekleyen.clear(); isci = null; }; }
  return new Promise((r, x) => { bekleyen.set(++sayac, [r, x]); isci.postMessage({ no: sayac, is, konum, ...a }); });
}
const birinden = l => l[Math.floor(Math.random() * l.length)];
// Direnmek hamle sayısıyla değil, hamlelerin niteliğiyle ölçülür.
export const direndiMi = l => l.length >= 8 && l.reduce((a, x) => a + Math.min(300, x.k), 0) / l.length <= 70;

export async function mac(tahta, t, durum) {
  const ben = t.ben, eski = kayit.mac?.ad === t.ad ? kayit.mac : null;
  const m = eski || { ad: t.ad, hamleler: [], hak: t.hak ?? 3, guven: 1, fisilti: t.fisilti ?? 1, oturdu: !!t.oturdu, yolda: t.hamleler.length > 0, kayip: [] };
  const k = new Konum(t.fen, t.kural), konum = () => ({ fen: t.fen, kural: t.kural, hamleler: m.hamleler });
  for (const y of m.hamleler) { const h = k.bul(y); if (!h) { kayit.mac = null; sakla(); return mac(tahta, t, durum); } k.oyna(h); }
  tahta.kur(k, ben < 0); tahta.kutu.classList.toggle('gizli', !!t.kapali); const kaydet = () => { kayit.mac = m; sakla(); };
  const goster = () => durum(m.oturdu ? { fisilti: m.fisilti + kayit.tavsiye.length } : { hak: m.hak, guven: m.guven });
  let alinan = m.hamleler.length ? new Konum(t.fen, t.kural).t.filter(x => x * ben < 0).length - k.t.filter(x => x * ben < 0).length : 0;
  const oynat = async h => { const s = k.soyle(h), al = k.sira === ben && k.t[nereye(h)]; m.hamleler.push(yaz(h)); await tahta.oyna(h); durum({ hamle: s, sira: k.sira }); kaydet(); if (al && t.aldi) { const y = t.aldi(Math.abs(al), ++alinan); if (y) yazSatir(y); } };
  const bitir = sonuc => { tahta.kutu.classList.remove('gizli'); kayit.mac = null; sakla(); dugmeSil(); tahta.temiz('niyet'); durum(null); const kir = [...m.kayip].sort((a, b) => b.k - a.k)[0]; return { sonuc, hamle: m.kayip.length, kirilma: kir && { fen: t.fen, kural: t.kural, once: m.hamleler.slice(0, kir.n), oynanan: m.hamleler[kir.n], iyi: kir.iyi } }; };
  const otur = async s => { m.oturdu = true; m.yolda = false; for (const x of s) yazSatir(x); kaydet(); goster(); await bekle(300); };
  const soyle = l => l && yazSatir(birinden(l));
  if (eski) yazSatir(t.metin.donus || 'Kaldığın yerdesin.'); goster();
  let zayif = 0, esit = 0, oneri = -9, araSay = -1, kesif = t.kesif || 0;
  // Zarf: karşı hamle kapalı gelir. Mührü açan görür, isterse değiştirir; fazla kötüsü geri çevrilir.
  const zarfAc = async y => {
    yazSatir(birinden(t.zarf.gelen)); if (await sec([{ ad: 'Onun mührünü aç', kapali: !m.hak }, { ad: 'Zarfı götür', ana: true }])) return y;
    m.hak--; kaydet(); goster(); const h = k.bul(y); tahta.temiz('niyet'); tahta.isaret('niyet', nereden(h), nereye(h)); durum({ niyet: k.soyle(h) }); yazSatir(birinden(t.zarf.acik));
    if (await sec([{ ad: 'Hamleyi değiştir' }, { ad: 'Yeniden mühürle', ana: true }])) { tahta.temiz('niyet'); return y; }
    yazSatir(t.zarf.degistir); const iptal = new AbortController(); dugmeler([{ ad: 'Vazgeç', is: () => iptal.abort() }]); const s = await tahta.iste({ sinyal: iptal.signal }); dugmeSil(); tahta.temiz('niyet');
    if (s === null || s === h) return y; durum({ dusunuyor: true }); const r = await sor('tart', konum(), { sure: 450, sor: [yaz(s), y] }); durum({ dusunuyor: false });
    if (r.p[1] - r.p[0] > 160) { m.guven = Math.max(0, m.guven - 1); goster(); yazSatir(t.zarf.yakalandi); return y; } yazSatir(t.zarf.gecti); return yaz(s);
  };
  // Ateş arası: her birkaç hamlede oyun kesilir; dönünce devrilen bir taşın yeri sorulur
  const araVer = async () => {
    const i = m.kayip.length / t.ara.her - 1; tahta.temiz(); for (const x of t.ara.metin[i % t.ara.metin.length]) { yazSatir(x); await sec(['Devam']); }
    const aday = [...k.t.keys()].filter(q => k.t[q] * ben > 1 && k.t[q] * ben < 6), kare = birinden(aday); if (kare === undefined) return; const d = tahta.tas.get(kare); d.classList.add('devrik');
    yazSatir(t.ara.soru(tasAdi(k.t[kare]))); const s = await new Promise(c => { tahta.dokun = c; }); tahta.dokun = null; d.classList.remove('devrik'); tahta.isaret('son', kare);
    if (s === kare) { if (m.fisilti < 3) m.fisilti++; yazSatir(t.ara.dogru); } else yazSatir(t.ara.yanlis); kaydet(); goster();
  };

  for (;;) {
    // Uzayan oyunu hikâye keser; üstünlük kimdeyse o kazanır
    if (t.sinir && m.oturdu && m.kayip.length >= t.sinir && k.sira === ben && !k.bitti()) { const p = (await sor('oyna', konum(), { sure: 500 })).puan; yazSatir(t.metin.sinir); return bitir(p > 150 ? 'kazandi' : p > -150 ? 'berabere' : direndiMi(m.kayip) ? 'direndi' : 'cabuk'); }
    const b = k.bitti(); if (b) { if (!m.oturdu && !b.kazanan) return bitir('berabere'); return bitir(!b.kazanan ? 'berabere' : b.kazanan === ben ? 'kazandi' : direndiMi(m.kayip) ? 'direndi' : 'cabuk'); }
    const n = m.hamleler.length, yazili = m.yolda ? t.hamleler[n] : null;
    if (k.sira !== ben) {
      let y = yazili; if (y) await bekle(550);
      else {
        dugmeSil(); durum({ dusunuyor: true }); const bas = performance.now(), r = await sor('oyna', konum(), { sure: t.sure || 900, ...zorla(t.rakip, kayit.ayar.zorluk) }); await bekle(Math.max(0, 700 - (performance.now() - bas))); durum({ dusunuyor: false }); y = r.hamle;
        zayif = r.puan < (t.pes || -600) ? zayif + 1 : 0; esit = Math.abs(r.puan) < 30 ? esit + 1 : 0;
        if (m.oturdu && zayif >= 3) return bitir('kazandi');
        if (m.oturdu && esit >= 7 && m.kayip.length >= 16 && m.kayip.length - oneri > 10) { oneri = m.kayip.length; yazSatir(t.metin.oneri); if (await sec(['Kabul et', 'Oynamaya devam']) === 0) return bitir('berabere'); }
      }
      if (t.zarf && !m.oturdu && !yazili) y = await zarfAc(y); await oynat(k.bul(y)); if (yazili) for (const s of t.araSoz?.[n] || []) yazSatir(s); continue;
    }
    if (m.oturdu) {
      if (t.ara && m.kayip.length && m.kayip.length % t.ara.her === 0 && araSay !== m.kayip.length) { araSay = m.kayip.length; await araVer(); }
      const iptal = new AbortController(); let karar = null;
      const cik = v => { karar = v; iptal.abort(); };
      const dug = () => dugmeler([
        { ad: 'Fısıltı', kapali: m.fisilti + kayit.tavsiye.length < 1, is: async e => { e.target.disabled = true; const r = await sor('oyna', konum(), { sure: 900 }); if (karar || iptal.signal.aborted || n !== m.hamleler.length) return; if (m.fisilti) m.fisilti--; else kayit.tavsiye.pop(); kaydet(); goster(); tahta.temiz('ipucu'); tahta.isaret('ipucu', nereden(k.bul(r.hamle))); yazSatir(t.metin.fisilti); dug(); } },
        ...(t.kesif ? [{ ad: `Keşif ${kesif}`, kapali: !kesif || k.sahta(), is: async e => { e.target.disabled = true; const f = k.fen().split(' '); f[1] = ben > 0 ? 'b' : 'w'; f[3] = '-'; const q = new Konum(f.join(' '), t.kural), r = await sor('oyna', { fen: f.join(' '), kural: t.kural, hamleler: [] }, { sure: 700 }); if (karar || iptal.signal.aborted || n !== m.hamleler.length || !r) return; kesif--; const h = q.bul(r.hamle); tahta.temiz('niyet'); tahta.isaret('niyet', nereden(h), nereye(h)); yazSatir(t.metin.kesif(q.soyle(h))); dug(); } }] : []),
        ...(t.gizlenir ? [{ ad: tahta.kutu.classList.contains('gizli') ? 'Bak' : 'Gözünü kapat', is: () => { tahta.kutu.classList.toggle('gizli'); dug(); } }] : []),
        { ad: 'Beraberlik öner', is: () => cik('oneri') }, { ad: 'Masadan kalk', is: () => cik('kalk') }]);
      dug(); const h = await tahta.iste({ kilitli: kayit.ayar.dokunma, sinyal: iptal.signal });
      if (h === null) {
        if (karar === 'oneri') { if (m.kayip.length >= 10 && esit >= 2) return bitir('berabere'); yazSatir(m.kayip.length < 10 ? t.metin.erken : t.metin.olmaz); continue; }
        const s = await sec([{ ad: 'Vazgeç, oyna' }, { ad: 'Şahını yatır' }, { ad: 'Çık git' }]); if (!s) continue; return bitir(s === 2 ? 'terk' : direndiMi(m.kayip) ? 'direndi' : 'cabuk');
      }
      iptal.abort(); dugmeSil(); const once = konum(), y = yaz(h); once.hamleler = [...m.hamleler]; await oynat(h);
      if (!k.bitti()) { durum({ dusunuyor: true }); const r = await sor('tart', once, { sure: 220, sor: [y] }); m.kayip.push({ k: Math.max(0, Math.min(900, r.en - r.p[0])), n, iyi: r.iyi }); kaydet(); }
      continue;
    }
    if (m.yolda && n >= t.hamleler.length) { m.yolda = false; if (t.birak) { for (const s of t.birak.once) yazSatir(s); await sec([{ ad: t.birak.ad, ana: true }]); } await otur(t.metin.bikti); continue; }
    if (t.seyirci && yazili) { await bekle(450); await oynat(k.bul(yazili)); for (const s of t.araSoz?.[n] || []) yazSatir(s); continue; }
    // Usta bir hamleye uzanıyor
    const kritik = yazili && t.kritik?.[n]; let niyet = kritik?.niyet || yazili;
    if (!niyet) { durum({ dusunuyor: true }); niyet = (await sor('oyna', konum(), { sure: 350, tarz: t.usta })).hamle; durum({ dusunuyor: false }); }
    if (kritik) for (const s of kritik.once) yazSatir(s);
    const nh = k.bul(niyet); tahta.temiz('niyet'); tahta.isaret('niyet', nereden(nh), nereye(nh)); durum({ niyet: k.soyle(nh) });
    const c = await sec([{ ad: t.dugme?.[0] || 'Sus ve izle' }, { ad: t.dugme?.[1] || '“Durun!”', ana: true, kapali: !m.hak }]);
    let oynanacak = nh;
    if (c === 1) {
      m.hak--; goster(); yazSatir(birinden(t.metin.sor)); tahta.temiz('niyet');
      const iptal = new AbortController(); dugmeler([{ ad: 'Vazgeç', is: () => iptal.abort() }]);
      const h = await tahta.iste({ kilitli: kayit.ayar.dokunma, sinyal: iptal.signal }); dugmeSil();
      if (h === null || h === nh) { m.guven = Math.max(0, m.guven - 1); soyle(h === null ? t.metin.vazgec : t.metin.ayni); }
      else {
        durum({ dusunuyor: true }); const r = await sor('tart', konum(), { sure: 700, sor: [yaz(h), niyet] }); durum({ dusunuyor: false }); const [p, q] = r.p;
        const parlak = kritik ? !!kritik.dogru?.includes(yaz(h)) || p >= r.en - 70 : p - q >= 90 && p >= r.en - 60;
        if (parlak || p - q >= -45) {
          m.yolda = false; m.guven = parlak ? 3 : Math.min(3, m.guven + 1); m.hak = Math.min(3, m.hak + 1); soyle(parlak ? t.metin.parlak : t.metin.kabul); await oynat(h); goster();
          if (m.guven >= 3) await otur(t.metin.otur); continue;
        }
        m.guven = Math.max(0, m.guven - 1); soyle(t.metin.red);
      }
      goster();
    }
    tahta.temiz('niyet'); await oynat(oynanacak);
    if (kritik) { m.yolda = false; for (const y of kritik.sonra) { await bekle(650); await oynat(k.bul(y)); } await otur(c === 1 && kritik.bozdu || kritik.sustu); continue; }
    if (yazili) for (const s of t.araSoz?.[n] || []) yazSatir(s);
    if (!m.yolda && (!m.hak || (t.seyir && n >= t.seyir * 2))) await otur(t.metin.bikti);
  }
}
// Kaydı olduğu gibi oynatır (gerçekte ne oldu, kırılma anı)
export async function izlet(tahta, { fen, kural, hamleler, ters, ara = 650 }) { const k = new Konum(fen, kural); tahta.kur(k, ters); for (const y of hamleler) { await bekle(ara); await tahta.oyna(k.bul(y)); } return k; }
