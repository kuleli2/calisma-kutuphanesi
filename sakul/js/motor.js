/* Şakül hesap motoru: takvim, kritik yol, hakediş. Arayüzden bağımsızdır (tarayıcı + Node). */
(function (kok, kur) {
  if (typeof module === 'object' && module.exports) module.exports = kur();
  else kok.Motor = kur();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const GUN = 86400000;
  const coz = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  const yaz = t => new Date(t).toISOString().slice(0, 10);
  const gunEkle = (s, n) => yaz(coz(s) + n * GUN);
  const gunFark = (a, b) => Math.round((coz(b) - coz(a)) / GUN);
  const tarihMi = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(coz(s)) && yaz(coz(s)) === s;

  /* Takvim: 0. gün = proje başlangıcındaki (ya da sonrasındaki) ilk çalışma günü */
  function takvimKur(baslangic, isGunleri, tatiller) {
    const gunler = new Set(isGunleri && isGunleri.length ? isGunleri : [1, 2, 3, 4, 5]);
    const tatil = new Set((tatiller || []).map(t => t.tarih));
    const calisir = s => gunler.has(new Date(coz(s)).getUTCDay()) && !tatil.has(s);
    const liste = [];
    let imlec = baslangic;
    const uzat = () => {
      let koruma = 0;
      while (!calisir(imlec)) { imlec = gunEkle(imlec, 1); if (++koruma > 3700) throw new Error('Takvimde çalışma günü yok'); }
      liste.push(imlec); imlec = gunEkle(imlec, 1);
    };
    const gun = i => { while (liste.length <= i) uzat(); return liste[Math.max(0, i)]; };
    /* verilen tarihteki veya sonrasındaki ilk çalışma gününün sırası */
    const sira = s => {
      let i = 0;
      if (gunFark(gun(0), s) <= 0) return 0;
      while (gun(liste.length - 1) < s) uzat();
      let a = 0, b = liste.length - 1;
      while (a < b) { i = (a + b) >> 1; if (liste[i] < s) a = i + 1; else b = i; }
      return a;
    };
    return { calisir, gun, sira };
  }

  const ozetMi = (isler, i) => i + 1 < isler.length && isler[i + 1].seviye > isler[i].seviye;
  function altlar(isler, i) {
    let j = i + 1;
    while (j < isler.length && isler[j].seviye > isler[i].seviye) j++;
    return j; // [i+1, j)
  }

  function dongu(isler) {
    const m = new Map(isler.map(t => [t.id, t])), renk = {}, yol = [];
    const gez = id => {
      renk[id] = 1; yol.push(id);
      for (const o of (m.get(id).oncul || [])) {
        if (!m.has(o.id)) continue;
        if (renk[o.id] === 1) return yol.slice(yol.indexOf(o.id));
        if (!renk[o.id]) { const r = gez(o.id); if (r) return r; }
      }
      renk[id] = 2; yol.pop(); return null;
    };
    for (const t of isler) if (!renk[t.id]) { const r = gez(t.id); if (r) return r; }
    return null;
  }

  function hesapla(proje) {
    const isler = proje.isler, tk = takvimKur(proje.baslangic, proje.isGunleri, proje.tatiller);
    const uyarilar = [], son = {};
    const d = dongu(isler);
    if (d) return { hata: 'Bağlantılar bir döngü oluşturuyor.', son, uyarilar, tk, sure: 0 };
    const ozet = {}, satir = {}, yaprak = new Map();
    isler.forEach((t, i) => { satir[t.id] = i; ozet[t.id] = ozetMi(isler, i); if (!ozet[t.id]) yaprak.set(t.id, t); });
    const bag = {}, ard = {};
    for (const t of isler) {
      const gecerli = (t.oncul || []).filter(o => o.id in satir);
      if (ozet[t.id]) {
        if (gecerli.length) uyarilar.push({ id: t.id, metin: `${satir[t.id] + 1}. satır artık özet iş, öncülü hesaba katılmıyor.` });
        continue;
      }
      bag[t.id] = gecerli.filter(o => {
        if (ozet[o.id]) { uyarilar.push({ id: t.id, metin: `${satir[t.id] + 1}. satır bir özet işe bağlı (${satir[o.id] + 1}); bağlantı hesaba katılmıyor.` }); return false; }
        return true;
      });
      for (const o of bag[t.id]) (ard[o.id] = ard[o.id] || []).push({ id: t.id, tip: o.tip, fark: o.fark || 0 });
    }
    const sirali = [], gorulen = {};
    const gez = id => { if (gorulen[id]) return; gorulen[id] = 1; bag[id].forEach(o => gez(o.id)); sirali.push(id); };
    yaprak.forEach((_, id) => gez(id));

    const r = {};
    for (const id of sirali) {
      const t = yaprak.get(id), sure = t.sure;
      let bs = 0, bagli = false;
      if (t.enErken) bs = tk.sira(t.enErken);
      for (const o of bag[id]) {
        const p = r[o.id], f = o.fark || 0;
        const v = o.tip === 'SS' ? p.bs + f : o.tip === 'FF' ? p.bt + f - sure : o.tip === 'SF' ? p.bs + f - sure : p.bt + f;
        if (v > bs || (v === bs && v > 0 && o.tip !== 'SS')) { bs = Math.max(bs, v); bagli = o.tip !== 'SS'; }
      }
      r[id] = { bs, bt: bs + sure, bagli };
    }
    let bitis = 0;
    for (const id in r) bitis = Math.max(bitis, r[id].bt);
    for (const id of sirali.slice().reverse()) {
      const sure = yaprak.get(id).sure; let gt = bitis;
      for (const a of (ard[id] || [])) {
        const n = r[a.id], f = a.fark;
        gt = Math.min(gt, a.tip === 'SS' ? n.gt - n.sure - f + sure : a.tip === 'FF' ? n.gt - f : a.tip === 'SF' ? n.gt - f + sure : n.gt - n.sure - f);
      }
      Object.assign(r[id], { gt, sure, bolluk: gt - r[id].bt });
    }
    for (const id in r) {
      const x = r[id], t = yaprak.get(id);
      const mil = t.sure === 0;
      const bas = mil && x.bagli && x.bs > 0 ? tk.gun(x.bs - 1) : tk.gun(x.bs);
      son[id] = { bas, bit: mil ? bas : tk.gun(x.bt - 1), sure: t.sure, bolluk: x.bolluk, kritik: x.bolluk <= 0, yuzde: t.yuzde || 0, ozet: false, kilometre: mil };
    }
    for (let i = isler.length - 1; i >= 0; i--) {
      if (!ozet[isler[i].id]) continue;
      const son_ = altlar(isler, i); let bas = null, bit = null, top = 0, yap = 0, kr = false, bol = Infinity, adet = 0, bitenYuzde = 0;
      for (let j = i + 1; j < son_; j++) {
        const s = son[isler[j].id]; if (ozet[isler[j].id]) continue;
        if (!bas || s.bas < bas) bas = s.bas;
        if (!bit || s.bit > bit) bit = s.bit;
        top += s.sure; yap += s.sure * s.yuzde; kr = kr || s.kritik; bol = Math.min(bol, s.bolluk);
        adet++; bitenYuzde += s.yuzde;
      }
      son[isler[i].id] = { bas, bit, sure: tk.sira(bit) - tk.sira(bas) + 1, bolluk: bol, kritik: kr, yuzde: Math.round(top ? yap / top : bitenYuzde / adet), ozet: true, kilometre: false };
    }
    let top = 0, yap = 0, bas = null, bit = null;
    yaprak.forEach(t => { const s = son[t.id]; top += t.sure; yap += t.sure * (t.yuzde || 0); if (!bas || s.bas < bas) bas = s.bas; if (!bit || s.bit > bit) bit = s.bit; });
    return { hata: null, son, uyarilar, tk, sure: bitis, bas: bas || tk.gun(0), bit: bit || tk.gun(0), yuzde: top ? Math.round(yap / top) : 0 };
  }

  /* "3", "3FS+2", "4SS; 5FF-1" -> bağlantılar. Satır numarası 1'den başlar. */
  function onculCoz(metin, isler, kendi) {
    const sonuc = [];
    for (const p of String(metin).split(/[;,]/).map(x => x.trim()).filter(Boolean)) {
      const m = /^(\d+)\s*(FS|SS|FF|SF)?\s*(?:([+-])\s*(\d{1,4}))?\s*(?:g|gün)?$/i.exec(p.replace(/[iı]/g, 'I'));
      if (!m) return { hata: `"${p}" anlaşılmadı. Örnek: 3 veya 3FS+2` };
      const t = isler[+m[1] - 1];
      if (!t) return { hata: `${m[1]} numaralı satır yok.` };
      if (t.id === kendi) return { hata: 'Bir iş kendisine bağlanamaz.' };
      if (sonuc.some(o => o.id === t.id)) return { hata: `${m[1]} numaralı satır iki kez yazılmış.` };
      if (ozetMi(isler, +m[1] - 1)) return { hata: `${m[1]} özet iş. Bağlantıyı altındaki işlerden birine ver.` };
      sonuc.push({ id: t.id, tip: (m[2] || 'FS').toUpperCase(), fark: m[4] ? (m[3] === '-' ? -1 : 1) * +m[4] : 0 });
    }
    const deneme = isler.map(t => t.id === kendi ? Object.assign({}, t, { oncul: sonuc }) : t);
    if (dongu(deneme)) return { hata: 'Bu bağlantı döngü oluşturuyor: iki iş birbirini bekler hâle geliyor.' };
    return { oncul: sonuc };
  }
  const onculYaz = (oncul, isler) => (oncul || []).map(o => {
    const i = isler.findIndex(t => t.id === o.id); if (i < 0) return '';
    return (i + 1) + (o.tip === 'FS' && !o.fark ? '' : o.tip) + (o.fark ? (o.fark > 0 ? '+' : '') + o.fark : '');
  }).filter(Boolean).join('; ');

  const kurus = x => Math.round((x + Number.EPSILON * Math.sign(x)) * 100) / 100;
  /* F = An × B × (Pn − 1). Pn < 1 ise An'dan avans mahsubu düşülmez (Fiyat Farkı Esasları md. 5 ve md. 6/6) */
  function fiyatFarki(proje, h, donem, avans) {
    const f = proje.ff; if (!f || !f.uygula) return null;
    const e = h.endeks || {}, kat = Object.keys(f.kat).filter(k => f.kat[k] > 0), top = kat.reduce((a, k) => a + f.kat[k], 0);
    const eksik = !kat.length || Math.abs(top - 1) > 1e-6 ? 'Katsayıların toplamı 1 olmalı' : kat.some(k => !(f.temel[k] > 0)) ? 'Temel endeksler eksik' : kat.some(k => !(e[k] > 0)) ? 'Bu hakedişin güncel endeksleri eksik' : '';
    if (eksik) return { eksik };
    const Pn = kat.reduce((a, k) => a + f.kat[k] * e[k] / f.temel[k], 0), An = kurus(donem - (Pn < 1 ? 0 : avans || 0));
    return { eksik: '', Pn, An, F: kurus(An * f.B * (Pn - 1)) };
  }
  /* Kümülatif hakediş: bu dönem = bugüne kadar yapılan - önceki hakedişe kadar yapılan */
  function hakedisHesapla(proje, sira) {
    const h = proje.hakedisler[sira], once = sira > 0 ? proje.hakedisler[sira - 1] : null;
    const topla = x => x ? proje.kalemler.reduce((a, k) => a + kurus((x.miktar[k.id] || 0) * (k.satis || 0)), 0) : 0;
    const kumulatif = kurus(topla(h)), onceki = kurus(topla(once)), donem = kurus(kumulatif - onceki);
    const avans = kurus(donem * (h.avans || 0) / 100), fark = fiyatFarki(proje, h, donem, avans), ff = fark && !fark.eksik ? fark.F : 0, matrah = kurus(donem + ff);
    const kdv = kurus(matrah * (h.kdv || 0) / 100);
    const tevkifat = kurus(kdv * (h.tevkifat || 0) / 100);
    const teminat = kurus(donem * (h.teminat || 0) / 100);
    const stopaj = kurus(matrah * (h.stopaj || 0) / 100);
    const diger = kurus(h.diger || 0);
    const kesinti = kurus(tevkifat + teminat + avans + stopaj + diger);
    return { kumulatif, onceki, donem, ff, fark, kdv, tevkifat, teminat, avans, stopaj, diger, kesinti, net: kurus(matrah + kdv - kesinti) };
  }
  function maliyetOzet(proje) {
    const t = { satis: 0, plan: 0, gercek: 0 };
    for (const k of proje.kalemler) { t.satis += (k.miktar || 0) * (k.satis || 0); t.plan += (k.miktar || 0) * (k.maliyet || 0); t.gercek += k.gercek || 0; }
    t.satis = kurus(t.satis); t.plan = kurus(t.plan); t.gercek = kurus(t.gercek); t.kar = kurus(t.satis - t.plan);
    return t;
  }

  return { takvimKur, hesapla, onculCoz, onculYaz, hakedisHesapla, fiyatFarki, maliyetOzet, ozetMi, altlar, dongu, gunEkle, gunFark, tarihMi, coz, yaz, kurus };
});
