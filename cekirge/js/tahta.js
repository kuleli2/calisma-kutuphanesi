import { tasCiz } from './taslar.js'; import { tasSesi } from './ses.js'; import { tasAdi, kareAdi, nereden, nereye, terfi } from './kurallar.js';
export const bekle = ms => new Promise(r => setTimeout(r, ms));
export const sakin = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const SVG = 'http://www.w3.org/2000/svg';
export class Tahta {
  constructor(kutu) {
    this.kutu = kutu; this.ters = false; this.tas = new Map(); this.kare = [];
    this.zemin = document.createElement('div'); this.zemin.className = 'kareler'; this.ust = document.createElement('div'); this.ust.className = 'taslar'; this.ok = document.createElementNS(SVG, 'svg'); this.ok.setAttribute('viewBox', '0 0 80 80'); this.ok.setAttribute('class', 'oklar'); this.ok.setAttribute('aria-hidden', 'true'); kutu.replaceChildren(this.zemin, this.ust, this.ok);
    this.zemin.addEventListener('click', e => { const b = e.target.closest('button'); if (b && this.dokun) this.dokun(+b.dataset.k); });
    this.kur(null, false);
  }
  kur(konum, ters = this.ters) {
    this.ters = ters; this.konum = konum; this.oklar(); this.zemin.replaceChildren(); this.ust.replaceChildren(); this.tas.clear(); this.kare = [];
    for (let i = 0; i < 64; i++) { const x = i & 7, y = i >> 3, k = ters ? y * 8 + 7 - x : (7 - y) * 8 + x, b = document.createElement('button'); b.type = 'button'; b.dataset.k = k; b.className = (x + y) & 1 ? 'koyu' : 'acik'; if (y === 7) b.dataset.harf = kareAdi(k)[0]; if (!x) b.dataset.sayi = kareAdi(k)[1]; this.kare[k] = b; this.zemin.append(b); }
    if (konum) konum.t.forEach((t, k) => t && this.ekle(t, k)); this.adlar();
  }
  ekle(t, k) { const d = document.createElement('div'); d.className = 'tas ' + (t > 0 ? 'beyaz' : 'siyah'); d.append(tasCiz(t, this.takim)); this.yer(d, k); this.ust.append(d); this.tas.set(k, d); return d; }
  yer(d, k) { const x = this.ters ? 7 - (k & 7) : k & 7, y = this.ters ? k >> 3 : 7 - (k >> 3); d.style.transform = `translate(${x * 100}%,${y * 100}%)`; }
  adlar() { this.kare.forEach((b, k) => { const t = this.konum?.t[k]; b.setAttribute('aria-label', kareAdi(k) + (t ? (t > 0 ? ' beyaz ' : ' siyah ') + tasAdi(t, this.konum.kural) : ' boş')); }); }
  temiz(...s) { for (const b of this.kare) b.classList.remove(...(s.length ? s : ['secili', 'gider', 'alir', 'son', 'niyet', 'ipucu'])); }
  isaret(s, ...k) { for (const x of k) this.kare[x].classList.add(s); }
  // Kırmızı kalem okları: [[nereden, nereye], ...]
  oklar(l = [], sinif = 'kirmizi') {
    this.ok.replaceChildren(); const m = k => [((this.ters ? 7 - (k & 7) : k & 7) + .5) * 10, ((this.ters ? k >> 3 : 7 - (k >> 3)) + .5) * 10];
    for (const [a, b] of l) { const [x, y] = m(a), [X, Y] = m(b), u = Math.hypot(X - x, Y - y) || 1, dx = (X - x) / u, dy = (Y - y) / u, ux = X - dx * 2.2, uy = Y - dy * 2.2, p = document.createElementNS(SVG, 'path');
      p.setAttribute('class', sinif); p.setAttribute('d', `M${x + dx * 3} ${y + dy * 3}L${ux} ${uy}M${ux - dx * 3 - dy * 2.1} ${uy - dy * 3 + dx * 2.1}L${ux} ${uy}L${ux - dx * 3 + dy * 2.1} ${uy - dy * 3 - dx * 2.1}`); this.ok.append(p); }
  }
  // Son hamleyi taşıyla birlikte geri koyar
  geri(n = 1) { for (let i = 0; i < n; i++) this.konum.geri(); this.kur(this.konum, this.ters); }
  // Konumda oynar ve taşı yürütür
  async oyna(h) {
    const n = nereden(h), m = nereye(h), onceki = this.konum.t.slice(); this.konum.oyna(h); const d = this.tas.get(n); this.temiz(); this.oklar(); this.isaret('son', n, m);
    d.classList.add('yuruyen'); this.yer(d, m); await bekle(sakin() ? 30 : 330); d.classList.remove('yuruyen'); tasSesi(onceki.filter(Boolean).length > this.konum.t.filter(Boolean).length);
    this.tas.get(m)?.remove(); this.tas.delete(n); this.tas.set(m, d);
    for (let k = 0; k < 64; k++) if (k !== n && k !== m && onceki[k] !== this.konum.t[k]) { this.tas.get(k)?.remove(); this.tas.delete(k); if (this.konum.t[k]) this.ekle(this.konum.t[k], k); }
    if (terfi(h)) { d.remove(); this.ekle(this.konum.t[m], m); } this.adlar();
  }
  // Oyuncudan kurala uygun hamle ister. sinyal ile vazgeçilir.
  iste({ kilitli = false, sinyal } = {}) {
    return new Promise(bit => {
      const l = this.konum.hamleler(); let sec = -1; const birak = v => { this.dokun = null; this.temiz('secili', 'gider', 'alir', 'ipucu'); bit(v); };
      sinyal?.addEventListener('abort', () => birak(null), { once: true });
      this.dokun = async k => {
        const git = l.filter(h => nereden(h) === sec && nereye(h) === k);
        if (sec >= 0 && git.length) { let h = git[0]; if (git.length > 1) { this.dokun = null; const t = await this.terfiSor(this.konum.sira); if (sinyal?.aborted) return; h = git.find(x => terfi(x) === t); } return birak(h); }
        if (kilitli && sec >= 0) return;
        const tt = this.konum.t[k]; if (tt) this.dedi?.((tt * this.konum.sira > 0 ? 'Senin taşın: ' : 'Rakibin taşı: ') + tasAdi(tt, this.konum.kural));
        this.temiz('secili', 'gider', 'alir'); if (sec === k) { sec = -1; return; } const c = l.filter(h => nereden(h) === k); sec = c.length ? k : -1; if (sec < 0) return;
        this.isaret('secili', k); for (const h of c) this.isaret(this.konum.t[nereye(h)] ? 'alir' : 'gider', nereye(h));
      };
    });
  }
  terfiSor(r) { return new Promise(bit => { const p = document.createElement('div'); p.className = 'terfi'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Piyon ne olsun?'); for (const t of [5, 4, 3, 2]) { const b = document.createElement('button'); b.type = 'button'; b.className = 'tas ' + (r > 0 ? 'beyaz' : 'siyah'); b.setAttribute('aria-label', tasAdi(t)); b.append(tasCiz(t, this.takim)); b.onclick = () => { p.remove(); bit(t); }; p.append(b); } this.kutu.append(p); p.firstChild.focus(); }); }
}
