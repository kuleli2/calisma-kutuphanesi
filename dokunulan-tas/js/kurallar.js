// Satranç kuralları. kural: 'yeni' (bugünkü), 'eski' (şatranc: vezir bir çapraz, fil iki çapraz atlar),
// 'timur' (şatranc, fillerin yerinde deve: üç düz bir yan sıçrar), 'kemer' (bugünkü; piyonun koruduğu taş alınamaz).
// Kareler 0..63, a1 = 0. Taşlar: 1 piyon 2 at 3 fil 4 kale 5 vezir 6 şah; siyah eksi.
export const P = 1, A = 2, F = 3, K = 4, V = 5, S = 6;
const HARF = 'pnbrqk', ADLAR = ['', 'piyon', 'at', 'fil', 'kale', 'vezir', 'şah'], KISA = ['', '', 'A', 'F', 'K', 'V', 'Ş'];
export const tasAdi = (t, kural) => kural === 'timur' && Math.abs(t) === F ? 'deve' : ADLAR[Math.abs(t)];
export const kareAdi = k => 'abcdefgh'[k & 7] + ((k >> 3) + 1);
export const kareNo = a => 'abcdefgh'.indexOf(a[0]) + (a[1] - 1) * 8;

const adim = l => Array.from({ length: 64 }, (_, k) => l.map(([x, y]) => [(k & 7) + x, (k >> 3) + y]).filter(([x, y]) => x >= 0 && x < 8 && y >= 0 && y < 8).map(([x, y]) => y * 8 + x));
const isin = l => Array.from({ length: 64 }, (_, k) => l.map(([dx, dy]) => { const r = []; for (let x = (k & 7) + dx, y = (k >> 3) + dy; x >= 0 && x < 8 && y >= 0 && y < 8; x += dx, y += dy) r.push(y * 8 + x); return r; }).filter(r => r.length));
const CAP = [[1, 1], [1, -1], [-1, 1], [-1, -1]], DUZ = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const ATLAR = adim([[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]), SAHLAR = adim([...CAP, ...DUZ]);
const CAPRAZ1 = adim(CAP), CAPRAZ2 = adim(CAP.map(([x, y]) => [2 * x, 2 * y])), CAPI = isin(CAP), DUZI = isin(DUZ);
const DEVELER = adim([[1, 3], [3, 1], [-1, 3], [-3, 1], [1, -3], [3, -1], [-1, -3], [-3, -1]]);
const PV = { 1: adim([[1, 1], [-1, 1]]), '-1': adim([[1, -1], [-1, -1]]) }; // piyonun vurduğu kareler

// Konum anahtarı (iki 32 bitlik sayı); tohumlu, her açılışta aynı.
let z = 0x9e3779b9; const rast = () => { z ^= z << 13; z ^= z >>> 17; z ^= z << 5; return z | 0; };
const Z1 = Int32Array.from({ length: 13 * 64 }, rast), Z2 = Int32Array.from({ length: 13 * 64 }, rast), ZR = Int32Array.from({ length: 16 }, rast), ZG = Int32Array.from({ length: 65 }, rast), ZS = rast();

// Hamle tek sayıdır: nereden | nereye<<6 | terfi<<12 | özel<<15 (1 geçerken alma, 2 rok, 3 çift adım)
export const nereden = h => h & 63, nereye = h => h >> 6 & 63, terfi = h => h >> 12 & 7;
const ozel = h => h >> 15;
export const yaz = h => kareAdi(nereden(h)) + kareAdi(nereye(h)) + (terfi(h) ? HARF[terfi(h) - 1] : '');
const ROKM = new Uint8Array(64).fill(15); ROKM[4] = 12; ROKM[7] = 14; ROKM[0] = 13; ROKM[60] = 3; ROKM[63] = 11; ROKM[56] = 7;

export class Konum {
  constructor(fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', kural = 'yeni') {
    this.kural = kural; this.eski = kural === 'eski' || kural === 'timur'; this.fl = kural === 'timur' ? DEVELER : CAPRAZ2; this.t = new Int8Array(64); this.gecmis = []; this.sah = { 1: -1, '-1': -1 };
    const [d, s, r = '-', g = '-', y = 0, n = 1] = fen.trim().split(/\s+/);
    let k = 56; for (const c of d) if (c === '/') k -= 16; else if (c > '0' && c < '9') k += +c; else { const t = (HARF.indexOf(c.toLowerCase()) + 1) * (c < 'a' ? 1 : -1); this.t[k] = t; if (Math.abs(t) === S) this.sah[t > 0 ? 1 : -1] = k; k++; }
    this.sira = s === 'b' ? -1 : 1; this.rok = !this.eski ? 'KQkq'.split('').reduce((a, c, i) => a | (r.includes(c) ? 1 << i : 0), 0) : 0;
    this.gk = g === '-' ? 64 : kareNo(g); this.yarim = +y; this.no = +n;
    let a = 0, b = 0; for (let i = 0; i < 64; i++) if (this.t[i]) { a ^= Z1[(this.t[i] + 6) * 64 + i]; b ^= Z2[(this.t[i] + 6) * 64 + i]; }
    this.h1 = a ^ ZR[this.rok] ^ ZG[this.gk] ^ (this.sira < 0 ? ZS : 0); this.h2 = b;
  }
  kopya() { return new Konum(this.fen(), this.kural); }
  fen() {
    let f = ''; for (let y = 7; y >= 0; y--) { let b = 0; for (let x = 0; x < 8; x++) { const t = this.t[y * 8 + x]; if (!t) { b++; continue; } if (b) f += b; b = 0; const c = HARF[Math.abs(t) - 1]; f += t > 0 ? c.toUpperCase() : c; } if (b) f += b; if (y) f += '/'; }
    return `${f} ${this.sira > 0 ? 'w' : 'b'} ${[...'KQkq'].filter((_, i) => this.rok >> i & 1).join('') || '-'} ${this.gk === 64 ? '-' : kareAdi(this.gk)} ${this.yarim} ${this.no}`;
  }
  tehdit(k, r) { // r rengi k karesine vuruyor mu
    const t = this.t; let i, j, l;
    for (l = ATLAR[k], i = 0; i < l.length; i++) if (t[l[i]] === A * r) return true;
    for (l = SAHLAR[k], i = 0; i < l.length; i++) if (t[l[i]] === S * r) return true;
    for (l = PV[-r][k], i = 0; i < l.length; i++) if (t[l[i]] === P * r) return true;
    const yeni = !this.eski;
    for (l = DUZI[k], i = 0; i < l.length; i++) for (j = 0; j < l[i].length; j++) { const x = t[l[i][j]] * r; if (x) { if (x === K || (yeni && x === V)) return true; break; } }
    if (yeni) { for (l = CAPI[k], i = 0; i < l.length; i++) for (j = 0; j < l[i].length; j++) { const x = t[l[i][j]] * r; if (x) { if (x === F || x === V) return true; break; } } }
    else { for (const x of CAPRAZ1[k]) if (t[x] === V * r) return true; for (const x of this.fl[k]) if (t[x] === F * r) return true; }
    return false;
  }
  sahta(r = this.sira) { return this.sah[r] >= 0 && this.tehdit(this.sah[r], -r); }
  sozde(yalnizAl = false) { // şahın açıkta kalıp kalmadığına bakmadan
    const o = [], t = this.t, r = this.sira, yeni = !this.eski, FL = this.fl;
    const git = (k, l) => { for (let i = 0; i < l.length; i++) { const x = t[l[i]] * r; if (x < 0 || (!x && !yalnizAl)) o.push(k | l[i] << 6); } };
    const kay = (k, l) => { for (let i = 0; i < l.length; i++) for (let j = 0; j < l[i].length; j++) { const n = l[i][j], x = t[n] * r; if (x > 0) break; if (x < 0) { o.push(k | n << 6); break; } if (!yalnizAl) o.push(k | n << 6); } };
    const son = r > 0 ? 7 : 0, ilk = r > 0 ? 1 : 6;
    const piyon = (k, n, z = 0) => { if (n >> 3 !== son) o.push(k | n << 6 | z << 15); else if (yeni) for (const d of [V, A, K, F]) o.push(k | n << 6 | d << 12); else o.push(k | n << 6 | V << 12); };
    for (let k = 0; k < 64; k++) {
      const x = t[k] * r; if (x <= 0) continue;
      if (x === P) {
        const n = k + 8 * r;
        if (!t[n] && (!yalnizAl || n >> 3 === son)) { piyon(k, n); if (yeni && !yalnizAl && k >> 3 === ilk && !t[n + 8 * r]) o.push(k | (n + 8 * r) << 6 | 3 << 15); }
        for (const v of PV[r][k]) if (t[v] * r < 0) piyon(k, v); else if (v === this.gk) o.push(k | v << 6 | 1 << 15);
      } else if (x === A) git(k, ATLAR[k]);
      else if (x === S) {
        git(k, SAHLAR[k]);
        if (this.rok && !yalnizAl) { const b = r > 0 ? 0 : 56, m = r > 0 ? 0 : 2;
          if (this.rok >> m & 1 && !t[b + 5] && !t[b + 6] && !this.tehdit(b + 4, -r) && !this.tehdit(b + 5, -r)) o.push(k | (b + 6) << 6 | 2 << 15);
          if (this.rok >> m + 1 & 1 && !t[b + 1] && !t[b + 2] && !t[b + 3] && !this.tehdit(b + 4, -r) && !this.tehdit(b + 3, -r)) o.push(k | (b + 2) << 6 | 2 << 15); }
      } else if (x === K) kay(k, DUZI[k]);
      else if (x === F) yeni ? kay(k, CAPI[k]) : git(k, FL[k]);
      else if (yeni) { kay(k, CAPI[k]); kay(k, DUZI[k]); } else git(k, CAPRAZ1[k]);
    }
    // Kemer: rakip piyonun arkasında durduğu taş yerinden sökülmez
    return this.kural === 'kemer' ? o.filter(h => { const m = nereye(h); return !t[m] || !PV[r][m].some(v => t[v] === -P * r); }) : o;
  }
  koy(k, x) { const e = this.t[k]; if (e) { this.h1 ^= Z1[(e + 6) * 64 + k]; this.h2 ^= Z2[(e + 6) * 64 + k]; } this.t[k] = x; if (x) { this.h1 ^= Z1[(x + 6) * 64 + k]; this.h2 ^= Z2[(x + 6) * 64 + k]; } }
  oyna(h) { // kurala uygun değilse geri alır, false döner
    const n = nereden(h), m = nereye(h), r = this.sira, x = this.t[n], z = ozel(h), al = z === 1 ? -r * P : this.t[m];
    this.gecmis.push({ h, al, rok: this.rok, gk: this.gk, yarim: this.yarim, h1: this.h1, h2: this.h2 });
    this.h1 ^= ZR[this.rok] ^ ZG[this.gk] ^ ZS;
    if (z === 1) this.koy(m - 8 * r, 0);
    this.koy(n, 0); this.koy(m, terfi(h) ? terfi(h) * r : x);
    if (z === 2) { const g = m > n; this.koy(g ? m - 1 : m + 1, K * r); this.koy(g ? m + 1 : m - 2, 0); }
    if (x === S * r) this.sah[r] = m;
    this.rok &= ROKM[n] & ROKM[m]; this.gk = z === 3 ? n + 8 * r : 64;
    this.yarim = al || Math.abs(x) === P ? 0 : this.yarim + 1; if (r < 0) this.no++;
    this.sira = -r; this.h1 ^= ZR[this.rok] ^ ZG[this.gk];
    if (this.sahta(r)) { this.geri(); return false; }
    return true;
  }
  geri() {
    const g = this.gecmis.pop(); if (!g) return null;
    const { h, al } = g, n = nereden(h), m = nereye(h), r = this.sira = -this.sira, z = ozel(h);
    this.t[n] = terfi(h) ? P * r : this.t[m]; this.t[m] = z === 1 ? 0 : al;
    if (z === 1) this.t[m - 8 * r] = al;
    if (z === 2) { const s = m > n; this.t[s ? m + 1 : m - 2] = K * r; this.t[s ? m - 1 : m + 1] = 0; }
    if (this.t[n] === S * r) this.sah[r] = n;
    this.rok = g.rok; this.gk = g.gk; this.yarim = g.yarim; if (r < 0) this.no--; this.h1 = g.h1; this.h2 = g.h2; return h;
  }
  bos() { this.gecmis.push({ bos: true, gk: this.gk, h1: this.h1 }); this.h1 ^= ZS ^ ZG[this.gk] ^ ZG[64]; this.gk = 64; this.sira = -this.sira; }
  bosGeri() { const g = this.gecmis.pop(); this.gk = g.gk; this.h1 = g.h1; this.sira = -this.sira; }
  hamleler() { return this.sozde().filter(h => this.oyna(h) && (this.geri(), true)); }
  bul(y) { return this.hamleler().find(h => yaz(h) === y); }
  tekrar() { let n = 1; for (let i = this.gecmis.length - 1; i >= 0 && !this.gecmis[i].bos; i--) { const g = this.gecmis[i]; if (g.h1 === this.h1 && g.h2 === this.h2) n++; if (!g.yarim) break; } return n; }
  yetersiz() { let h = 0; for (const x of this.t) { const a = Math.abs(x); if (!a || a === S) continue; if (a !== A && a !== F) return false; h++; } return h < 2; }
  // Oyun bittiyse { tur, kazanan }; sürüyorsa null
  bitti() {
    const h = this.hamleler();
    if (!h.length) return this.sahta() ? { tur: 'mat', kazanan: -this.sira } : { tur: 'pat', kazanan: this.eski ? -this.sira : 0 };
    if (this.eski) { // tek kalan şah kaybeder; karşılığında o da rakibi tek bırakabiliyorsa berabere
      const tek = r => this.t.every(x => x * r <= 0 || Math.abs(x) === S), ben = tek(this.sira), o = tek(-this.sira);
      if (ben && o) return { tur: 'tek', kazanan: 0 };
      if (ben || o) { if (o && !ben) return { tur: 'tek', kazanan: this.sira };
        const esit = h.some(m => { this.oyna(m); const e = tek(this.sira); this.geri(); return e; }); if (!esit) return { tur: 'tek', kazanan: -this.sira }; }
    } else if (this.yetersiz()) return { tur: 'yetersiz', kazanan: 0 };
    if (this.tekrar() >= 3) return { tur: 'tekrar', kazanan: 0 };
    if (this.yarim >= (this.eski ? 140 : 100)) return { tur: 'elli', kazanan: 0 };
    return null;
  }
  // Türkçe yazım: Şh7, Ad3, cxd5, 0-0
  soyle(h) {
    const n = nereden(h), m = nereye(h), a = Math.abs(this.t[n]); let y;
    if (ozel(h) === 2) y = m > n ? '0-0' : '0-0-0';
    else {
      const al = this.t[m] || ozel(h) === 1, es = a > P && a < S ? this.hamleler().filter(x => x !== h && nereye(x) === m && this.t[nereden(x)] === this.t[n]).map(nereden) : [];
      const ek = !es.length ? '' : es.every(e => (e & 7) !== (n & 7)) ? kareAdi(n)[0] : es.every(e => e >> 3 !== n >> 3) ? kareAdi(n)[1] : kareAdi(n);
      y = (a === P ? (al ? kareAdi(n)[0] : '') : (this.kural === 'timur' && a === F ? 'D' : KISA[a]) + ek) + (al ? 'x' : '') + kareAdi(m) + (terfi(h) ? '=' + KISA[terfi(h)] : '');
    }
    this.oyna(h); if (this.sahta()) y += this.hamleler().length ? '+' : '#'; this.geri(); return y;
  }
}
