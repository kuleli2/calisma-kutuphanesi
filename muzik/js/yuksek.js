// Yüksek kalite: MDX-Net "Inst HQ 3" modeli müziği dalga biçimiyle birlikte tahmin eder. Ekran kartında çalışır, parçalar kenarlarından biner.
import { fftKur } from './vokal.js';
const N = 6144, A = 1024, F = 3072, fft = fftKur(N), pen = Float64Array.from({ length: N }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / N));
// calistir: Float32Array(4*3072*T) [solGerçek, solSanal, sağGerçek, sağSanal] → aynı boyda müzik tahmini
export async function ayirYuksek(L, R, calistir, ilerle = () => {}, T = 128) {
  const kenar = T >> 3, adim = T - 2 * kenar, n = L.length, top = Math.ceil((n + N) / A), p = Math.ceil(top / adim), oL = new Float32Array(n), oR = new Float32Array(n), x = new Float64Array(N), y = new Float64Array(N), k = 1 / (N * 2.25), B = F * T;
  for (let b = 0; b < p; b++) {
    const ilk = b * adim - kenar, g = new Float32Array(4 * B);
    for (let t = 0; t < T; t++) {
      const s = (ilk + t) * A - N + A; for (let i = 0; i < N; i++) { const j = s + i, v = j >= 0 && j < n; x[i] = v ? L[j] * pen[i] : 0; y[i] = v ? R[j] * pen[i] : 0; }
      fft(x, y, 1); for (let f = 0; f < F; f++) { const m = (N - f) % N, o = f * T + t; g[o] = (x[f] + x[m]) / 2; g[B + o] = (y[f] - y[m]) / 2; g[2 * B + o] = (y[f] + y[m]) / 2; g[3 * B + o] = (x[m] - x[f]) / 2; }
    }
    const c = await calistir(g, T);
    for (let t = kenar; t < T - kenar && ilk + t < top; t++) {
      x.fill(0); y.fill(0); x[0] = c[t]; y[0] = c[2 * B + t];
      for (let f = 1; f < F; f++) { const o = f * T + t, ar = c[o], ai = c[B + o], br = c[2 * B + o], bi = c[3 * B + o]; x[f] = ar - bi; y[f] = ai + br; x[N - f] = ar + bi; y[N - f] = br - ai; }
      fft(x, y, -1); const s = (ilk + t) * A - N + A; for (let i = Math.max(0, -s), son = Math.min(N, n - s); i < son; i++) { oL[s + i] += x[i] * pen[i] * k; oR[s + i] += y[i] * pen[i] * k; }
    }
    ilerle((b + 1) / p);
  }
  return [oL, oR];
}
