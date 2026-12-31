// Görüntüde köşe ve kenar bulma. Gri görüntü: {w, h, d}
import { uzaklik, alan, sirala, disbukey, tersN } from './geo.js';

export function griYap(rgba, w, h) { const d = new Uint8ClampedArray(w * h); for (let i = 0, j = 0; i < d.length; i++, j += 4) d[i] = (rgba[j] * 77 + rgba[j + 1] * 150 + rgba[j + 2] * 29) >> 8; return { w, h, d }; }
const al = (g, x, y) => { x = Math.max(0, Math.min(g.w - 1.001, x)); y = Math.max(0, Math.min(g.h - 1.001, y)); const a = x | 0, b = y | 0, u = x - a, v = y - b, i = b * g.w + a, d = g.d; return (d[i] * (1 - u) + d[i + 1] * u) * (1 - v) + (d[i + g.w] * (1 - u) + d[i + g.w + 1] * u) * v; };

// Noktayı yakınındaki gerçek köşeye oturtur (piksel altı). Belirgin köşe yoksa null.
export function koseyeOturt(g, p, r = 10) {
  let en = 0, bas = null; const X = Math.round(p[0]), Y = Math.round(p[1]), k = 3;
  const gx = (x, y) => (al(g, x + 1, y) - al(g, x - 1, y)) / 2, gy = (x, y) => (al(g, x, y + 1) - al(g, x, y - 1)) / 2;
  const n = 2 * (r + k) + 1, GX = new Float32Array(n * n), GY = new Float32Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { GX[j * n + i] = gx(X - r - k + i, Y - r - k + j); GY[j * n + i] = gy(X - r - k + i, Y - r - k + j); }
  for (let j = k; j < n - k; j++) for (let i = k; i < n - k; i++) {
    const u = i - k - r, v = j - k - r; if (u * u + v * v > r * r) continue; let a = 0, b = 0, c = 0;
    for (let q = -k; q <= k; q++) for (let s = -k; s <= k; s++) { const o = (j + q) * n + i + s, x = GX[o], y = GY[o]; a += x * x; b += x * y; c += y * y; }
    const kk = Math.sqrt(((a - c) / 2) ** 2 + b * b), e = (a + c) / 2 - kk; if (e < .1 * ((a + c) / 2 + kk)) continue; const m = e * (1 - .4 * Math.hypot(u, v) / r); if (m > en) { en = m; bas = [X + u, Y + v]; }
  }
  if (!bas || en / 49 < 12) return null; // düz yüzey ya da yalnız kenar
  let c = bas; for (let t = 0; t < 20; t++) {
    let a = 0, b = 0, d = 0, e = 0, f = 0; const w = 5;
    for (let j = -w; j <= w; j++) for (let i = -w; i <= w; i++) { const x = c[0] + i, y = c[1] + j, u = gx(x, y), v = gy(x, y), s = Math.exp(-(i * i + j * j) / (w * w)); const uu = u * u * s, uv = u * v * s, vv = v * v * s; a += uu; b += uv; d += vv; e += uu * x + uv * y; f += uv * x + vv * y; }
    const D = a * d - b * b; if (Math.abs(D) < 1e-6) return null; const y = [(d * e - b * f) / D, (a * f - b * e) / D], m = uzaklik(y, c); c = y; if (uzaklik(c, bas) > 6) return null; if (m < .02) break;
  }
  return uzaklik(c, p) <= r + 2 ? c : null;
}

const dogru = n => { // ağırlıklı en küçük kareler, aykırıları ayıklayarak
  let w = n.map(() => 1), s = null; for (let t = 0; t < 8; t++) { let W = 0, x = 0, y = 0; n.forEach((p, i) => { W += w[i]; x += w[i] * p[0]; y += w[i] * p[1]; }); if (W < 1e-9) return null; x /= W; y /= W; let a = 0, b = 0, c = 0; n.forEach((p, i) => { const u = p[0] - x, v = p[1] - y; a += w[i] * u * u; b += w[i] * u * v; c += w[i] * v * v; }); const q = .5 * Math.atan2(2 * b, a - c), N = [-Math.sin(q), Math.cos(q)]; s = { n: N, c: N[0] * x + N[1] * y }; const r = n.map(p => Math.abs(N[0] * p[0] + N[1] * p[1] - s.c)), o = Math.max(.3, [...r].sort((a, b) => a - b)[r.length >> 1] * 1.5); w = r.map(v => 1 / (1 + (v / o) ** 2) ** 2); s.orta = o; } return s;
};
const kesis = (a, b) => { const d = a.n[0] * b.n[1] - a.n[1] * b.n[0]; return Math.abs(d) < 1e-6 ? null : [(a.c * b.n[1] - b.c * a.n[1]) / d, (a.n[0] * b.c - b.n[0] * a.c) / d]; };

// Bir kenar boyunca, çizgiye dik bakarak bulunan kenar noktaları (piksel altı)
function kenarTara(g, a, b, ara) {
    const L = uzaklik(a, b); if (L < 12) return null; const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-u[1], u[0]], r = ara ?? Math.max(4, Math.min(24, L * .05)), N = Math.min(80, Math.max(12, L / 3 | 0)), s = [];
    for (let k = 0; k < N; k++) {
      const t = .08 + .84 * k / (N - 1), x = a[0] + u[0] * L * t, y = a[1] + u[1] * L * t, v = []; for (let d = -r - 1; d <= r + 1; d++) { let o = 0; for (const e of [-1, 0, 1]) o += al(g, x + n[0] * d + u[0] * e, y + n[1] * d + u[1] * e); v.push(o / 3); }
      let en = 0, j = -1; for (let i = 1; i < v.length - 1; i++) { const e = Math.abs(v[i + 1] - v[i - 1]) * (1 - .35 * Math.abs(i - r - 1) / r); if (e > en) { en = e; j = i; } }
      if (en < 6 || j < 2 || j > v.length - 3) continue; const f = i => Math.abs(v[i + 1] - v[i - 1]), l = f(j - 1), c = f(j), h = f(j + 1), pay = l - 2 * c + h, d = j - r - 1 + (pay ? Math.max(-.5, Math.min(.5, .5 * (l - h) / pay)) : 0); s.push([x + n[0] * d, y + n[1] * d]);
    }
    return s.length < N * .45 ? null : s;
}
// Kabaca konmuş dörtgeni kenar çizgilerine oturtur; köşe, kenarların kesişimidir.
export function kenaraOturt(g, q, ara) {
  const m = [0, 1, 2, 3].map(i => { const s = kenarTara(g, q[i], q[(i + 1) % 4], ara), e = s && dogru(s); return e && e.orta < 2.5 ? e : null; });
  if (m.some(x => !x)) return null; const s = [0, 1, 2, 3].map(i => kesis(m[(i + 3) % 4], m[i])); const sinir = (ara ?? 24) * 2.5;
  return s.every((p, i) => p && uzaklik(p, q[i]) < sinir) && disbukey(s) ? s : null;
}

// Dört kenarın noktaları; kol, menteşe, gölge gibi kenardan sapanlar ayıklanır. Seçilemeyen kenar null döner.
export function kenarNoktalari(g, q, ara) {
  return [0, 1, 2, 3].map(i => {
    let s = kenarTara(g, q[i], q[(i + 1) % 4], ara); if (!s) return null; const e = dogru(s); if (!e) return null; const f = p => e.n[0] * p[0] + e.n[1] * p[1] - e.c, t = [-e.n[1], e.n[0]], k = s.length, u = s.map(p => t[0] * p[0] + t[1] * p[1]), u0 = Math.min(...u), un = Math.max(...u) - u0 || 1;
    // Mercek kenarı hafif bükebilir: sapma, ağırlıklı bir yaya göre ölçülür.
    let w = Array(k).fill(1), r = null, o = 1; for (let d = 0; d < 8; d++) { const A = Array.from({ length: 3 }, () => [0, 0, 0]), B = [0, 0, 0]; s.forEach((p, j) => { const v = 2 * (u[j] - u0) / un - 1, z = [1, v, v * v]; for (let a = 0; a < 3; a++) { B[a] += w[j] * z[a] * f(p); for (let b = 0; b < 3; b++) A[a][b] += w[j] * z[a] * z[b]; } }); const T = tersN(A); if (!T) return null; const c = T.map(a => a[0] * B[0] + a[1] * B[1] + a[2] * B[2]); r = s.map((p, j) => { const v = 2 * (u[j] - u0) / un - 1; return Math.abs(f(p) - c[0] - c[1] * v - c[2] * v * v); }); o = Math.max(.3, [...r].sort((a, b) => a - b)[k >> 1] * 1.5); w = r.map(v => 1 / (1 + (v / o) ** 2) ** 2); }
    s = s.filter((_, j) => r[j] < Math.max(1, 2.5 * o)); return o < 2 && s.length >= Math.max(8, k * .6) ? s : null;
  });
}

const govde = n => { n.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const y = l => { const h = []; for (const p of l) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (p[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (p[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(p); } h.pop(); return h; }; return [...y(n), ...y([...n].reverse())]; };
// Dışbükey gövdeyi, en az alan ekleyen kenarları kaldıra kaldıra dört kenara indirir.
function dorde(h) {
  h = [...h]; while (h.length > 4) {
    let en = Infinity, k = -1, y = null; for (let i = 0; i < h.length; i++) { const a = h[(i + h.length - 1) % h.length], b = h[i], c = h[(i + 1) % h.length], d = h[(i + 2) % h.length], e = [b[0] - a[0], b[1] - a[1]], f = [c[0] - d[0], c[1] - d[1]], D = e[0] * f[1] - e[1] * f[0]; if (Math.abs(D) < 1e-9) continue; const t = ((c[0] - b[0]) * f[1] - (c[1] - b[1]) * f[0]) / D, s = ((c[0] - b[0]) * e[1] - (c[1] - b[1]) * e[0]) / D; if (t < 0 || s < 0) continue; const p = [b[0] + e[0] * t, b[1] + e[1] * t], A = alan([b, p, c]); if (A < en) { en = A; k = i; y = p; } }
    if (!y) return null; const j = (k + 1) % h.length; h[k] = y; h.splice(j, 1);
  }
  return h.length === 4 ? h : null;
}
// Dokunulan yerdeki tek renkli dörtgeni (kâğıt, seramik, kapı) bulur. rgba küçültülmüş görüntüdür.
export function dortgenBul(rgba, w, h, [sx, sy]) {
  sx = Math.round(sx); sy = Math.round(sy); if (sx < 3 || sy < 3 || sx > w - 4 || sy > h - 4) return null;
  const renk = [0, 0, 0]; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) for (let c = 0; c < 3; c++) renk[c] += rgba[((sy + j) * w + sx + i) * 4 + c] / 25;
  let en = null; for (const T of [8, 12, 17, 24, 33, 45, 60]) {
    const gor = new Uint8Array(w * h), y = [sy * w + sx]; gor[y[0]] = 1; const sol = new Int32Array(h).fill(w), sag = new Int32Array(h).fill(-1); let n = 0, kenar = 0;
    while (y.length) { const o = y.pop(), x = o % w, r = o / w | 0; n++; if (x < sol[r]) sol[r] = x; if (x > sag[r]) sag[r] = x; if (!x || !r || x === w - 1 || r === h - 1) { if (++kenar > 4) break; continue; }
      for (const k of [o - 1, o + 1, o - w, o + w]) if (!gor[k]) { const i = k * 4, a = Math.abs(rgba[i] - renk[0]), b = Math.abs(rgba[i + 1] - renk[1]), c = Math.abs(rgba[i + 2] - renk[2]); if (Math.max(a, b, c) < T) { gor[k] = 1; y.push(k); } } }
    if (kenar > 4) break; if (n < 60) continue; const nk = []; for (let r = 0; r < h; r++) if (sag[r] >= 0) nk.push([sol[r] - .5, r - .5], [sol[r] - .5, r + .5], [sag[r] + .5, r - .5], [sag[r] + .5, r + .5]); const G = govde(nk), q = G.length >= 4 && dorde(G); if (!q || !disbukey(q)) continue;
    const gA = alan(G), qA = alan(q), puan = gA / qA * Math.min(1, n / gA / .8); if (gA / qA > .93 && n / gA > .55 && (!en || puan > en.puan + .005)) en = { q: sirala(q), puan };
  }
  return en && en.puan > .85 ? en.q : null;
}
