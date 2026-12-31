import { MAL } from './oda.js';
// Kayıtlar yalnız bu cihazda, IndexedDB içinde durur.
let db; const ac = () => db ??= new Promise((ok, no) => { const r = indexedDB.open('mira', 2); r.onupgradeneeded = () => { const d = r.result, yap = (a, o) => { if (!d.objectStoreNames.contains(a)) d.createObjectStore(a, o); }; yap('foto', { keyPath: 'id' }); yap('resim'); yap('el', { keyPath: 'id' }); yap('oda', { keyPath: 'id' }); }; r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); db = null; }; ok(r.result); }; r.onerror = () => { db = null; no(r.error); }; });
const is = async (ad, kip, f) => { const d = await ac(); return new Promise((ok, no) => { const t = d.transaction(ad, kip), r = f(t); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error || new Error('Kayıt yapılamadı')); }); };
const o = (t, a) => t.objectStore(a);
export const fotolar = async () => (await is('foto', 'readonly', t => o(t, 'foto').getAll())).map(fotoDuzelt).filter(Boolean).sort((a, b) => b.olusma - a.olusma);
export const foto = async id => fotoDuzelt(await is('foto', 'readonly', t => o(t, 'foto').get(id)));
export const resim = id => is('resim', 'readonly', t => o(t, 'resim').get(id));
export const kucuk = id => is('resim', 'readonly', t => o(t, 'resim').get(id + '-k'));
export const fotoYaz = (f, r, k) => is(['foto', 'resim'], 'readwrite', t => { o(t, 'foto').put(f); if (r) o(t, 'resim').put(r, f.id); if (k) o(t, 'resim').put(k, f.id + '-k'); });
export const fotoSil = id => is(['foto', 'resim'], 'readwrite', t => { o(t, 'foto').delete(id); o(t, 'resim').delete(id); o(t, 'resim').delete(id + '-k'); });
export const eller = async () => (await is('el', 'readonly', t => o(t, 'el').getAll())).map(elDuzelt).filter(Boolean);
export const elYaz = e => is('el', 'readwrite', t => o(t, 'el').put(e));
export const elSil = id => is('el', 'readwrite', t => o(t, 'el').delete(id));
export const odalar = async () => (await is('oda', 'readonly', t => o(t, 'oda').getAll())).map(odaDuzelt).filter(Boolean).sort((a, b) => b.olusma - a.olusma);
export const oda = async id => odaDuzelt(await is('oda', 'readonly', t => o(t, 'oda').get(id)));
export const odaYaz = x => is('oda', 'readwrite', t => o(t, 'oda').put(x));
export const odaSil = id => is('oda', 'readwrite', t => o(t, 'oda').delete(id));
export const kimlik = () => crypto.randomUUID();

const A = 'mira-ayar', VARSAYILAN = { birim: 'oto', miknatis: true, dxf: 'cm', goz: 1.5, terazi: null, bakisKay: 0, gordu: false, kameralar: [] };
export const ayar = () => { let a = {}; try { a = JSON.parse(localStorage.getItem(A)) || {}; } catch { /* bozuk ayar yok sayılır */ } const s = { ...VARSAYILAN }; if (['oto', 'cm', 'm'].includes(a.birim)) s.birim = a.birim; if (['cm', 'm', 'mm'].includes(a.dxf)) s.dxf = a.dxf; for (const k of ['miknatis', 'gordu']) if (typeof a[k] === 'boolean') s[k] = a[k]; if (a.goz > .3 && a.goz < 3) s.goz = a.goz; if (Math.abs(a.bakisKay) < .1) s.bakisKay = a.bakisKay; if (a.terazi && ['x', 'y', 'e'].every(k => Math.abs(a.terazi[k]) < 10)) s.terazi = { x: a.terazi.x, y: a.terazi.y, e: a.terazi.e }; s.kameralar = (Array.isArray(a.kameralar) ? a.kameralar : []).slice(0, 20).map(kameraDuzelt).filter(Boolean); return s; };
export const ayarYaz = d => { const a = { ...ayar(), ...d }; try { localStorage.setItem(A, JSON.stringify(a)); } catch { /* yer yoksa ayar kalıcı olmaz */ } return a; };

// Okunan her kayıt (yedekten gelenler dahil) tek tek denetlenir; tanınmayan alan atılır.
const n = (v, a, b, y) => typeof v === 'number' && v >= a && v <= b ? v : y, m = (v, k) => typeof v === 'string' ? v.slice(0, k) : '';
const pn = p => Array.isArray(p) && p.length === 2 && p.every(x => Number.isFinite(x) && Math.abs(x) < 1e5) ? [p[0], p[1]] : null, pl = (l, k) => Array.isArray(l) && l.length <= k && l.every(pn) ? l.map(pn) : null;
const KIMLIK = /^[\w-]{1,60}$/, kimMi = v => typeof v === 'string' && KIMLIK.test(v), RENK = /^#[0-9a-f]{6}$/i;
const giydirDuzelt = g => g && ['seramik', 'boya', 'dolgu'].includes(g.tur) ? { tur: g.tur, en: n(g.en, .01, 5, .3), boy: n(g.boy, .01, 5, .6), derz: n(g.derz, 0, .05, .002), desen: ['duz', 'yarim', 'ucte', 'dik', 'balik'].includes(g.desen) ? g.desen : 'duz', renk: RENK.test(g.renk) ? g.renk : '#e8e6e1', derzRenk: RENK.test(g.derzRenk) ? g.derzRenk : '#8f8f8c', kay: pn(g.kay) || [0, 0], fire: n(g.fire, 0, 100, 10), kutuda: n(g.kutuda, 0, 10000, 0), kat: n(g.kat, 1, 10, 2), verim: n(g.verim, .1, 100, 10), kalin: n(g.kalin, .0005, 2, .02), goster: g.goster !== false } : null;
// Tanıtılmış kamera: ölçülen odak ve bükülme. Fotoğrafa kopyası yazılır; tanım sonradan silinse de eski ölçüler değişmez.
const tanimDuzelt = t => t && t.f35 >= 8 && t.f35 <= 500 && Math.abs(t.k1) < .1 && t.fGuven > 0 && t.fGuven < .1 && t.k1Guven > 0 && t.k1Guven < .1 ? { f35: t.f35, k1: t.k1, fGuven: t.fGuven, k1Guven: t.k1Guven } : null;
export const kameraDuzelt = k => { const t = tanimDuzelt(k); return t && typeof k.kam === 'string' && k.kam ? { kam: m(k.kam, 90), ad: m(k.ad, 60) || 'Kamera', oran: n(k.oran, 1, 4, 4 / 3), tarih: m(k.tarih, 30), adet: n(k.adet, 1, 20, 1), ...t } : null; };
export const tanimi = tanimDuzelt;
export const kameraKoy = k => ayarYaz({ kameralar: [k, ...ayar().kameralar.filter(x => x.kam !== k.kam)] });
export const kameraSil = kam => ayarYaz({ kameralar: ayar().kameralar.filter(x => x.kam !== kam) });
export function fotoDuzelt(f) {
  if (!f || !kimMi(f.id) || !(f.w > 0 && f.w < 2e4 && f.h > 0 && f.h < 2e4)) return null; const r = f.ref, p = r && pl(r.p, 4); let ref = null;
  if (p && r.tur === 'dortgen' && p.length === 4 && (r.en > 0 || r.boy > 0)) ref = { tur: 'dortgen', p, en: n(r.en, .005, 500, null), boy: n(r.boy, .005, 500, null), s: n(r.s, .1, 50, 1.5), ad: m(r.ad, 60) }; else if (p && r.tur === 'cizgi' && p.length === 2 && r.uz > 0) ref = { tur: 'cizgi', p, uz: n(r.uz, .005, 500, 1), s: n(r.s, .1, 50, 1.5), ad: m(r.ad, 60) };
  if (ref && r.pay > 0 && r.pay < 5) ref.pay = r.pay;
  const ol = (Array.isArray(f.olculer) ? f.olculer : []).slice(0, 500).map(o => { const p = o && pl(o.p, 2000); return p && kimMi(o.id) && ['uzunluk', 'alan', 'dikdortgen', 'say'].includes(o.tur) ? { id: o.id, tur: o.tur, ad: m(o.ad, 80) || 'Ölçü', p, s: p.map((_, i) => n(o.s?.[i], .1, 50, 1.5)), z: n(o.z, -20, 20, 0), carpan: n(o.carpan, 1, 1e4, 1), dus: o.dus === true, gercek: n(o.gercek, .001, 500, null), kat: o.kat === true, giydir: giydirDuzelt(o.giydir) } : null; }).filter(Boolean);
  return { id: f.id, ad: m(f.ad, 80) || 'Fotoğraf', yer: m(f.yer, 80), tarih: m(f.tarih, 30), olusma: n(f.olusma, 0, 1e14, 0), w: Math.round(f.w), h: Math.round(f.h), f35: n(f.f35, 8, 500, 26), fGuven: n(f.fGuven, .001, 1, .15), fBilgi: f.fBilgi === true, kam: m(f.kam, 90), tanim: tanimDuzelt(f.tanim), ornek: f.ornek === true, ref, olculer: ol, ozet: m(f.ozet, 120) };
}
export const elDuzelt = e => e && kimMi(e.id) && ['uzunluk', 'alan', 'hacim', 'adet'].includes(e.tur) && e.v > 0 && e.v < 1e9 ? { id: e.id, ad: m(e.ad, 80) || 'Ölçü', yer: m(e.yer, 80), tur: e.tur, v: e.v, pay: n(e.pay, 0, 1e9, 0), carpan: n(e.carpan, 1, 1e4, 1), kaynak: e.kaynak === 'yukseklik' ? 'yukseklik' : 'el', olusma: n(e.olusma, 0, 1e14, 0) } : null;

const TUR = { duvar: ['boya', 'seramik', 'yok'], tavan: ['boya', 'yok'], zemin: ['seramik', 'parke', 'yok'], supurge: ['var', 'yok'] }, SINIR = { kat: [1, 10], verim: [.1, 100], en: [.01, 5], boy: [.01, 5], derz: [0, .05], fire: [0, 100], yuk: [0, 20], kutu: [0, 100], boyu: [.2, 20] };
const malDuzelt = g => Object.fromEntries(Object.entries(MAL).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).map(([a, y]) => { const x = g?.[k]?.[a]; return [a, a === 'tur' ? (TUR[k].includes(x) ? x : y) : a === 'desen' ? (['duz', 'yarim', 'ucte', 'dik', 'balik'].includes(x) ? x : y) : n(x, ...SINIR[a], y)]; }))]));
export const odaDuzelt = x => x && kimMi(x.id) ? { id: x.id, ad: m(x.ad, 80) || 'Oda', boy: n(x.boy, .5, 20, null), zemin: n(x.zemin, .1, 1e5, null), olusma: n(x.olusma, 0, 1e14, 0), mal: malDuzelt(x.mal), duvarlar: (Array.isArray(x.duvarlar) ? x.duvarlar : []).slice(0, 60).map(d => { if (!d || !kimMi(d.id)) return null; const t = { id: d.id, dis: d.dis === true }; return kimMi(d.foto) ? { ...t, foto: d.foto } : d.en > 0 && d.en <= 500 ? { ...t, foto: null, en: d.en, boy: n(d.boy, .3, 50, null), bosluk: (Array.isArray(d.bosluk) ? d.bosluk : []).slice(0, 20).map(b => b && b.en > 0 && b.en <= 100 && b.boy > 0 && b.boy <= 50 ? { kapi: b.kapi === true, en: b.en, boy: b.boy, adet: Math.round(n(b.adet, 1, 50, 1)) } : null).filter(Boolean) } : null; }).filter(Boolean) } : null;
