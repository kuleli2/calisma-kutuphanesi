// Karaoke: vokal çoğu kayıtta iki kanala eşit, yani tam ortaya yerleştirilir. Her frekansta ortada duran ses bulunup kısılır.
const N = 4096, A = 1024;
const cosT = Float64Array.from({ length: N / 2 }, (_, i) => Math.cos(2 * Math.PI * i / N)), sinT = Float64Array.from({ length: N / 2 }, (_, i) => Math.sin(2 * Math.PI * i / N));
const ters = Uint16Array.from({ length: N }, (_, i) => { let r = 0; for (let b = 1; b < N; b <<= 1) { r = r << 1 | i & 1; i >>= 1; } return r; });
const pen = Float64Array.from({ length: N }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / N));
export function fft(x, y, yon) {
  for (let i = 0; i < N; i++) { const j = ters[i]; if (j > i) { let t = x[i]; x[i] = x[j]; x[j] = t; t = y[i]; y[i] = y[j]; y[j] = t; } }
  for (let b = 2; b <= N; b <<= 1) { const h = b >> 1, s = N / b; for (let k = 0; k < h; k++) { const c = cosT[k * s], d = -yon * sinT[k * s]; for (let i = k; i < N; i += b) { const j = i + h, p = x[j] * c - y[j] * d, q = x[j] * d + y[j] * c; x[j] = x[i] - p; y[j] = y[i] - q; x[i] += p; y[i] += q; } } }
}
// Stereo sayılmayacak kadar aynı olan kanallarda vokal ayrılamaz.
export function tekKanal(L, R) { let f = 0, t = 0; for (let i = 0; i < L.length; i += 7) { f += (L[i] - R[i]) ** 2; t += L[i] ** 2 + R[i] ** 2; } return f < t * .0015; }
export function sozsuz(L, R, oran, ilerle = () => {}) {
  const n = L.length, x = new Float64Array(N), y = new Float64Array(N), g = new Float32Array(N / 2 + 1).fill(1), yeni = new Float32Array(N / 2 + 1), oL = new Float32Array(n + 2 * N), oR = new Float32Array(n + 2 * N), agir = new Float32Array(N / 2 + 1), rampa = (f, a, b) => Math.max(0, Math.min(1, (f - a) / (b - a)));
  for (let k = 0; k <= N / 2; k++) { const f = k * oran / N; agir[k] = rampa(f, 110, 190) * (1 - .75 * rampa(f, 7500, 11000)); } // bas ve ziller korunur
  const top = Math.ceil((n + N) / A);
  for (let c = 0; c < top; c++) {
    const s = c * A - N + A; for (let i = 0; i < N; i++) { const j = s + i, v = j >= 0 && j < n; x[i] = v ? L[j] * pen[i] : 0; y[i] = v ? R[j] * pen[i] : 0; }
    fft(x, y, 1); // iki kanal tek dönüşümde
    for (let k = 0; k <= N / 2; k++) {
      const m = (N - k) % N, a = (x[k] + x[m]) / 2, b = (y[k] - y[m]) / 2, p = (y[k] + y[m]) / 2, q = (x[m] - x[k]) / 2, e = a * a + b * b + p * p + q * q, u = e > 1e-12 ? 2 * (a * p + b * q) / e : 0, o = rampa(u, .72, .97); yeni[k] = 1 - agir[k] * o * .97;
    }
    for (let k = 1; k < N / 2; k++) { const h = (yeni[k - 1] + 2 * yeni[k] + yeni[k + 1]) / 4; g[k] += (h - g[k]) * (h < g[k] ? .75 : .4); } // ani açılıp kapanma cızırtı yapar
    for (let k = 1; k < N / 2; k++) { const v = g[k]; x[k] *= v; y[k] *= v; x[N - k] *= v; y[N - k] *= v; }
    fft(x, y, -1); for (let i = 0; i < N; i++) { const j = s + i + N; if (j < oL.length && j >= 0) { oL[j] += x[i] * pen[i]; oR[j] += y[i] * pen[i]; } }
    if (c % 200 === 0) ilerle(c / top);
  }
  const k = 1 / (N * 1.5); let gi = 0, ci = 0; for (let i = 0; i < n; i++) { gi += L[i] ** 2 + R[i] ** 2; ci += (oL[i + N] * k) ** 2 + (oR[i + N] * k) ** 2; }
  let tepe = 0; for (let i = 0; i < n; i++) tepe = Math.max(tepe, Math.abs(oL[i + N]) * k, Math.abs(oR[i + N]) * k); const kz = tepe ? Math.min(1.8, Math.sqrt(gi / Math.max(ci, 1e-9)), .97 / tepe) : 1; // kısılan ses biraz geri açılır
  const w = new DataView(new ArrayBuffer(44 + n * 4)), yz = (o, m) => [...m].forEach((h, i) => w.setUint8(o + i, h.charCodeAt(0)));
  yz(0, 'RIFF'); w.setUint32(4, 36 + n * 4, true); yz(8, 'WAVEfmt '); w.setUint32(16, 16, true); w.setUint16(20, 1, true); w.setUint16(22, 2, true); w.setUint32(24, oran, true); w.setUint32(28, oran * 4, true); w.setUint16(32, 4, true); w.setUint16(34, 16, true); yz(36, 'data'); w.setUint32(40, n * 4, true);
  const d = new Int16Array(w.buffer, 44); for (let i = 0; i < n; i++) { d[2 * i] = Math.round(oL[i + N] * k * kz * 32767); d[2 * i + 1] = Math.round(oR[i + N] * k * kz * 32767); }
  return w.buffer;
}
