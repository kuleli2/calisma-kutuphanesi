// Kürenin içinde uçuşanlar: kar, çiçek, tohum/ateşböceği, yaprak. Çizimden bağımsız, düz dizilerle.
import { CAM, ZEMIN, yukseklik } from './arazi.js';
const DUS = [1.05, .8, .22, 1.0];
export class Ucusan {
  constructor(n = 1300) {
    this.n = n; this.p = new Float32Array(n * 3); this.v = new Float32Array(n * 3); this.tip = new Float32Array(n); this.faz = new Float32Array(n); this.alfa = new Float32Array(n);
    this.durgun = new Uint8Array(n); this.guc = 0; this.don = 0; this.t = 0; this.pay = [1, 0, 0, 0];
    for (let i = 0; i < n; i++) { this.faz[i] = Math.random(); this.dogur(i, true); }
  }
  /** Mevsim payları ve kendiliğinden yağan miktar. */
  ayarla(pay) { this.pay = pay; this.surekli = Math.round(this.n * (pay[0] * .55 + pay[1] * .1 + pay[2] * .09 + pay[3] * .1)); }
  /** Hepsini o günün mevsimine göre baştan dağıtır (açılışta ve yılı izledikten sonra). */
  yenile() { for (let i = 0; i < this.n; i++) { this.dogur(i, true); if (i >= this.surekli) this.durgun[i] = 1; else this.alfa[i] = 1; } }
  sec() { const [a, b, c, d] = this.pay, x = Math.random() * (a + b + c + d); return x < a ? 0 : x < a + b ? 1 : x < a + b + c ? 2 : 3; }
  dogur(i, dagit) {
    const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 8.4, x = Math.sin(a) * r, z = Math.cos(a) * r, tavan = Math.sqrt(CAM * CAM - r * r) - .4, j = i * 3;
    this.tip[i] = this.sec(); const alt = ZEMIN + yukseklik(x, z);
    this.p[j] = x; this.p[j + 1] = dagit || this.tip[i] === 2 ? alt + Math.random() * (tavan - alt) * (this.tip[i] === 2 ? .55 : 1) : tavan; this.p[j + 2] = z; this.v[j] = this.v[j + 1] = this.v[j + 2] = 0; this.alfa[i] = 0; this.durgun[i] = 0;
  }
  salla(g = 1, yon = 0) { this.guc = Math.min(1.6, this.guc + g); if (yon) this.don = Math.max(-1, Math.min(1, this.don + yon)); else if (Math.abs(this.don) < .2) this.don = Math.random() < .5 ? -.7 : .7; }
  adim(dt) {
    dt = Math.min(dt, .04); this.t += dt; const { p, v, tip, faz, alfa, durgun, t } = this, E = this.guc, cek = Math.min(1, dt * 3.2);
    this.guc *= Math.exp(-dt / 2.4); this.don *= Math.exp(-dt / 3.5); if (this.guc < .004) this.guc = 0;
    const ilk = this.surekli ?? this.n;
    for (let i = 0; i < this.n; i++) {
      const j = i * 3; if (this.hizli && Math.random() < dt * .9) this.dogur(i, true); // yıl hızla akarken mevsime uyar
      if (durgun[i]) { // yerde: sarsılınca kalkar, yoksa solar ve yeniden yağar
        if (E > .25 && Math.random() < dt * 9 * E) { durgun[i] = 0; tip[i] = alfa[i] < .05 ? this.sec() : tip[i]; v[j + 1] = 2 + Math.random() * 5 * E; }
        else { alfa[i] = Math.max(0, alfa[i] - dt * .25); if (!alfa[i] && i < ilk && Math.random() < dt * .8) this.dogur(i); continue; }
      }
      const x = p[j], y = p[j + 1], z = p[j + 2], r = Math.hypot(x, z) + .01, f = faz[i] * 6.283, k = tip[i];
      const s = E * 6.5 + .05, sal = k === 0 ? .22 : k === 2 ? .35 : .6;
      const hx = -z / r * this.don * s * Math.min(1, r / 4) + Math.sin(y * .9 + t * 1.7 + f) * E * 2.6 + Math.sin(t * (1 + faz[i]) + f) * sal;
      const hz = x / r * this.don * s * Math.min(1, r / 4) + Math.cos(x * .8 - t * 1.4 + f) * E * 2.6 + Math.cos(t * (.8 + faz[i]) + f * 2) * sal;
      const hy = -DUS[k] * (.75 + faz[i] * .5) * (1 - Math.min(1, E) * .85) + Math.cos(r * .7 - t * 1.3 + f) * E * 3.4 + (k === 2 ? Math.sin(t * .6 + f * 3) * .3 + .18 : 0);
      v[j] += (hx - v[j]) * cek; v[j + 1] += (hy - v[j + 1]) * cek; v[j + 2] += (hz - v[j + 2]) * cek;
      let a = x + v[j] * dt, b = y + v[j + 1] * dt, c = z + v[j + 2] * dt; const q = Math.hypot(a, b, c), sinir = CAM - .3;
      if (q > sinir) { a *= sinir / q; b *= sinir / q; c *= sinir / q; v[j] *= .4; v[j + 1] *= .4; v[j + 2] *= .4; }
      const yer = ZEMIN + (b < 0 ? yukseklik(a, c) : 0) + .04;
      if (b < yer) { b = yer; if (E < .3 && k !== 2) durgun[i] = 1; else v[j + 1] = Math.abs(v[j + 1]) * .5; }
      p[j] = a; p[j + 1] = b; p[j + 2] = c;
      const solsun = i >= ilk && E < .12; alfa[i] = Math.max(0, Math.min(1, alfa[i] + (solsun ? -dt * .3 : dt * 1.2))); if (solsun && !alfa[i]) durgun[i] = 1;
    }
  }
}
