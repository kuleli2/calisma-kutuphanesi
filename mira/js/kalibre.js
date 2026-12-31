// Telefonu tanıma: eni boyu metreyle ölçülmüş bir dikdörtgenin birkaç fotoğrafından kameranın gerçek odağı ve mercek bükülmesi.
import { coz, durum, olc, tersN, uzaklik } from './geo.js';
const ONCE_F = .1, ONCE_K = .015;            // işe başlarken bilinenler: etiket odağı ±%10, bükülme ±0,015
export const TABAN_F = .01, TABAN_K = .002; // netleme ve titreşim önleme odağı her karede biraz oynatır: pay bundan küçük gösterilmez
export const ENAZ = 4, ENCOK = 8;

/* cekimler: [{foto: {w, h, f}, p: [4 köşe], s, kenar: [4 × noktalar] | null}]
   kenar varsa köşe yerine kenar üstündeki noktalar kullanılır; bulunamayan kenarın (null) iki köşesi işaretlendiği gibi alınır.
   Dönen: {oran, k1, fGuven, k1Guven, sis, tek: her fotoğrafın hatası, aci: çekim açıları, en, boy: fotoğraflara en iyi uyan ölçü} ya da null */
export function tani(cekimler, en, boy, pay = .002) {
  const C = []; for (const c of cekimler) { const y = coz({ ...c.foto, fGuven: .05, k1Guven: ONCE_K }, { tur: 'dortgen', p: c.p, en, boy, s: Math.max(1.5, c.s || 0), pay }); if (!y) return null; C.push({ ...c, R0: y.R, t: y.t, aci: y.aci }); }
  const n = C.length, M = 4 + 6 * n; let x = [0, 0, Math.log(en), Math.log(boy), ...C.flatMap(c => [0, 0, 0, ...c.t])]; if (!n) return null;
  // Bir fotoğrafın artıkları: kenar noktalarının, modelin çizdiği kenara uzaklığı
  const artik = (c, i, x) => {
    const d = durum(c.foto, c.R0, [...x.slice(4 + 6 * i, 10 + 6 * i), x[0], x[1], x[2], x[3]]), K = [[0, 0], [d.en, 0], [d.en, d.boy], [0, d.boy]], r = []; if (K.some(k => d.derin(k) <= 0)) return null;
    K.forEach((a, j) => {
      if (!c.kenar?.[j] || !c.kenar[(j + 3) % 4]) { const g = d.goruntuye(a), s = Math.max(1, c.s || 1.5); r.push((g[0] - c.p[j][0]) / s, (g[1] - c.p[j][1]) / s); }
      const l = c.kenar?.[j]; if (l) { const b = K[(j + 1) % 4], s = c.ks || .6; for (const q of l) { const m = d.duzleme(q), u = j % 2 ? [a[0], m[1]] : [m[0], a[1]], g = d.goruntuye(u), v = d.goruntuye(j % 2 ? [a[0], m[1] + (b[1] - a[1]) * .01] : [m[0] + (b[0] - a[0]) * .01, a[1]]), L = uzaklik(g, v); r.push(((v[0] - g[0]) * (q[1] - g[1]) - (v[1] - g[1]) * (q[0] - g[0])) / L / s); } }
    }); return r;
  };
  const once = x => [x[0] / ONCE_F, x[1] / ONCE_K, (Math.exp(x[2]) - en) / pay, (Math.exp(x[3]) - boy) / pay], kare = r => r.reduce((s, v) => s + v * v, 0);
  const hepsi = x => { let t = kare(once(x)); for (let i = 0; i < n; i++) { const r = artik(C[i], i, x); if (!r) return Infinity; t += kare(r); } return t; };
  const adimB = (x, j) => j > 6 && (j - 4) % 6 > 2 ? 1e-5 * Math.abs(x[4 + 6 * Math.floor((j - 4) / 6) + 5]) : 1e-5;
  const denk = x => { // JᵀJ ve Jᵀr; her fotoğraf yalnız ortak dört bilinmeyene ve kendi altısına bağlı
    const A = Array.from({ length: M }, () => Array(M).fill(0)), g = Array(M).fill(0), kat = (ix, f) => { const r = f(x); if (!r) return false; let tamam = true; const J = ix.map(j => { const h = adimB(x, j), a = [...x], b = [...x]; a[j] += h; b[j] -= h; const p = f(a), q = f(b); if (!p || !q) { tamam = false; return r.map(() => 0); } return p.map((v, i) => (v - q[i]) / (2 * h)); }); ix.forEach((a, i) => { ix.forEach((b, j) => { let t = 0; for (let k = 0; k < r.length; k++) t += J[i][k] * J[j][k]; A[a][b] += t; }); let t = 0; for (let k = 0; k < r.length; k++) t += J[i][k] * r[k]; g[a] += t; }); return tamam; };
    kat([0, 1, 2, 3], once); for (let i = 0; i < n; i++) if (!kat([0, 1, 2, 3, ...Array.from({ length: 6 }, (_, k) => 4 + 6 * i + k)], y => artik(C[i], i, y))) return null; return [A, g]; };
  let son = hepsi(x), l = 1e-3; if (!Number.isFinite(son)) return null;
  for (let tur = 0; tur < 40; tur++) { const d = denk(x); if (!d) return null; const [A, g] = d; let ok = false, fark = 0; for (let k = 0; k < 10; k++) { const T = tersN(A.map((a, i) => a.map((v, j) => i === j ? v * (1 + l) : v))); if (!T) return null; const y = x.map((v, i) => v - T[i].reduce((s, w, j) => s + w * g[j], 0)), h = hepsi(y); if (h < son) { fark = son - h; x = y; son = h; l = Math.max(1e-9, l / 8); ok = true; break; } l *= 6; } if (!ok || fark < 1e-6) break; }
  const d = denk(x), S = d && tersN(d[0]); if (!S) return null; const tek = C.map((c, i) => { const r = artik(c, i, x); return Math.sqrt(kare(r) / r.length); }), sd = C.reduce((s, c, i) => s + artik(c, i, x).length - 6, 0);
  const sis = Math.max(1, Math.sqrt(son / Math.max(1, sd))); // uyum beklenenden kötüyse pay da büyür
  return { oran: Math.exp(x[0]), k1: x[1], fGuven: Math.hypot(Math.sqrt(S[0][0]) * sis, TABAN_F), k1Guven: Math.hypot(Math.sqrt(S[1][1]) * sis, TABAN_K), sis, tek, aci: C.map(c => c.aci), en: Math.exp(x[2]), boy: Math.exp(x[3]) };
}

// Tanımayı kendi fotoğraflarında dener: her fotoğraf için kamera ötekilerden öğrenilir, boy yalnız enden hesaplanıp metreyle ölçülenle karşılaştırılır.
export function sina(cekimler, en, boy, guven = .03) {
  return cekimler.map((c, i) => {
    const t = tani(cekimler.filter((_, j) => j !== i), en, boy), ref = { tur: 'dortgen', p: c.p, en, boy: null, s: c.s || 1.5 }, bak = k => { const y = coz({ ...c.foto, ...k }, ref); return y && olc(y, { tur: 'uzunluk', p: [c.p[0], c.p[3]], s: [c.s || 1.5, c.s || 1.5] }); };
    const a = bak({ fGuven: guven }), b = t && bak({ f: c.foto.f * t.oran, fGuven: t.fGuven, k1: t.k1, k1Guven: t.k1Guven }); return a && b ? { once: a.v - boy, sonra: b.v - boy, oncePay: a.pay, sonraPay: b.pay } : null;
  }).filter(Boolean);
}

/* Tanımanın bütünü: hesap, tutarlılık denetimi ve deneme.
   Dönen: {tamam: true, ...tani, deneme} ya da {tamam: false, neden, ...}
   neden: 'ters' en ile boy yer değişmiş · 'olcu' yazılan ölçü oranı tutmuyor · 'foto' bir fotoğraf uymuyor (no) · 'aci' yeterince yandan çekim yok · 'uyum' */
export function tanit(cekimler, en, boy, guven) {
  const olmaz = (neden, ek) => ({ tamam: false, neden, ...ek }), kay = t => Math.abs(Math.log(t.en / t.boy) - Math.log(en / boy)), sinir = .0025 * Math.hypot(1 / en, 1 / boy) + .004;
  const t = tani(cekimler, en, boy); if (!t || kay(t) > sinir) { const u = tani(cekimler, boy, en); if (u && Math.abs(Math.log(u.en / u.boy) - Math.log(boy / en)) < sinir && u.sis < 3) return olmaz('ters'); }
  if (!t) return olmaz('uyum');
  const orta = [...t.tek].sort((a, b) => a - b)[t.tek.length >> 1], kotu = Math.max(...t.tek), no = t.tek.indexOf(kotu); if (kotu > 2 && kotu > 2.2 * orta) return olmaz('foto', { no });
  if (t.aci.filter(a => a >= 18).length < 2 || t.fGuven > .025) return olmaz('aci');
  if (kay(t) > sinir) { const o = serbest(cekimler, en, boy); return olmaz('olcu', { en: boy * o, boy: en / o }); }
  if (t.sis > 3 || Math.abs(Math.log(t.oran)) > .2) return olmaz('uyum');
  return { tamam: true, ...t, deneme: sina(cekimler, en, boy, guven) };
}
// En/boy oranını yazılan ölçüye bağlı kalmadan fotoğraflardan bulur (yazılan ölçü yanlış görününce).
const serbest = (c, en, boy) => { const t = tani(c, en, boy, .2 * Math.min(en, boy)); return t ? t.en / t.boy : en / boy; };
