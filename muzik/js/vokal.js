// Fourier dönüşümü ve WAV yazımı; karaoke ayırması (ayir.js) kullanır.
const N = 4096;
const cosT = Float64Array.from({ length: N / 2 }, (_, i) => Math.cos(2 * Math.PI * i / N)), sinT = Float64Array.from({ length: N / 2 }, (_, i) => Math.sin(2 * Math.PI * i / N));
const ters = Uint16Array.from({ length: N }, (_, i) => { let r = 0; for (let b = 1; b < N; b <<= 1) { r = r << 1 | i & 1; i >>= 1; } return r; });
export function fft(x, y, yon) {
  for (let i = 0; i < N; i++) { const j = ters[i]; if (j > i) { let t = x[i]; x[i] = x[j]; x[j] = t; t = y[i]; y[i] = y[j]; y[j] = t; } }
  for (let b = 2; b <= N; b <<= 1) { const h = b >> 1, s = N / b; for (let k = 0; k < h; k++) { const c = cosT[k * s], d = -yon * sinT[k * s]; for (let i = k; i < N; i += b) { const j = i + h, p = x[j] * c - y[j] * d, q = x[j] * d + y[j] * c; x[j] = x[i] - p; y[j] = y[i] - q; x[i] += p; y[i] += q; } } }
}
// Şarkıcı çıkınca toplam ses azalır; tepe taşmayacak kadar, en çok 1,35 kat geri açılır.
export function kazanc(L, R, oL, oR) { let g = 0, c = 0, t = 0; for (let i = 0; i < L.length; i++) { g += L[i] ** 2 + R[i] ** 2; c += oL[i] ** 2 + oR[i] ** 2; t = Math.max(t, Math.abs(oL[i]), Math.abs(oR[i])); } return t ? Math.min(1.35, Math.sqrt(g / Math.max(c, 1e-9)), .98 / t) : 1; }
export function wav(L, R, oran, kz = 1) {
  const n = L.length;
  const w = new DataView(new ArrayBuffer(44 + n * 4)), yz = (o, m) => [...m].forEach((h, i) => w.setUint8(o + i, h.charCodeAt(0)));
  yz(0, 'RIFF'); w.setUint32(4, 36 + n * 4, true); yz(8, 'WAVEfmt '); w.setUint32(16, 16, true); w.setUint16(20, 1, true); w.setUint16(22, 2, true); w.setUint32(24, oran, true); w.setUint32(28, oran * 4, true); w.setUint16(32, 4, true); w.setUint16(34, 16, true); yz(36, 'data'); w.setUint32(40, n * 4, true);
  const d = new Int16Array(w.buffer, 44); for (let i = 0; i < n; i++) { d[2 * i] = Math.round(L[i] * kz * 32767); d[2 * i + 1] = Math.round(R[i] * kz * 32767); }
  return w.buffer;
}
