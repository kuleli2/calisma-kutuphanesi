// Arama motoru. Rakibin karakteri `tarz` nesnesiyle verilir:
//  deger: taş değerleri; saldiri: rakip şaha yakınlık; degis: + taş değişmek ister, - kaçınır; gecer: geçer piyon sevgisi;
//  vezirErken, vezirAvi: vezire dair düşkünlükler; pay: en iyiye bu kadar yakın hamlelerden de seçer (yüzde piyon); dalgin: seyrek hata olasılığı.
import { nereden, nereye, terfi, P, A, F, K, V, S } from './kurallar.js';
const DEGER = [0, 100, 320, 330, 500, 950, 0], ESKI = [0, 100, 350, 150, 520, 170, 0], TIMUR = [0, 100, 350, 260, 520, 170, 0], MAT = 30000;
const orta = k => { const x = k & 7, y = k >> 3; return 3 - Math.max(Math.abs(x - 3.5), Math.abs(y - 3.5)) + .5; }; // 0 kenar .. 3 orta
const uzak = (a, b) => Math.max(Math.abs((a & 7) - (b & 7)), Math.abs((a >> 3) - (b >> 3)));

export function puanla(k, z = {}) { // beyaz açısından
  const t = k.t, eski = k.eski, d = k.kural === 'timur' ? TIMUR : eski ? ESKI : DEGER; let s = 0, guc = 0;
  const pd = [[], []];
  for (let i = 0; i < 64; i++) { const x = t[i]; if (!x) continue; const a = x < 0 ? -x : x; if (a > P && a < S) guc += d[a]; if (a === P) pd[x > 0 ? 0 : 1].push(i); }
  const son = Math.max(0, 1 - guc / 4200); // 0 açılış .. 1 oyunsonu
  for (let i = 0; i < 64; i++) {
    const x = t[i]; if (!x) continue; const r = x > 0 ? 1 : -1, a = x * r, y = r > 0 ? i >> 3 : 7 - (i >> 3), o = orta(i); let p = d[a];
    if (a === P) {
      const f = i & 7; p += (o * 5 + y * 2) * (1 - son) + y * 6 * son;
      let acik = true, yalniz = true, cift = false;
      for (const j of pd[r > 0 ? 1 : 0]) if (Math.abs((j & 7) - f) < 2 && ((j >> 3) - (i >> 3)) * r > 0) { acik = false; break; }
      for (const j of pd[r > 0 ? 0 : 1]) { if (Math.abs((j & 7) - f) === 1) yalniz = false; if (j !== i && (j & 7) === f) cift = true; }
      if (yalniz) p -= 10; if (cift) p -= 8;
      if (acik) { p += [0, 8, 14, 28, 55, 100, 170, 0][y] * (.5 + son * .7) * (eski ? .25 : 1); if (son > .5) { const v = f + (r > 0 ? 56 : 0); p += (uzak(k.sah[-r], v) - uzak(k.sah[r], v)) * 6; } }
    } else if (a === A) p += o * 10 - 12;
    else if (a === F) { p += o * 5; if (!eski) { let n = 0; for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) for (let X = (i & 7) + dx, Y = (i >> 3) + dy; X >= 0 && X < 8 && Y >= 0 && Y < 8; X += dx, Y += dy) { n++; if (t[Y * 8 + X]) break; } p += n * 4 - 16; } }
    else if (a === K) { const f = i & 7; if (!pd[r > 0 ? 0 : 1].some(j => (j & 7) === f)) p += pd[r > 0 ? 1 : 0].some(j => (j & 7) === f) ? 10 : 20; if (y === 6) p += 18; }
    else if (a === V) p += o * 3; 
    else { p += son > .5 ? o * 14 : (y === 0 ? 0 : -18 * y) + (Math.abs((i & 7) - 3.5) > 2 ? 14 : 0); if (son < .6) for (const j of pd[r > 0 ? 0 : 1]) if (uzak(i, j) === 1) p += 9; }
    if (a > P && a < S && k.sah[-r] >= 0) p += Math.max(0, 4 - uzak(i, k.sah[-r])) * 4 * (1 - son * .6);
    s += p * r;
  }
  return s + k.sira * 8;
}
// Yalnız motorun kendi tarafına işleyen tercihler
function huy(k, z, r) {
  if (!z) return 0; const t = k.t, d = k.eski ? ESKI : DEGER; let s = 0, adet = 0;
  for (let i = 0; i < 64; i++) {
    const x = t[i] * r; if (!x) continue; const a = Math.abs(x); if (a > P && a < S) adet++;
    if (x > 0) {
      if (z.deger) s += (z.deger[a] ?? d[a]) - d[a];
      if (z.saldiri && a > P && a < S) s += Math.max(0, 5 - uzak(i, k.sah[-r])) * 7 * z.saldiri;
      if (z.gecer && a === P) s += (r > 0 ? i >> 3 : 7 - (i >> 3)) * 5 * z.gecer;
      if (z.vezirErken && a === V) s += (r > 0 ? i >> 3 : 7 - (i >> 3)) > 0 ? 25 * z.vezirErken : 0;
    } else if (z.vezirAvi && a === V) s -= 180 * z.vezirAvi;
  }
  return s - (z.degis || 0) * adet * 7;
}

const TB = 1 << 17, tA = new Int32Array(TB), tB = new Int32Array(TB), tH = new Int32Array(TB), tP = new Int16Array(TB), tD = new Int8Array(TB), tT = new Uint8Array(TB);
// Zorluk, rakibin tarzını bozmadan ne kadar ileri gördüğünü ve dalgınlığını değiştirir.
export const zorla = (tarz, z) => z === 'zor' ? { tarz } : z === 'orta' ? { derinlik: 3, tarz: { ...tarz, pay: (tarz.pay || 0) + 25, dalgin: (tarz.dalgin || 0) + .06 } } : { derinlik: 2, tarz: { ...tarz, pay: (tarz.pay || 0) + 55, dalgin: (tarz.dalgin || 0) + .16 } };
const DUR = Symbol('süre');
// { hamle, puan (oynayan açısından), liste: [{h, p}], derinlik }
export function dusun(k, { sure = 500, derinlik = 30, dugum = Infinity, tarz = null, rast = Math.random, hepsi = false } = {}) {
  const ben = k.sira, bas = performance.now(); let n = 0; tT.fill(0);
  const tarihce = new Int32Array(4096), katil = [];
  const deg = () => { const p = puanla(k) + (tarz ? huy(k, tarz, ben) * ben : 0); return Math.max(-20000, Math.min(20000, Math.round(p * k.sira))); };
  const bak = () => { if ((++n & 1023) === 0 && performance.now() - bas > sure || n > dugum) throw DUR; };
  const sirala = (l, ilk, kat) => { const q = new Map(); for (const h of l) { const al = Math.abs(k.t[nereye(h)]); q.set(h, h === ilk ? 1e9 : al ? 1e6 + al * 100 - Math.abs(k.t[nereden(h)]) : terfi(h) ? 9e5 + terfi(h) : h === kat ? 8e5 : tarihce[h & 4095]); } return l.sort((a, b) => q.get(b) - q.get(a)); };
  const durul = (a, b, kat) => {
    bak(); if (k.sah[k.sira] < 0) return -MAT; const p = deg(); if (kat > 12) return p; const sah = kat < 3 && k.sahta(); if (!sah) { if (p >= b) return p; if (p > a) a = p; }
    let var_ = false;
    for (const h of sirala(k.sozde(!sah), 0, 0)) { if (!sah && !terfi(h) && p + DEGER[Math.abs(k.t[nereye(h)])] + 200 < a) continue; if (!k.oyna(h)) continue; var_ = true; let q; try { q = -durul(-b, -a, kat + 1); } finally { k.geri(); } if (q >= b) return q; if (q > a) a = q; }
    return sah && !var_ ? -MAT + 50 + kat : a;
  };
  const ara = (d, a, b, kat, bosOk) => {
    bak(); if (kat && (k.yarim >= 100 || k.tekrar() > 1 || k.yetersiz())) return 0;
    const sah = k.sahta(); if (sah) d++; if (d <= 0) return durul(a, b, 0);
    const i = k.h1 & TB - 1; let ilk = 0;
    if (tT[i] && tA[i] === k.h1 && tB[i] === k.h2) { ilk = tH[i]; const p = tP[i]; if (kat && tD[i] >= d && Math.abs(p) < 29000 && (tT[i] === 1 || (tT[i] === 2 && p >= b) || (tT[i] === 3 && p <= a))) return p; }
    if (bosOk && !sah && d >= 3 && k.kural === 'yeni' && k.t.some(x => x * k.sira > P && x * k.sira < S) && deg() >= b) { k.bos(); let p; try { p = -ara(d - 3, -b, -b + 1, kat + 1, false); } finally { k.bosGeri(); } if (p >= b && p < 29000) return p; }
    const l = sirala(k.sozde(), ilk, katil[kat]), a0 = a; let en = -MAT * 2, eh = 0, c = 0;
    for (const h of l) {
      const sakin = !k.t[nereye(h)] && !terfi(h); if (!k.oyna(h)) continue; let p;
      try { c++;
        if (c === 1) p = -ara(d - 1, -b, -a, kat + 1, true);
        else { const kis = c > 4 && d > 2 && sakin && !sah ? (c > 12 ? 2 : 1) : 0; p = -ara(d - 1 - kis, -a - 1, -a, kat + 1, true); if (p > a && (kis || p < b)) p = -ara(d - 1, -b, -a, kat + 1, true); }
      } finally { k.geri(); }
      if (p > en) { en = p; eh = h; } if (p > a) a = p;
      if (a >= b) { if (sakin) { katil[kat] = h; tarihce[h & 4095] += d * d; } break; }
    }
    if (!c) return sah || k.eski ? -MAT + kat : 0;
    tA[i] = k.h1; tB[i] = k.h2; tH[i] = eh; tP[i] = en; tD[i] = d; tT[i] = en >= b ? 2 : en > a0 ? 1 : 3; return en;
  };
  let l = sirala(k.hamleler(), 0, 0).map(h => ({ h, p: -MAT })); if (!l.length) return null;
  const pay = hepsi ? 1e5 : tarz?.pay || 0; let bitmis = l, der = 0;
  try { for (let d = 1; d <= derinlik; d++) {
    const y = []; let en = -MAT * 2;
    for (const m of l) { k.oyna(m.h); let p; try { const alt = Math.max(-MAT * 2, en - pay - 1); p = -ara(d - 1, -MAT * 2, -alt, 1, true); } finally { k.geri(); } y.push({ h: m.h, p }); if (p > en) en = p; }
    y.sort((a, b) => b.p - a.p); l = bitmis = y; der = d; if (Math.abs(en) > 29000 && d > 3 || (l.length === 1 && !hepsi)) break;
  } } catch (e) { if (e !== DUR) throw e; }
  let s = bitmis[0];
  if (tarz && Math.abs(s.p) < 25000) {
    let genis = tarz.pay || 0; const ad = bitmis.filter(x => x.p >= s.p - genis); let w = ad.map(x => Math.exp((x.p - s.p) / Math.max(12, genis / 2))), u = rast() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < ad.length; i++) if ((u -= w[i]) <= 0) { s = ad[i]; break; }
    if (tarz.dalgin && rast() < tarz.dalgin) { const b = bitmis.slice(1, 5); if (b.length) s = b[Math.floor(rast() * b.length)]; }
  }
  return { hamle: s.h, puan: s.p, liste: bitmis, derinlik: der, dugum: n };
}
