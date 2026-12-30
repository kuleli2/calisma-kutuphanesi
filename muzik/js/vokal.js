// Fourier dönüşümü ve WAV yazımı; karaoke ayırması (ayir.js) kullanır.
export function fftKur(N) { // N: 2'nin kuvveti ya da onun 3 katı
  if (N % 3 === 0) {
    const m = N / 3, alt = fftKur(m), C = Float64Array.from({ length: N }, (_, i) => Math.cos(2 * Math.PI * i / N)), S = Float64Array.from({ length: N }, (_, i) => Math.sin(2 * Math.PI * i / N)), a = [0, 1, 2].map(() => [new Float64Array(m), new Float64Array(m)]);
    return (x, y, yon) => { for (let r = 0; r < 3; r++) { const [p, q] = a[r]; for (let k = 0; k < m; k++) { p[k] = x[3 * k + r]; q[k] = y[3 * k + r]; } alt(p, q, yon); }
      for (let k = 0; k < N; k++) { const i = k % m, u = 2 * k % N, c = C[k], d = -yon * S[k], e = C[u], f = -yon * S[u], [p, q] = a[1], [v, w] = a[2]; x[k] = a[0][0][i] + p[i] * c - q[i] * d + v[i] * e - w[i] * f; y[k] = a[0][1][i] + p[i] * d + q[i] * c + v[i] * f + w[i] * e; } };
  }
  const cosT = Float64Array.from({ length: N / 2 }, (_, i) => Math.cos(2 * Math.PI * i / N)), sinT = Float64Array.from({ length: N / 2 }, (_, i) => Math.sin(2 * Math.PI * i / N));
  const ters = Uint16Array.from({ length: N }, (_, i) => { let r = 0; for (let b = 1; b < N; b <<= 1) { r = r << 1 | i & 1; i >>= 1; } return r; });
  return (x, y, yon) => {
    for (let i = 0; i < N; i++) { const j = ters[i]; if (j > i) { let t = x[i]; x[i] = x[j]; x[j] = t; t = y[i]; y[i] = y[j]; y[j] = t; } }
    for (let b = 2; b <= N; b <<= 1) { const h = b >> 1, s = N / b; for (let k = 0; k < h; k++) { const c = cosT[k * s], d = -yon * sinT[k * s]; for (let i = k; i < N; i += b) { const j = i + h, p = x[j] * c - y[j] * d, q = x[j] * d + y[j] * c; x[j] = x[i] - p; y[j] = y[i] - q; x[i] += p; y[i] += q; } } }
  };
}
// Şarkıcı çıkınca toplam ses azalır; tepe taşmayacak kadar, en çok 1,35 kat geri açılır.
export function kazanc(L, R, oL, oR) { let g = 0, c = 0, t = 0; for (let i = 0; i < L.length; i++) { g += L[i] ** 2 + R[i] ** 2; c += oL[i] ** 2 + oR[i] ** 2; t = Math.max(t, Math.abs(oL[i]), Math.abs(oR[i])); } return t ? Math.min(1.35, Math.sqrt(g / Math.max(c, 1e-9)), .98 / t) : 1; }
export function wav(L, R, oran, kz = 1, im = 'kzn3') {
  const n = L.length;
  const w = new DataView(new ArrayBuffer(44 + n * 4 + 12)), yz = (o, m) => [...m].forEach((h, i) => w.setUint8(o + i, h.charCodeAt(0)));
  yz(0, 'RIFF'); w.setUint32(4, 36 + n * 4 + 12, true); yz(8, 'WAVEfmt '); w.setUint32(16, 16, true); w.setUint16(20, 1, true); w.setUint16(22, 2, true); w.setUint32(24, oran, true); w.setUint32(28, oran * 4, true); w.setUint16(32, 4, true); w.setUint16(34, 16, true); yz(36, 'data'); w.setUint32(40, n * 4, true); yz(44 + n * 4, im); w.setUint32(48 + n * 4, 4, true); w.setFloat32(52 + n * 4, kz, true); // kazanç sona yazılır, vokali geri bulmak için gerekir
  const d = new Int16Array(w.buffer, 44, 2 * n); for (let i = 0; i < n; i++) { d[2 * i] = Math.round(L[i] * kz * 32767); d[2 * i + 1] = Math.round(R[i] * kz * 32767); }
  return w.buffer;
}
// Sözsüz hâlin sonundaki kazanç; yoksa null (eski ayarla hazırlanmış kayıt).
const YUKSEK = 0x6B7A6E5A; // 'kznZ'; 'kznY' önceki ayarla yapılmış temiz sürüm, çalınır ama yenisi önerilir
export const yuksekMi = son12 => son12.byteLength === 12 && new DataView(son12).getUint32(0) === YUKSEK;
export function kazancOku(son12) { const w = new DataView(son12); return w.byteLength === 12 && [0x6B7A6E33, 0x6B7A6E59, YUKSEK].includes(w.getUint32(0)) ? w.getFloat32(8, true) : null; }
// Asıl kayıttan sözsüz hâli çıkınca karaokenin ayırdığı sesin kendisi kalır. L ve R'nin üstüne yazar.
export function vokalKalan(L, R, karaWav, oran) {
  const b = karaWav.byteLength, kz = kazancOku(karaWav.slice(b - 12)), d = new Int16Array(karaWav, 44, (b - 56) / 2); if (!kz || d.length !== 2 * L.length) return null; const k = 1 / (32767 * kz); let t = 0;
  for (let i = 0; i < L.length; i++) { L[i] -= d[2 * i] * k; R[i] -= d[2 * i + 1] * k; t = Math.max(t, Math.abs(L[i]), Math.abs(R[i])); }
  return wav(L, R, oran, t > .98 ? .98 / t : 1);
}
