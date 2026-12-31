// Müzik kutusu: Auld Lang Syne (18. yüzyıl, anonim İskoç ezgisi). Ses kaydı yok, notalar o anda üretilir.
const EZGI = [[0, 1], [5, 1.5], [5, .5], [5, 1], [9, 1], [7, 1.5], [5, .5], [7, 1], [9, 1], [5, 1.5], [5, .5], [9, 1], [12, 1], [14, 3], [14, 1], [12, 1.5], [9, .5], [9, 1], [5, 1], [7, 1.5], [5, .5], [7, 1], [9, 1], [5, 1.5], [2, .5], [2, 1], [0, 1], [5, 3], [14, 1],
  [12, 1.5], [9, .5], [9, 1], [5, 1], [7, 1.5], [5, .5], [7, 1], [14, 1], [12, 1.5], [9, .5], [9, 1], [12, 1], [14, 3], [17, 1], [12, 1.5], [9, .5], [9, 1], [5, 1], [7, 1.5], [5, .5], [7, 1], [9, 1], [5, 1.5], [2, .5], [2, 1], [0, 1], [5, 3]];
const F = [5, 12, 9], C = [0, 7, 4], B = [-2, 5, 2], ALT = [F, C, F, B, F, C, B, F, F, C, F, B, F, C, B, F], VURUS = 64;
export const notalar = EZGI.map(x => x[0]);
/** Yay boşaldıkça ağırlaşan zaman: vuruş → saniye. */
const an = v => v * .385 + (v > 52 ? (v - 52) ** 2 * .022 : 0);
export const SURE = an(VURUS + 1);
export function dizi() { const y = []; let v = 0; for (const [n, s] of EZGI) { y.push({ t: an(v), n: n + 12, g: .5 }); v += s; } ALT.forEach((a, i) => { const b = 1 + i * 4; [[0, a[0]], [1, a[2] + 12], [2, a[1]], [3, a[2] + 12]].forEach(([d, n], j) => { if (i < 15 || j < 1) y.push({ t: an(b + d), n: n - (j % 2 ? 12 : 0), g: j ? .13 : .22 }); }); }); return y; }

export class Kutu {
  constructor() { this.acik = true; }
  hazirla() {
    if (!this.c) { const C2 = window.AudioContext || window.webkitAudioContext; if (!C2) return null; const c = this.c = new C2(); this.kur(c); }
    if (this.c.state === 'suspended') this.c.resume().catch(() => {}); return this.c;
  }
  kur(c) {
    const cik = this.cik = c.createGain(), y = c.createConvolver(), ib = c.createBuffer(2, c.sampleRate * 1.6 | 0, c.sampleRate); cik.gain.value = .42;
    for (let k = 0; k < 2; k++) { const d = ib.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.4; } y.buffer = ib; const yk = c.createGain(); yk.gain.value = .11; const s = c.createDynamicsCompressor(); s.threshold.value = -12; cik.connect(s); cik.connect(y); y.connect(yk); yk.connect(s); s.connect(c.destination);
  }
  tin(n, t, g, hedef = this.cik) { // dilli çelik tarağın sesi: temel, sekizli, kısa çınlama
    const c = this.c, f = 261.63 * 2 ** (n / 12), sal = 1.9 - Math.min(.9, n / 40); for (const [k, w, s] of [[1, 1, sal], [2.002, .28, sal * .6], [5.43, .13, .16], [8.9, .05, .06]]) { const o = c.createOscillator(), a = c.createGain(); o.frequency.value = f * k; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g * w, t + .003); a.gain.exponentialRampToValueAtTime(.0004, t + s); o.connect(a); a.connect(hedef); o.start(t); o.stop(t + s + .02); }
  }
  cal(bitince) { this.dur(); if (!this.acik) return false; const c = this.hazirla(); if (!c) return false; const kol = this.kol = c.createGain(); kol.connect(this.cik); const b = c.currentTime + .12; for (const x of dizi()) this.tin(x.n, b + x.t, x.g, kol); this.sayac = setTimeout(() => { this.kol = null; bitince?.(); }, (SURE + 1.4) * 1000); this.bitince = bitince; return true; }
  dur() { clearTimeout(this.sayac); if (this.kol) { const k = this.kol, c = this.c; k.gain.setValueAtTime(1, c.currentTime); k.gain.linearRampToValueAtTime(0, c.currentTime + .35); setTimeout(() => k.disconnect(), 500); this.kol = null; this.bitince?.(); } }
  /** Yanan her pencere ezginin sıradaki notasını çalar. */
  nota(sira) { if (!this.acik || this.kol) return; const c = this.hazirla(); if (c) this.tin(notalar[sira % notalar.length] + 12, c.currentTime + .02, .5); }
}
