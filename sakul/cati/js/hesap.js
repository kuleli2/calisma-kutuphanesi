/* Çatı takip: ölçü, metraj ve durum hesapları. Ekrandan bağımsızdır, node ile sınanır.
   Ölçüler metre. Piramit ölçüsü bazanın dıştan dışa ölçüsüdür. */
(function (kok, kur) { const m = kur(); if (typeof module === 'object' && module.exports) module.exports = m; else kok.Hesap = m; })(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const BAZA_H = 0.5, CAM_MODUL = 1.25;
  const YUZLER = ['Kuzey', 'Doğu', 'Güney', 'Batı'];
  /* once: bu kademeden önce bitmesi beklenen kademeler */
  const KADEME = {
    pir: [
      { id: 'baza', ad: 'Baza', br: 'm', once: [] },
      { id: 'karkas', ad: 'Çelik karkas', br: 'm', once: ['baza'] },
      { id: 'etek', ad: 'Etek yalıtımı', br: 'm²', once: ['baza'] },
      { id: 'cam', ad: 'Cam', br: 'm²', yuz: 4, once: ['karkas'] },
      { id: 'silikon', ad: 'Silikon', br: 'm', once: ['cam'] },
      { id: 'test', ad: 'Su testi', br: 'adet', once: ['etek', 'silikon'] }],
    bol: [
      { id: 'buhar', ad: 'Buhar kesici', br: 'm²', once: [] },
      { id: 'isi', ad: 'Isı yalıtımı', br: 'm²', once: ['buhar'] },
      { id: 'su', ad: 'Su yalıtımı', br: 'm²', once: ['isi'] },
      { id: 'koruma', ad: 'Koruma katı', br: 'm²', once: ['su'] }]
  };
  const KADLAR = [...KADEME.pir, ...KADEME.bol];
  const KAD = Object.fromEntries(KADLAR.map(k => [k.id, k]));
  const kadTur = id => KADEME.pir.some(k => k.id === id) ? 'pir' : 'bol';

  const uz = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  const top = (l, f) => l.reduce((t, x) => t + f(x), 0);

  /* Piramidin karkas çubukları. Yerel eksen: taban ortası 0,0,0; y yukarı. Model de metraj da bu listeden çıkar. */
  function cubuklar(a, b, h) {
    const k = [[-a / 2, 0, -b / 2], [a / 2, 0, -b / 2], [a / 2, 0, b / 2], [-a / 2, 0, b / 2]], T = [0, h, 0];
    const egik = (Math.hypot(h, a / 2) + Math.hypot(h, b / 2)) / 2, sira = Math.max(2, Math.round(egik / CAM_MODUL));
    const mahya = k.map(p => [p, T]), taban = k.map((p, i) => [p, k[(i + 1) % 4]]), ara = [];
    const ara3 = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);
    for (let i = 0; i < 4; i++) {
      const P = k[i], Q = k[(i + 1) % 4], L = uz(P, Q), n = Math.max(2, Math.round(L / CAM_MODUL)), M = ara3(P, Q, .5), yon = Q.map((v, j) => (v - P[j]) / L);
      for (let r = 1; r < sira; r++) ara.push([ara3(P, T, r / sira), ara3(Q, T, r / sira)]);
      for (let j = 1; j < n; j++) {
        const s = (j / n - .5) * L, t = 1 - Math.abs(2 * j / n - 1), Y = ara3(M, T, t);
        ara.push([M.map((v, i2) => v + yon[i2] * s), Y.map((v, i2) => v + yon[i2] * s)]);
      }
    }
    return { mahya, taban, ara };
  }
  /* 0 kuzey, 1 doğu, 2 güney, 3 batı */
  const yuzAlan = (p, y) => y % 2 === 0 ? p.a * Math.hypot(p.h, p.b / 2) / 2 : p.b * Math.hypot(p.h, p.a / 2) / 2;
  const egim = p => Math.atan2(p.h, Math.min(p.a, p.b) / 2) * 180 / Math.PI;

  const kesis = (r, s) => { const x0 = Math.max(r.x0, s.x0), x1 = Math.min(r.x1, s.x1), z0 = Math.max(r.z0, s.z0), z1 = Math.min(r.z1, s.z1); return x1 > x0 + 1e-9 && z1 > z0 + 1e-9 ? { x0, x1, z0, z1 } : null; };
  /* Dikdörtgenden boşlukları çıkarır, kalan parçaları dikdörtgen olarak verir */
  function cikar(r, bosluk) {
    const b = bosluk.map(s => kesis(r, s)).filter(Boolean); if (!b.length) return [r];
    const es = l => [...new Set(l.map(v => +v.toFixed(6)))].sort((x, y) => x - y);
    const xs = es([r.x0, r.x1, ...b.flatMap(s => [s.x0, s.x1])]), zs = es([r.z0, r.z1, ...b.flatMap(s => [s.z0, s.z1])]), c = [];
    for (let j = 0; j < zs.length - 1; j++) { let ac = null;
      for (let i = 0; i < xs.length - 1; i++) {
        const mx = (xs[i] + xs[i + 1]) / 2, mz = (zs[j] + zs[j + 1]) / 2, dolu = b.some(s => mx > s.x0 && mx < s.x1 && mz > s.z0 && mz < s.z1);
        if (dolu) ac = null; else if (ac) ac.x1 = xs[i + 1]; else c.push(ac = { x0: xs[i], x1: xs[i + 1], z0: zs[j], z1: zs[j + 1] });
      } }
    return c;
  }
  const alan = r => (r.x1 - r.x0) * (r.z1 - r.z0);
  const harf = i => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[i] || 'Z' + (i - 25);
  const iki = n => String(n).padStart(2, '0');

  /* Tanımdan model: akslar, piramitler, çatı bölgeleri. Konumlar modelin kendi köşesine göre. */
  function modelKur(m) {
    const G = m.nx * m.ax, D = m.nz * m.az, pir = [], bol = [];
    const aksAd = (i, j) => `${harf(j)}-${harf(j + 1)} / ${i + 1}-${i + 2} aksları`;
    if (m.liste) m.liste.forEach((p, i) => { const ix = Math.min(m.nx - 1, Math.floor(p.x / m.ax)), iz = Math.min(m.nz - 1, Math.floor(p.z / m.az)); pir.push({ x: p.x, z: p.z, a: p.a, b: p.b, h: p.h, sira: iz, aks: aksAd(ix, iz) }); });
    else for (let j = 0; j < m.nz; j++) for (let i = 0; i < m.nx; i++) pir.push({ x: (i + .5) * m.ax, z: (j + .5) * m.az, a: m.a, b: m.b, h: m.h, sira: j, aks: aksAd(i, j) });
    pir.forEach((p, i) => Object.assign(p, { id: `${m.id}:P${iki(i + 1)}`, ad: `${m.kod}${iki(i + 1)}`, tur: 'pir', model: m.id }));
    const bosluk = pir.map(p => ({ x0: p.x - p.a / 2, x1: p.x + p.a / 2, z0: p.z - p.b / 2, z1: p.z + p.b / 2 }));
    for (let j = 0; j < m.nz; j++) for (let i = 0; i < m.nx; i++) {
      const r = { x0: i * m.ax, x1: (i + 1) * m.ax, z0: j * m.az, z1: (j + 1) * m.az }, parca = cikar(r, bosluk), no = iki(j * m.nx + i + 1), al = top(parca, alan);
      if (al > .01) bol.push({ id: `${m.id}:B${no}`, ad: `${m.kod}Ç${no}`, tur: 'bol', model: m.id, sira: j, aks: aksAd(i, j), ...r, parca, alan: al });
    }
    return { ...m, G, D, pir, bol, ogeler: [...pir, ...bol] };
  }

  /* Bir kademenin tam miktarı; cam için yüz verilirse yalnız o yüz */
  function miktar(o, kad, yuz) {
    if (o.tur === 'bol') return kadTur(kad) === 'bol' ? o.alan : 0;
    const cevre = 2 * (o.a + o.b);
    if (kad === 'baza') return cevre;
    if (kad === 'etek') return cevre * BAZA_H;
    if (kad === 'test') return 1;
    if (kad === 'cam') return yuz == null ? yuzAlan(o, 0) * 2 + yuzAlan(o, 1) * 2 : yuzAlan(o, yuz);
    if (kad === 'karkas' || kad === 'silikon') { const c = cubuklar(o.a, o.b, o.h), l = x => top(x, ([p, q]) => uz(p, q)); return l(c.mahya) + l(c.ara) + (kad === 'karkas' ? l(c.taban) : 0); }
    return 0;
  }

  /* Kayıt: {b: işlem no, t: yazılma anı, d: imalat günü, e: öğe, k: kademe, y: yüz|null, s: 0|1|2, n: not, w: yazan}
     Durum, imalat gününe sonra yazılma sırasına göre işlenir. */
  const anahtar = (e, k, y) => e + '|' + k + (y == null ? '' : '|' + y);
  function durumlar(kayit, gun) {
    const m = new Map();
    kayit.map((r, i) => [r, i]).filter(([r]) => !gun || r.d <= gun).sort((x, y) => x[0].d < y[0].d ? -1 : x[0].d > y[0].d ? 1 : x[0].t - y[0].t || x[1] - y[1])
      .forEach(([r]) => { if (KAD[r.k].yuz && r.y == null) for (let y = 0; y < KAD[r.k].yuz; y++) m.set(anahtar(r.e, r.k, y), r.s); else m.set(anahtar(r.e, r.k, r.y), r.s); });
    return m;
  }
  const yuzDurum = (m, e, k, y) => m.get(anahtar(e, k, y)) || 0;
  function kadDurum(m, e, k) {
    const n = KAD[k].yuz; if (!n) return m.get(anahtar(e, k)) || 0;
    const l = Array.from({ length: n }, (_, y) => yuzDurum(m, e, k, y)); return l.every(s => s === 2) ? 2 : l.every(s => !s) ? 0 : 1;
  }
  /* Biten miktar. "Sürüyor" metraja girmez; camda biten yüzler ayrı sayılır. */
  function biten(m, o, k) {
    const n = KAD[k].yuz; if (!n) return kadDurum(m, o.id, k) === 2 ? miktar(o, k) : 0;
    let t = 0; for (let y = 0; y < n; y++) if (yuzDurum(m, o.id, k, y) === 2) t += miktar(o, k, y); return t;
  }
  function ozet(m, ogeler) {
    return KADLAR.map(k => { const l = ogeler.filter(o => o.tur === kadTur(k.id)); let tam = 0, bit = 0, sur = 0;
      l.forEach(o => { const q = miktar(o, k.id), b = biten(m, o, k.id); tam += q; bit += b; if (kadDurum(m, o.id, k.id) === 1) sur += q - b; });
      return { ...k, adet: l.length, adetBiten: l.filter(o => kadDurum(m, o.id, k.id) === 2).length, tam, bit, sur, oran: tam ? bit / tam : 0 }; });
  }
  const ogeOran = (m, o) => { const l = KADEME[o.tur]; return top(l, k => biten(m, o, k.id) / miktar(o, k.id)) / l.length; };
  /* Genel oran: içinde iş olan kademelerin düz ortalaması (tutar ağırlıklı değildir) */
  const genelOran = oz => { const l = oz.filter(k => k.tam > 0); return l.length ? top(l, k => k.oran) / l.length : 0; };
  function siraUyari(m, ogeler) {
    const c = [];
    ogeler.forEach(o => KADEME[o.tur].forEach(k => { let s = kadDurum(m, o.id, k.id); if (!s) return; if (k.yuz && biten(m, o, k.id) > 0) s = 2; /* biten tek yüz bile önceki kademeyi ister */
      k.once.forEach(p => { const q = kadDurum(m, o.id, p); if (s === 2 ? q !== 2 : q === 0) c.push({ o, k: k.id, p, s, q }); }); }));
    return c;
  }
  const gunEkle = (g, n) => { const [y, a, d] = g.split('-').map(Number), t = new Date(Date.UTC(y, a - 1, d + n)); return t.toISOString().slice(0, 10); };
  /* Dönem imalatı: bitiş günündeki toplam eksi başlangıçtan önceki toplam */
  function donem(kayit, ogeler, bas, son) {
    const once = ozet(durumlar(kayit, gunEkle(bas, -1)), ogeler), simdi = ozet(durumlar(kayit, son), ogeler);
    return simdi.map((k, i) => ({ id: k.id, ad: k.ad, br: k.br, tam: k.tam, onceki: once[i].bit, bu: k.bit - once[i].bit, toplam: k.bit, oran: k.oran }));
  }

  /* ---- örnek proje: tamamı uydurma ---- */
  const ORNEK = () => [
    { id: 'salon', ad: 'Ana salon', kod: 'S', kot: 12.5, nx: 8, ax: 9, nz: 3, az: 10, a: 5, b: 5, h: 1.8, x: 0, z: 0 },
    { id: 'kopru', ad: 'Bağlantı', kod: 'K', kot: 8, nx: 1, ax: 12, nz: 4, az: 9, a: 6, b: 4, h: 1.6, x: 30, z: 30 },
    { id: 'hol', ad: 'Giriş holü', kod: 'H', kot: 10, nx: 3, ax: 10, nz: 3, az: 10, x: 21, z: 66, liste: [{ x: 15, z: 15, a: 15, b: 15, h: 6 }, ...[[3.5, 3.5], [26.5, 3.5], [3.5, 26.5], [26.5, 26.5]].map(([x, z]) => ({ x, z, a: 3, b: 3, h: 1.2 }))] }];
  function ornekKayit(modeller, bugun) {
    const SON = 44, bas = gunEkle(bugun, -SON), c = []; let b = 0;
    const gun = n => { let g = gunEkle(bas, Math.round(n)); if (new Date(g + 'T00:00:00Z').getUTCDay() === 0) g = gunEkle(g, 1); return g; };
    const yaz = (n, e, k, s, y = null, not = '') => { const d = gun(n); if (d <= bugun) c.push({ b: ++b, t: Date.parse(d + 'T14:00:00Z') + b, d, e, k, y, s, n: not, w: '' }); };
    const T = { salon: { g: 0, h: 1.75 }, kopru: { g: 24, h: 5 }, hol: { g: 28, h: 4 } };
    modeller.forEach(m => { const t = T[m.id]; if (!t) return; const M = modelKur(m);
      M.pir.forEach((p, i) => { const s = t.g + i * t.h, uzun = p.a > 10 ? 3 : 1, is = (k, ba, sure) => { yaz(s + ba, p.id, k, 1); yaz(s + ba + sure, p.id, k, 2); };
        is('baza', 0, 1); is('karkas', 3, 2 * uzun); is('etek', 5, 2 * uzun);
        for (let y = 0; y < 4; y++) yaz(s + 7 + uzun * (1 + y), p.id, 'cam', 2, y);
        is('silikon', 9 + 4 * uzun, 2 * uzun); is('test', 14 + 6 * uzun, 1); });
      M.bol.forEach((p, i) => { const s = t.g + 4 + i * t.h; [['buhar', 0, 1], ['isi', 3, 2], ['su', 8, 3], ['koruma', 16, 2]].forEach(([k, ba, su]) => { yaz(s + ba, p.id, k, 1); yaz(s + ba + su, p.id, k, 2); }); }); });
    if (modeller.some(m => m.id === 'salon')) yaz(SON - 1, 'salon:P24', 'cam', 2, 0, 'Deneme montajı, karkas henüz bitmedi');
    return c;
  }

  /* ---- dışarıdan gelen yedeği denetle: tanınmayan her şey atılır ---- */
  const metin = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
  const sayi = (v, a, u, y) => typeof v === 'number' && isFinite(v) ? Math.min(u, Math.max(a, v)) : y;
  const tarihMi = v => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !isNaN(Date.parse(v)) && new Date(v + 'T00:00:00Z').toISOString().slice(0, 10) === v;
  function modelDuzenle(m) {
    if (!m || typeof m !== 'object' || !/^[a-z0-9]{1,16}$/.test(m.id)) return null;
    const c = { id: m.id, ad: metin(m.ad, 40).trim() || 'Adsız model', kod: (metin(m.kod, 2).match(/[A-ZÇĞİÖŞÜ]/g) || ['P']).join(''), kot: sayi(m.kot, 0, 100, 8), nx: Math.round(sayi(m.nx, 1, 20, 4)), ax: sayi(m.ax, 2, 40, 9), nz: Math.round(sayi(m.nz, 1, 20, 2)), az: sayi(m.az, 2, 40, 9), x: sayi(m.x, -2000, 2000, 0), z: sayi(m.z, -2000, 2000, 0) };
    if (c.nx * c.nz > 150) return null;
    if (Array.isArray(m.liste) && m.liste.length) {
      c.liste = m.liste.slice(0, 60).map(p => { const a = sayi(p && p.a, .6, Math.min(40, c.nx * c.ax), 3), b = sayi(p && p.b, .6, Math.min(40, c.nz * c.az), 3); return { a, b, h: sayi(p && p.h, .2, 20, 1.2), x: sayi(p && p.x, a / 2, c.nx * c.ax - a / 2, a / 2), z: sayi(p && p.z, b / 2, c.nz * c.az - b / 2, b / 2) }; });
    } else { c.a = sayi(m.a, .6, c.ax - .4, Math.min(3, c.ax - .4)); c.b = sayi(m.b, .6, c.az - .4, Math.min(3, c.az - .4)); c.h = sayi(m.h, .2, 20, 1.5); }
    return c;
  }
  function dogrula(v) {
    if (!v || typeof v !== 'object' || v.tur !== 'cati-takip' || !Array.isArray(v.modeller) || !Array.isArray(v.kayitlar)) return null;
    const gor = new Set(), modeller = v.modeller.slice(0, 20).map(modelDuzenle).filter(m => m && !gor.has(m.id) && gor.add(m.id)); if (!modeller.length) return null;
    const kayitlar = v.kayitlar.slice(0, 50000).filter(r => r && typeof r === 'object' && typeof r.e === 'string' && /^[a-z0-9]{1,16}:[PB]\d{2,3}$/.test(r.e) && gor.has(r.e.split(':')[0]) && Object.prototype.hasOwnProperty.call(KAD, r.k) && (r.e.split(':')[1][0] === 'P') === (kadTur(r.k) === 'pir') && [0, 1, 2].includes(r.s) && tarihMi(r.d) && (r.y == null || (KAD[r.k].yuz && Number.isInteger(r.y) && r.y >= 0 && r.y < 4)))
      .map(r => ({ b: sayi(r.b, 0, 1e9, 0), t: sayi(r.t, 0, 9e15, 0), d: r.d, e: r.e, k: r.k, y: r.y == null ? null : r.y, s: r.s, n: metin(r.n, 200), w: metin(r.w, 40) }));
    return { tur: 'cati-takip', v: 1, ornek: v.ornek === true, kisi: metin(v.kisi, 40), modeller, kayitlar };
  }
  /* Excel'de formül gibi çalışabilecek metni etkisizleştirir */
  const csvHucre = v => { let s = String(v == null ? '' : v); if (typeof v !== 'number' && /^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const csv = satirlar => '\ufeff' + satirlar.map(r => r.map(h => typeof h === 'number' ? String(Math.round(h * 100) / 100).replace('.', ',') : csvHucre(h)).join(';')).join('\r\n');

  return { BAZA_H, YUZLER, KADEME, KADLAR, KAD, kadTur, cubuklar, yuzAlan, egim, cikar, alan, harf, modelKur, miktar, anahtar, durumlar, yuzDurum, kadDurum, biten, ozet, ogeOran, genelOran, siraUyari, gunEkle, donem, ORNEK, ornekKayit, modelDuzenle, dogrula, tarihMi, csv };
});
