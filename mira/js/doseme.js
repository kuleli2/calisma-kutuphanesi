// Bir alana seramik, tuğla, boya giydirme ve malzeme hesabı. Uzunluklar metre.
import { alan, kirp } from './geo.js';
export const DESENLER = { duz: 'Düz', yarim: 'Yarım kaydırma', ucte: 'Üçte bir kaydırma', dik: 'Dikey kaydırma', balik: 'Balıksırtı' };
const SINIR = 30000;

// o: {en, boy, derz, desen, bas:[x,y]}  Dönen parçalar: {p:[4 köşe], oran:0..1}
export function dose(cerceve, bosluklar, o) {
  const j = o.derz || 0, W = o.en + j, H = o.boy + j; if (!(o.en > .005 && o.boy > .005)) return null;
  const xs = cerceve.map(p => p[0]), ys = cerceve.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), [bx, by] = o.bas || [x0, y0];
  if ((x1 - x0) * (y1 - y0) / (W * H) > SINIR) return { cok: true };
  const p = [], kut = (x, y, w, h) => { if (x + w <= x0 || y + h <= y0 || x >= x1 || y >= y1) return; const k = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], c = kirp(cerceve, k); if (c.length < 3) return; let a = alan(c); if (a < 1e-9) return; for (const b of bosluklar) { const e = kirp(b, k); if (e.length > 2) a -= alan(e); } const r = a / (w * h); if (r > .004) p.push({ p: k, oran: Math.min(1, r) }); };
  if (o.desen === 'balik') {
    const L = Math.max(W, H), S = Math.min(W, H), l = L - j, s = S - j, a = (x1 - x0 + y1 - y0 + 4 * L); const cx = (x0 + x1) / 2 - bx, cy = (y0 + y1) / 2 - by, m0 = Math.round((cx + cy) / (2 * S)), n0 = Math.round((cx - cy) / (2 * L)), M = Math.ceil(a / (2 * S)), N = Math.ceil(a / (2 * L));
    for (let m = m0 - M; m <= m0 + M; m++) for (let n = n0 - N; n <= n0 + N; n++) { const x = bx + m * S + n * L, y = by + m * S - n * L; kut(x, y, l, s); kut(x - S, y, s, l); }
  } else {
    const dik = o.desen === 'dik', kay = o.desen === 'yarim' || dik ? 2 : o.desen === 'ucte' ? 3 : 1;
    const i0 = Math.floor((x0 - bx) / W) - 1, i1 = Math.ceil((x1 - bx) / W) + 1, j0 = Math.floor((y0 - by) / H) - 1, j1 = Math.ceil((y1 - by) / H) + 1, mod = (a, n) => ((a % n) + n) % n;
    for (let y = j0; y <= j1; y++) for (let x = i0; x <= i1; x++) kut(bx + x * W + (dik ? 0 : mod(y, kay) / kay * W), by + y * H + (dik ? mod(x, kay) / kay * H : 0), o.en, o.boy);
  }
  return { p, tam: p.filter(k => k.oran > .998).length, kesik: p.filter(k => k.oran <= .998).length, ince: p.filter(k => k.oran < .2).length };
}
export function siparis({ tam, kesik }, fire, kutuda) { const adet = tam + kesik, gerekli = Math.ceil(adet * (1 + fire / 100) - 1e-9); return { adet, gerekli, kutu: kutuda > 0 ? Math.ceil(gerekli / kutuda) : null }; }
export const boya = (m2, kat, verim) => m2 * kat / verim;
