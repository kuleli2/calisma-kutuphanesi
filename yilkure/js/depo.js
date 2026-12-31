// Yazılanlar yalnız bu cihazda durur. Parola konursa AES-GCM ile şifreli saklanır; yedek her zaman şifrelidir.
import { anahtar, anahtarNo } from './takvim.js';
const VERI = 'yilkure-veri', AYAR = 'yilkure-ayar', BOZUK = 'yilkure-bozuk', TUR = 600000, CUMLE = 280, MEKTUP = 6000;
export const SINIR = { CUMLE, MEKTUP, PAROLA: 8 };
const b64 = b => { let s = ''; for (const x of new Uint8Array(b)) s += String.fromCharCode(x); return btoa(s); }, coz64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const metinYap = (x, n) => typeof x === 'string' ? x.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').slice(0, n).trim() : '';
export const cumleYap = x => metinYap(String(x ?? '').replace(/\s+/g, ' '), CUMLE);
const saniye = x => Number.isFinite(x) && x > 0 && x < 1e14 ? x : 0;

async function anahtarUret(parola, tuz, tur) { const h = await crypto.subtle.importKey('raw', new TextEncoder().encode(parola.normalize('NFKC')), 'PBKDF2', false, ['deriveKey']); return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: tuz, iterations: tur }, h, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); }
async function sifrele(k, o) { const iv = crypto.getRandomValues(new Uint8Array(12)); return { iv: b64(iv), veri: b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(JSON.stringify(o)))) }; }
async function coz(k, z) { return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: coz64(z.iv) }, k, coz64(z.veri)))); }

/** Dışarıdan gelen veriyi tanınan alanlara indirger; gerisi atılır. */
export function ayikla(o) {
  const y = {}; for (const [yil, d] of Object.entries(o?.yillar ?? {})) {
    if (!/^2\d{3}$/.test(yil) || typeof d !== 'object' || !d) continue; const gunler = {}; let mektup = null;
    for (const [a, g] of Object.entries(d.gunler ?? {})) { const n = anahtarNo(a), m = cumleYap(typeof g?.m === 'string' ? g.m : ''); if (n && String(n.yil) === yil && m) gunler[a] = { m, t: saniye(g.t) }; }
    const m = metinYap(d.mektup?.m, MEKTUP); if (m) mektup = { m, t: saniye(d.mektup.t) }; y[yil] = { gunler, mektup };
  } return { yillar: y };
}
export function birlestir(a, b) { // aynı gün iki yerde varsa son yazılan kalır
  let yeni = 0, degisen = 0; for (const [yil, d] of Object.entries(b.yillar)) { const h = a.yillar[yil] ??= { gunler: {}, mektup: null }; for (const [k, g] of Object.entries(d.gunler)) { const e = h.gunler[k]; if (!e) { h.gunler[k] = g; yeni++; } else if (g.t > e.t && g.m !== e.m) { h.gunler[k] = g; degisen++; } } if (d.mektup && (!h.mektup || d.mektup.t > h.mektup.t)) h.mektup = d.mektup; } return { yeni, degisen };
}

export class Depo {
  constructor(ls) { this.ls = ls; this.v = null; this.k = null; this.sira = Promise.resolve(); this.ayar = {}; try { const a = JSON.parse(ls.getItem(AYAR)); if (a && typeof a === 'object') this.ayar = a; } catch { /* ilk açılış */ } }
  ayarYaz(o) { Object.assign(this.ayar, o); try { this.ls.setItem(AYAR, JSON.stringify(this.ayar)); } catch { /* yer yoksa ayar geçici kalır */ } }
  yukle() { // döner: 'acik' | 'kilitli' | 'bozuk'
    let h; try { h = this.ls.getItem(VERI); } catch { h = null; } if (!h) { this.v = { yillar: {} }; this.z = null; return 'acik'; }
    try { const o = JSON.parse(h); if (o.kilit) { this.z = o.kilit; this.v = this.k = null; return 'kilitli'; } this.z = null; this.v = ayikla(o.acik); return 'acik'; } catch { this.v = { yillar: {} }; this.z = null; try { this.ls.setItem(BOZUK, h); } catch { /* yer yok */ } return 'bozuk'; } // okunamayan kayıt silinmez, kenara konur
  }
  get parolali() { return !!this.z; }
  get kilitli() { return !this.v; }
  async ac(parola) { const k = await anahtarUret(parola, coz64(this.z.tuz), this.z.tur); try { this.v = ayikla(await coz(k, this.z)); this.k = k; return true; } catch { return false; } }
  /** Süren kayıt bitmeden kilitlemez. */
  async kilitle() { if (!this.z) return; await this.sira.catch(() => {}); this.v = this.k = null; }
  async parolaKoy(parola) { const tuz = crypto.getRandomValues(new Uint8Array(16)), k = await anahtarUret(parola, tuz, TUR); this.k = k; this.z = { tuz: b64(tuz), tur: TUR }; await this.kaydet(); }
  async parolaKaldir() { this.k = null; this.z = null; await this.kaydet(); }
  kaydet() { const is = this.sira.catch(() => {}).then(async () => { if (!this.v) return; const o = this.z ? { s: 1, kilit: { tuz: this.z.tuz, tur: this.z.tur, ...await sifrele(this.k, this.v) } } : { s: 1, acik: this.v }; if (o.kilit) this.z = o.kilit; this.ls.setItem(VERI, JSON.stringify(o)); }); this.sira = is; return is; }
  yil(y) { return this.v?.yillar[y] ?? { gunler: {}, mektup: null }; }
  yilAc(y) { return this.v.yillar[y] ??= { gunler: {}, mektup: null }; }
  oku(y, n) { return this.v?.yillar[y]?.gunler[anahtar(y, n)]?.m ?? ''; }
  yaz(y, n, metin) { const m = cumleYap(metin), g = this.yilAc(y).gunler, a = anahtar(y, n); if (m) g[a] = { m, t: Date.now() }; else delete g[a]; return this.kaydet(); }
  mektupYaz(y, metin) { const m = metinYap(metin, MEKTUP); this.yilAc(y).mektup = m ? { m, t: Date.now() } : null; return this.kaydet(); }
  yillar() { return Object.keys(this.v?.yillar ?? {}).filter(y => Object.keys(this.v.yillar[y].gunler).length || this.v.yillar[y].mektup).map(Number).sort(); }
  sayi(y) { return Object.keys(this.yil(y).gunler).length; }
  async yedek(parola) { const tuz = crypto.getRandomValues(new Uint8Array(16)), k = await anahtarUret(parola, tuz, TUR); return JSON.stringify({ uygulama: 'yilkure', s: 1, tuz: b64(tuz), tur: TUR, ...await sifrele(k, this.v) }); }
  async yedektenAl(yazi, parola) { let o; try { o = JSON.parse(yazi); } catch { throw new Error('dosya'); } if (o?.uygulama !== 'yilkure' || typeof o.tuz !== 'string' || !(o.tur >= 1e5 && o.tur <= 5e6)) throw new Error('dosya'); let v; try { v = ayikla(await coz(await anahtarUret(parola, coz64(o.tuz), o.tur), o)); } catch { throw new Error('parola'); } const s = birlestir(this.v, v); await this.kaydet(); return s; }
  hepsiniSil() { for (const a of [VERI, AYAR, BOZUK]) this.ls.removeItem(a); this.v = { yillar: {} }; this.k = this.z = null; this.ayar = {}; }
}
export const VERI_ANAHTARI = VERI;
