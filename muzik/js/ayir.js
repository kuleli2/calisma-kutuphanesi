// Karaoke: Spleeter modeli (MIT) şarkıyı "vokal" ve "müzik" diye iki tahmine ayırır, burada yalnız müziğin payı bırakılır.
import { fftKur } from './vokal.js';
const N = 4096, A = 1024, T = 512, F = 1024, KENAR = 32, ADIM = T - 2 * KENAR; // komşu parçalar biner, ek yeri duyulmaz
const fft = fftKur(N), pen = Float64Array.from({ length: N }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / N));
// Müziğin payı. Dik geçişli: vokal baskınsa kısar, içinde az vokal izi görünen müziğe dokunmaz (yumuşak pay sesi perdeliyordu). 90 Hz altındaki bas hep kalır.
export function pay(v, a, f, kuvvet) { const u = v * v * kuvvet / (a * a + 1e-10), z = Math.max(0, Math.min(1, (f * 10.77 - 90) / 80)); return 1 - z * (1 - 1 / (1 + u * u)); }
export const parcaSayisi = n => Math.max(1, Math.ceil(Math.ceil((n + N) / A) / ADIM));
// calistir: Float32Array(2*512*1024) büyüklük → { v, a } aynı boyda tahminler
export async function ayir(L, R, calistir, ilerle = () => {}, kuvvet = 2, hedef = null) { // hedef: verilirse pay, L-R yerine bu kanallara uygulanır
  const n = L.length, top = Math.ceil((n + N) / A), p = parcaSayisi(n), oL = new Float32Array(n), oR = new Float32Array(n), x = new Float64Array(N), y = new Float64Array(N), H = N / 2;
  const sx = new Float32Array(T * N), sy = new Float32Array(T * N), g = new Float32Array(2 * (H + 1)), k = 1 / (N * 1.5);
  for (let b = 0; b < p; b++) {
    const ilk = b * ADIM - KENAR, gir = new Float32Array(2 * T * F);
    for (let t = 0; t < T; t++) {
      const s = (ilk + t) * A - N + A; for (let i = 0; i < N; i++) { const j = s + i, v = j >= 0 && j < n; x[i] = v ? L[j] * pen[i] : 0; y[i] = v ? R[j] * pen[i] : 0; }
      fft(x, y, 1); if (!hedef) { sx.set(x, t * N); sy.set(y, t * N); } // iki kanal tek dönüşümde
      for (let f = 0; f < F; f++) { const m = (N - f) % N; gir[t * F + f] = Math.hypot(x[f] + x[m], y[f] - y[m]) / 2; gir[(T + t) * F + f] = Math.hypot(y[f] + y[m], x[m] - x[f]) / 2; }
      if (hedef) { for (let i = 0; i < N; i++) { const j = s + i, v = j >= 0 && j < n; x[i] = v ? hedef[0][j] * pen[i] : 0; y[i] = v ? hedef[1][j] * pen[i] : 0; } fft(x, y, 1); sx.set(x, t * N); sy.set(y, t * N); }
    }
    const { v, a } = await calistir(gir);
    for (let t = KENAR; t < T - KENAR; t++) {
      const c = ilk + t; if (c >= top) break;
      for (let q = 0; q < 2; q++) { const o = (q * T + t) * F, d = q * (H + 1); let ust = 0; for (let f = 0; f < F; f++) { const h = pay(v[o + f], a[o + f], f, kuvvet); g[d + f] = h; if (f >= 824) ust += h; } g.fill(ust / 200, d + F, d + H + 1); } // model 11 kHz üstünü görmez
      const r = t * N; for (let i = 0; i < N; i++) { x[i] = sx[r + i]; y[i] = sy[r + i]; }
      for (let f = 0; f <= H; f++) {
        const m = (N - f) % N, l = g[f], w = g[H + 1 + f], ar = (x[f] + x[m]) / 2 * l, ai = (y[f] - y[m]) / 2 * l, br = (y[f] + y[m]) / 2 * w, bi = (x[m] - x[f]) / 2 * w;
        x[f] = ar - bi; y[f] = ai + br; x[m] = ar + bi; y[m] = br - ai;
      }
      fft(x, y, -1); const s = c * A - N + A; for (let i = Math.max(0, -s), son = Math.min(N, n - s); i < son; i++) { oL[s + i] += x[i] * pen[i] * k; oR[s + i] += y[i] * pen[i] * k; }
    }
    ilerle((b + 1) / p);
  }
  return [oL, oR];
}
