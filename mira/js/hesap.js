// Fotoğraf kaydından ölçü satırları ve metraj toplamı.
import { coz, olc, alan, icinde, orta, uzaklik } from './geo.js';
import { pikselOdak } from './exif.js';

export const alanMi = o => o.tur === 'alan' || o.tur === 'dikdortgen';
const kutu = ([a, b]) => { const x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]), y0 = Math.min(a[1], b[1]), y1 = Math.max(a[1], b[1]); return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; };
export const cokgen = (o, c) => { const p = o.p.map(a => c.duzleme(a, o.z || 0)); return o.tur === 'dikdortgen' ? (p.length > 1 ? kutu(p) : p) : p; };
export const alani = (tur, p) => tur === 'dikdortgen' ? Math.abs((p[1][0] - p[0][0]) * (p[1][1] - p[0][1])) : alan(p);
export const kamera = f => { const t = f.tanim, p = pikselOdak(t ? t.f35 : f.f35, f.w, f.h); return t ? { w: f.w, h: f.h, f: p, fGuven: t.fGuven, k1: t.k1, k1Guven: t.k1Guven } : { w: f.w, h: f.h, f: p, fGuven: f.fGuven }; };
export const ekOlculer = f => f.olculer.filter(o => o.tur === 'uzunluk' && o.p.length === 2 && o.gercek > 0 && o.kat).map(o => ({ p: o.p, s: o.s, z: o.z || 0, uz: o.gercek }));
export const cozum = f => f.ref ? coz(kamera(f), f.ref, ekOlculer(f)) : null;
// Fotoğrafın ortasında, ölçülen yüzeyde 1 metrelik uzunluğun payı (yatay ve dikeyin büyüğü)
export function birMetre(c, w, h) { let m = [w / 2, h / 2]; if (!c.onunde(m)) m = orta(c.ref.p); const o = c.duzleme(m); return Math.max(...[[.5, 0], [0, .5]].map(([a, b]) => olc(c, { tur: 'uzunluk', p: [c.goruntuye([o[0] - a, o[1] - b]), c.goruntuye([o[0] + a, o[1] + b])], s: [.8, .8] }).pay)); }
export const tamMi = o => o.p.length >= (o.tur === 'alan' ? 3 : o.tur === 'say' ? 1 : 2);

// Her ölçü için değer, hata payı ve (alanlarda) boşlukları düşülmüş net değer
export function satirlar(f, c = cozum(f)) {
  const tam = f.olculer.filter(tamMi);
  if (!c) return tam.filter(o => o.tur === 'say').map(o => ({ o, v: o.p.length, pay: 0, net: o.p.length, netPay: 0, bosluk: [] }));
  const cok = new Map(tam.map(o => [o, cokgen(o, c)])), ana = tam.filter(o => alanMi(o) && !o.dus), sahip = new Map();
  for (const d of tam) if (d.dus && alanMi(d)) { const m = orta(cok.get(d)); const a = ana.filter(x => icinde(m, cok.get(x))).sort((x, y) => alan(cok.get(x)) - alan(cok.get(y)))[0]; if (a) sahip.set(d, a); }
  return tam.map(o => {
    if (o.tur === 'say') return { o, v: o.p.length, pay: 0, net: o.p.length, netPay: 0, bosluk: [] };
    const { v, pay } = olc(c, o, o.tur === 'uzunluk' ? undefined : p => alani(o.tur, p)), r = { o, v, pay, net: v, netPay: pay, bosluk: [], boslukCokgen: [], cokgen: cok.get(o), sahipsiz: !!o.dus && alanMi(o) && !sahip.has(o) };
    if (o.tur === 'uzunluk' && o.gercek > 0 && o.kat) { r.v = r.net = o.gercek; r.pay = r.netPay = Math.max(.001, o.gercek * .002); }
    if (o.tur === 'dikdortgen') { const [a, b] = o.p.map(q => c.duzleme(q, o.z || 0)); r.en = Math.abs(a[0] - b[0]); r.boy = Math.abs(a[1] - b[1]); r.enPay = olc(c, o, p => Math.abs(p[0][0] - p[1][0])).pay; r.boyPay = olc(c, o, p => Math.abs(p[0][1] - p[1][1])).pay; }
    if (o.tur === 'alan') r.cevre = r.cokgen.reduce((s, p, i, l) => s + uzaklik(p, l[(i + 1) % l.length]), 0);
    if (alanMi(o) && !o.dus) {
      r.bosluk = tam.filter(d => sahip.get(d) === o); r.boslukCokgen = r.bosluk.map(d => cok.get(d));
      if (r.bosluk.length) { // boşluklar aynı fotoğraftan geldiği için hata payı birlikte hesaplanır
        const hep = [o, ...r.bosluk], b = []; let i = 0; for (const x of hep) { b.push([i, i + x.p.length]); i += x.p.length; }
        const n = olc(c, { p: hep.flatMap(x => x.p), s: hep.flatMap(x => x.p.map((_, j) => x.s?.[j] ?? 1.5)), z: o.z || 0 }, p => hep.reduce((t, x, j) => t + (j ? -(x.carpan || 1) : 1) * alani(x.tur, p.slice(...b[j])), 0));
        r.net = Math.max(0, n.v); r.netPay = n.pay;
      }
    }
    return r;
  });
}

const BIRIM = { uzunluk: 'm', alan: 'm²', dikdortgen: 'm²', say: 'adet', hacim: 'm³', adet: 'adet' };
// fotolar + elle girilenler → kalem kalem toplam. Aynı fotoğraftaki paylar toplanır (hataları birlikte yürür), fotoğraflar arası karekökle birleşir.
export function metraj(fotolar, eller, hazir = f => satirlar(f)) {
  const m = new Map(), koy = (ad, birim, s) => { const k = birim + '|' + ad.trim().toLocaleLowerCase('tr'); let g = m.get(k); if (!g) m.set(k, g = { ad: ad.trim(), birim, toplam: 0, satir: [], pay: new Map() }); g.toplam += s.miktar; g.satir.push(s); g.pay.set(s.kaynak, (g.pay.get(s.kaynak) || 0) + s.pay); };
  const uyari = [];
  for (const f of fotolar) for (const r of hazir(f)) {
    if (r.sahipsiz) uyari.push(`${f.ad}: “${r.o.ad}” düşülecek diye işaretli ama bir alanın içinde değil, hesaba girmedi.`);
    if (r.o.dus) continue; const n = r.o.carpan || 1; if (!Number.isFinite(r.net)) continue;
    koy(r.o.ad, BIRIM[r.o.tur], { kaynak: f.id, foto: f, o: r.o, tek: r.net, brut: r.v, bosluk: r.bosluk.length, carpan: n, miktar: r.net * n, pay: Number.isFinite(r.netPay) ? r.netPay * n : 0, belirsiz: !Number.isFinite(r.netPay) });
  }
  for (const e of eller) koy(e.ad, BIRIM[e.tur], { kaynak: e.id, el: e, tek: e.v, brut: e.v, bosluk: 0, carpan: e.carpan || 1, miktar: e.v * (e.carpan || 1), pay: (e.pay || 0) * (e.carpan || 1) });
  return { kalemler: [...m.values()].map(g => ({ ...g, pay: Math.sqrt([...g.pay.values()].reduce((s, v) => s + v * v, 0)) })).sort((a, b) => a.ad.localeCompare(b.ad, 'tr')), uyari };
}
