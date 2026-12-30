// İki Stockfish işçisi: biri oynar, öteki tartar. Zayıf rakipleri ve Stockfish açılmazsa her şeyi kendi motorumuz üstlenir.
import { Konum } from './kurallar.js'; import { Uci, SF_YOL, SF_TABAN } from './uci.js'; import { basamak } from './seviye.js';
class Isci { constructor() { this.no = 0; this.bek = new Map(); this.w = new Worker(new URL('./isci.js', import.meta.url), { type: 'module' }); this.w.onmessage = ({ data }) => { this.bek.get(data.no)?.(data.c); this.bek.delete(data.no); }; }
  sor(is, konum, a = {}) { return new Promise((r, h) => { const no = ++this.no; this.bek.set(no, c => c?.hata ? h(new Error(c.hata)) : r(c)); this.w.postMessage({ no, is, konum, ...a }); }); } }
let kendi; const isci = () => kendi ??= new Isci(), sf = []; let bozuk = false;
// Açılamazsa (eski tarayıcı, yarım inen dosya) sessizce kendi motorumuza dönülür
function balik(i) {
  return sf[i] ??= new Promise(bit => { if (bozuk) return bit(null); const vaz = () => { bozuk = true; bit(null); }, z = setTimeout(vaz, 25000);
    try { const w = new Worker(new URL('../' + SF_YOL, import.meta.url)); w.onerror = e => { e.preventDefault?.(); clearTimeout(z); vaz(); }; const u = new Uci(s => w.postMessage(s)); w.onmessage = e => String(e.data).split('\n').forEach(s => u.satir(s)); u.hazir.then(() => { clearTimeout(z); bit(u); }); } catch { clearTimeout(z); vaz(); } });
}
export const isit = () => { balik(1); };
const kur = (fen, l) => { const k = new Konum(fen); for (const y of l) k.oyna(k.bul(y)); return k; };
export async function tart(fen, hamleler, { dugum = 60000 } = {}, i = 1) {
  const b = kur(fen, hamleler).bitti(); if (b) return { bitti: b, puan: b.kazanan ? -30000 : 0, iyi: '' };
  const u = await balik(i); return u ? u.sor({ fen, hamleler }, { git: 'nodes ' + dugum }) : isci().sor('bak', { fen, hamleler }, { dugum: 60000 });
}
export async function oynat(fen, hamleler, { guc, tarz }) {
  const u = guc >= SF_TABAN ? await balik(0) : null; if (!u) return isci().sor('oyna', { fen, hamleler }, { basamak: basamak(guc), tarz, sure: 1300 });
  const r = await u.sor({ fen, hamleler }, { elo: guc, git: 'movetime 500' }); return { hamle: r.iyi, puan: r.puan };
}
export async function hepsiniTart(hamleler, ilerle) { const n = hamleler.length + 1, o = Array(n); let i = 0, b = 0; const is = async w => { while (i < n) { const j = i++; o[j] = await tart(undefined, hamleler.slice(0, j), { dugum: 120000 }, w); ilerle?.(++b / n); } }; await Promise.all([is(0), is(1)]); return o; }
