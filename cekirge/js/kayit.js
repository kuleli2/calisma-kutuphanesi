// Her şey yalnız bu cihazda durur. Okunan (ya da yedekten gelen) her alan denetlenir; bozuk olan atılır.
import { turnuva } from './turnuva.js'; import { rakip } from './rakipler.js'; import { DERSLER } from './ders.js'; import { Konum } from './kurallar.js'; import { REPERTUAR } from './repertuar.js'; import { OYUNSONLARI } from './oyunsonlari.js'; import { IDDIA } from './iddia.js';
const AD = 'cekirge-1', HAMLE = /^[a-h][1-8][a-h][1-8][nbrq]?$/;
export const ESYA = {
  ceviz: { ad: 'Ceviz tahta', fiyat: 400, tur: 'tahta', soz: 'Kareleri gerçek ahşap tonunda.' },
  minder: { ad: 'Yeşil turnuva örtüsü', fiyat: 300, tur: 'tahta', soz: 'Turnuva salonlarındaki rulo örtü.' },
  luletasi: { ad: 'Lületaşı tahta', fiyat: 1500, tur: 'tahta', soz: 'Eskişehir’den. Süt beyazı ve bal rengi.' },
  torna: { ad: 'Eski torna takımı', fiyat: 900, tur: 'takim', soz: '1800’lerin ince tornalı taşları.' },
  soyut: { ad: 'Suretsiz takım', fiyat: 1300, tur: 'takim', soz: 'Orta Çağ İslam takımlarının kubbeli biçimi.' },
  cerceve: { ad: 'Ece’ye yeni çerçeve', fiyat: 750, tur: 'hediye', soz: 'Sol sapı bantlı olanı bırakması için.' },
  atki: { ad: 'Ece’ye atkı', fiyat: 350, tur: 'hediye', soz: 'Kareli. Başka desen kabul etmiyor.' },
};
export const FON = 20000, ARSIV_SINIR = 300;
const bos = () => ({ surum: 1, son: 0, basladi: false, puan: 600, sapma: 220, enYuksek: 0, tisort: null, dolap: [], kus: null, kusSayisi: 0, macSayisi: 0, gun: { g: '', l: [], s: [], puan: 0, n: 0, seri: 0, enSeri: 0, gor: [], t: {}, log: [] }, oyunsonu: {}, acilis: { b: '', e: '', d: '', k: {} }, karne: '', para: 500, fon: 0, fonSahne: 0, dereceler: [], kademeSahne: [], dersler: [], esya: [], tahta: '', takim: '', hatalar: [], raporlar: [], defter: [], gecmis: [], turnuva: null, mac: null, kupa: [], istat: {}, bitti: false, ayar: { ses: true, yas: true, konus: false, okuyan: '', gece: 'oto' } });
const sayi = (x, a, b, v) => Number.isFinite(x) ? Math.max(a, Math.min(b, x)) : v, metin = (x, n = 120) => typeof x === 'string' ? x.slice(0, n) : '';
const hamleler = (l, n = 700) => Array.isArray(l) && l.length <= n && l.every(x => typeof x === 'string' && HAMLE.test(x));
const FEN = /^[1-8pnbrqkPNBRQK/]{15,80} [wb] [KQkq-]{1,4} [a-h1-8-]{1,2} \d{1,3} \d{1,4}$/;
const oynanir = l => { const k = new Konum(); for (const y of l) { const h = k.bul(y); if (!h) return false; k.oyna(h); } return true; };
const GUN = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, NO = /^[A-Za-z0-9]{5}$/, tam = (x, a, b, v = a) => Math.round(sayi(x, a, b, v));
export function temizle(v) {
  const o = bos(); if (!v || typeof v !== 'object') return o;
  o.son = Math.round(sayi(v.son, 0, 1e14, 0)); o.basladi = v.basladi === true; o.bitti = v.bitti === true; o.puan = Math.round(sayi(v.puan, 100, 3400, 600)); o.sapma = sayi(v.sapma, 50, 350, 220); o.enYuksek = Math.round(sayi(v.enYuksek, 0, 3400, 0)); o.kusSayisi = Math.round(sayi(v.kusSayisi, 0, 3, 0));
  const ts = x => x && Number.isFinite(x.no) && Number.isFinite(x.hedef) ? { no: Math.round(sayi(x.no, 100, 3400, 600)), hedef: Math.round(sayi(x.hedef, 100, 3400, 800)) } : null; o.tisort = ts(v.tisort); if (Array.isArray(v.dolap)) o.dolap = v.dolap.map(ts).filter(Boolean).slice(-20); if (v.kus && Number.isInteger(v.kus.no) && v.kus.no >= 1 && v.kus.no <= 3) o.kus = { no: v.kus.no, kalan: Math.round(sayi(v.kus.kalan, 0, 9, 3)) };
  o.macSayisi = Math.round(sayi(v.macSayisi, 0, 1e6, 0)); o.para = Math.round(sayi(v.para, 0, 1e8, 500)); o.fon = Math.round(sayi(v.fon, 0, 1e8, 0)); o.fonSahne = Math.round(sayi(v.fonSahne, 0, 4, 0));
  for (let i = 0; i < 7; i++) { const d = v.dereceler?.[i]; o.dereceler[i] = Math.round(sayi(d, 0, 2, 0)); }
  if (Array.isArray(v.kademeSahne)) o.kademeSahne = [...new Set(v.kademeSahne.filter(x => Number.isInteger(x) && x > 0 && x < 7))];
  if (Array.isArray(v.dersler)) o.dersler = v.dersler.filter(x => DERSLER.some(d => d.id === x?.id)).slice(0, 40).map(x => ({ id: x.id, bitti: x.bitti === true }));
  if (Array.isArray(v.esya)) o.esya = [...new Set(v.esya.filter(x => typeof x === 'string' && Object.hasOwn(ESYA, x)))];
  if (o.esya.includes(v.tahta)) o.tahta = v.tahta; if (o.esya.includes(v.takim)) o.takim = v.takim;
  if (Array.isArray(v.hatalar)) o.hatalar = v.hatalar.filter(x => FEN.test(x?.fen) && HAMLE.test(x.oynanan) && HAMLE.test(x.iyi)).slice(-60).map(x => ({ fen: x.fen, oynanan: x.oynanan, iyi: x.iyi, tema: metin(x.tema, 20), metin: metin(x.metin, 200), cozuldu: Math.round(sayi(x.cozuldu, 0, 9, 0)) }));
  // puan boşsa oyun daha incelenmemiştir
  if (Array.isArray(v.raporlar)) o.raporlar = v.raporlar.filter(x => hamleler(x?.hamleler) && x.hamleler.length && oynanir(x.hamleler) && Array.isArray(x.puan) && Array.isArray(x.iyi) && (!x.puan.length || x.puan.length === x.hamleler.length + 1 && x.iyi.length === x.puan.length && x.puan.every(Number.isFinite) && x.iyi.every(y => y === '' || HAMLE.test(y)))).slice(-ARSIV_SINIR).map(x => ({ t: sayi(x.t, 0, 1e14, 0), ben: x.ben === -1 ? -1 : 1, rakip: metin(x.rakip, 40), rakipPuan: Math.round(sayi(x.rakipPuan, 0, 3500, 0)), yer: metin(x.yer, 60), sonuc: [0, .5, 1].includes(x.sonuc) ? x.sonuc : 0, neden: metin(x.neden, 20), hamleler: [...x.hamleler], puan: x.puan.map(Math.round), iyi: x.puan.length ? [...x.iyi] : [], fark: Math.round(sayi(x.fark, -400, 400, 0)), isabet: Number.isFinite(x.isabet) ? Math.round(sayi(x.isabet, 0, 100, 0)) : null }));
  if (Array.isArray(v.defter)) o.defter = v.defter.filter(x => Number.isFinite(x?.m)).slice(-60).map(x => ({ a: metin(x.a, 60), m: Math.round(x.m), t: sayi(x.t, 0, 1e14, 0) }));
  if (Array.isArray(v.gecmis)) o.gecmis = v.gecmis.filter(Number.isFinite).slice(-60).map(Math.round);
  if (Array.isArray(v.kupa)) o.kupa = v.kupa.filter(x => turnuva(x?.id)).slice(-60).map(x => ({ id: x.id, derece: Math.round(sayi(x.derece, 1, 8, 8)), t: sayi(x.t, 0, 1e14, 0) }));
  if (v.istat && typeof v.istat === 'object') for (const [a, n] of Object.entries(v.istat)) if (/^[a-z-]{1,20}$/.test(a)) o.istat[a] = sayi(n, 0, 1e6, 0);
  const g = v.gun; if (g && typeof g === 'object') { const nolar = (l, n) => Array.isArray(l) ? l.filter(x => typeof x === 'string' && NO.test(x)).slice(-n) : [];
    o.gun = { g: GUN.test(g.g) ? g.g : '', l: nolar(g.l, 5), s: Array.isArray(g.s) ? g.s.slice(0, 5).map(x => x === 1 ? 1 : 0) : [], puan: g.puan ? tam(g.puan, 400, 2700, 600) : 0, n: tam(g.n, 0, 1e6), seri: tam(g.seri, 0, 1e5), enSeri: tam(g.enSeri, 0, 1e5), gor: nolar(g.gor, 1200), t: {}, log: Array.isArray(g.log) ? g.log.filter(x => Array.isArray(x) && GUN.test(x[0])).slice(-90).map(x => [x[0], tam(x[1], 0, 5)]) : [] };
    if (g.t && typeof g.t === 'object') for (const [a, x] of Object.entries(g.t).slice(0, 40)) if (/^[a-z]{2,12}$/.test(a) && Array.isArray(x)) { const n = tam(x[1], 0, 1e6); o.gun.t[a] = [tam(x[0], 0, n), n]; } }
  for (const { id } of OYUNSONLARI) { const x = v.oyunsonu?.[id]; if (x && Number.isFinite(x.n)) o.oyunsonu[id] = { n: tam(x.n, 0, 1e6), temiz: x.temiz === true }; }
  for (const y of ['b', 'e', 'd']) if (REPERTUAR.some(r => r.yan === y && r.id === v.acilis?.[y])) o.acilis[y] = v.acilis[y];
  for (const r of REPERTUAR) r.yol.forEach((_, i) => { const x = v.acilis?.k?.[`${r.id}/${i}`]; if (Array.isArray(x) && GUN.test(x[1])) o.acilis.k[`${r.id}/${i}`] = [tam(x[0], 0, 5), x[1]]; });
  if (GUN.test(v.karne)) o.karne = v.karne;
  const t = v.turnuva, tr = t && turnuva(t.id);
  if (tr && Array.isArray(t.oyuncular) && t.oyuncular.length === tr.n && t.oyuncular[0]?.id === 'ben' && t.oyuncular.slice(1).every(x => rakip(x?.id)) && t.oyuncular.every(x => Number.isFinite(x.puan)) && Array.isArray(t.turlar) && t.turlar.length === tr.n - 1 && t.turlar.every(x => Array.isArray(x) && x.length === tr.n / 2 && x.every(c => Array.isArray(c) && c.length === 2 && c.every(q => Number.isInteger(q) && q >= 0 && q < tr.n))) && Number.isInteger(t.tur) && t.tur >= 0 && t.tur < tr.n && Array.isArray(t.sonuc) && t.sonuc.length === tr.n - 1 && t.sonuc.every((x, i) => Array.isArray(x) && x.length === (i < t.tur ? tr.n / 2 : 0) && x.every(s => [0, .5, 1].includes(s))))
    o.turnuva = { id: t.id, oyuncular: t.oyuncular.map(x => ({ id: x.id, puan: Math.round(x.puan) })), turlar: t.turlar.map(x => x.map(c => [c[0], c[1]])), tur: t.tur, sonuc: t.sonuc.map(x => [...x]), bitti: t.tur >= tr.n - 1, dosya: t.dosya === true, cay: t.cay === true };
  const m = v.mac; if (m && ['ece', 'turnuva', 'seviye', 'serbest'].includes(m.tur) && (m.tur !== 'serbest' || rakip(m.rakip)) && hamleler(m.hamleler) && (m.tur !== 'turnuva' || o.turnuva && !o.turnuva.bitti))
    o.mac = { tur: m.tur, ben: m.ben === -1 ? -1 : 1, hamleler: [...m.hamleler], guc: sayi(m.guc, 100, 3190, 800), rakip: m.tur === 'serbest' ? m.rakip : '', tempo: ['klasik', 'hizli', 'yildirim'].includes(m.tempo) ? m.tempo : '', sure: Array.isArray(m.sure) && m.sure.length === 2 && m.sure.every(Number.isFinite) ? m.sure.map(x => sayi(x, 0, 1e8, 0)) : null, ek: sayi(m.ek, 0, 6e4, 0), geri: Math.round(sayi(m.geri, 0, 999, 0)), ipucu: Math.round(sayi(m.ipucu, 0, 999, 0)), iddia: typeof m.iddia === 'string' && Object.hasOwn(IDDIA, m.iddia) && ['ece', 'serbest'].includes(m.tur) ? m.iddia : '', kayip: Array.isArray(m.kayip) ? m.kayip.filter(Number.isFinite).slice(0, 400) : [] };
  o.ayar.okuyan = metin(v.ayar?.okuyan, 200);
  for (const a of ['ses', 'yas', 'konus']) if (typeof v.ayar?.[a] === 'boolean') o.ayar[a] = v.ayar[a]; if (['oto', 'acik', 'koyu'].includes(v.ayar?.gece)) o.ayar.gece = v.ayar.gece;
  return o;
}
export let kayit = bos();
// Üç ayrı oyun tutulur. Birincisi eski sürümlerin kaydıdır, adı bu yüzden numarasızdır.
export const YER = 3; const SECILI = 'cekirge-secili', yerAdi = n => n === 1 ? AD : `${AD}-${n}`, bellek = {}; let no = 1;
const yaz = (a, v) => { bellek[a] = v; try { if (v === null) localStorage.removeItem(a); else localStorage.setItem(a, v); return true; } catch { return false; } }; // yer yoksa ya da gizli pencerede kayıtsız sürer
// Arşiv: oynanan her oyun. Ayrı ve sıkışık durur ki her hamlede yeniden yazılmasın.
export let arsiv = []; const arsivAdi = n => yerAdi(n) + '-arsiv';
const sik = r => [r.t, r.ben, r.rakip, r.rakipPuan, r.yer, r.sonuc, r.neden, r.hamleler.join(' '), r.puan.join(' '), r.iyi.map(x => x || '-').join(' '), r.fark, r.isabet];
const ac1 = x => { const bol = s => typeof s === 'string' && s ? s.split(' ') : []; return Array.isArray(x) ? { t: x[0], ben: x[1], rakip: x[2], rakipPuan: x[3], yer: x[4], sonuc: x[5], neden: x[6], hamleler: bol(x[7]), puan: bol(x[8]).map(Number), iyi: bol(x[9]).map(y => y === '-' ? '' : y), fark: x[10], isabet: x[11] } : null; };
const arsivAl = n => { const a = arsivAdi(n); let v = null; try { v = localStorage.getItem(a); } catch { /* erişim yok */ } try { const l = JSON.parse(v ?? bellek[a] ?? '[]'); return Array.isArray(l) ? temizle({ raporlar: l.map(ac1) }).raporlar : []; } catch { return []; } };
// Yer kalmadıysa en eskiler atılır
export function arsivYaz() { arsiv = arsiv.slice(-ARSIV_SINIR); while (!yaz(arsivAdi(no), JSON.stringify(arsiv.map(sik))) && arsiv.length > 20) arsiv = arsiv.slice(Math.ceil(arsiv.length / 4)); }
export function arsivle(r) { arsiv.push(r); arsivYaz(); }
export const yedek = () => ({ ...kayit, raporlar: arsiv });
const yukle = n => { no = n; kayit = al(n); arsiv = arsivAl(n); tasi(); };
// Eski sürümde ve yedekte oyunlar kaydın içindedir; arşive taşınır
function tasi() { if (!kayit.raporlar.length) return; const v = new Set(arsiv.map(r => r.t)); arsiv = [...arsiv, ...kayit.raporlar.filter(r => !v.has(r.t))].sort((a, b) => a.t - b.t); kayit.raporlar = []; arsivYaz(); yaz(yerAdi(no), JSON.stringify(kayit)); }
const al = n => { const a = yerAdi(n); let v = null; try { v = localStorage.getItem(a); } catch { /* erişim yok */ } try { return temizle(JSON.parse(v ?? bellek[a] ?? null)); } catch { return bos(); } };
export const dolu = k => k.basladi || !!k.mac;
export const oyunlar = () => Array.from({ length: YER }, (_, i) => ({ no: i + 1, secili: i + 1 === no, k: i + 1 === no ? kayit : al(i + 1) }));
export const sakla = () => { kayit.son = Date.now(); const s = JSON.stringify(kayit); while (!yaz(yerAdi(no), s) && arsiv.length > 20) { arsiv = arsiv.slice(Math.ceil(arsiv.length / 4)); arsivYaz(); } };
export function oyunAc(n) { if (dolu(kayit)) sakla(); yukle(n); yaz(SECILI, String(n)); return kayit; }
// Seçili yer boşsa en son oynanan açılır
export function sonOyun() { if (dolu(kayit)) return kayit; const l = oyunlar().filter(x => dolu(x.k)).sort((a, b) => b.k.son - a.k.son)[0]; return l ? oyunAc(l.no) : kayit; }
export const oku = () => { let n = 1; try { n = +localStorage.getItem(SECILI); } catch { /* erişim yok */ } yukle(Number.isInteger(n) && n >= 1 && n <= YER ? n : 1); return sonOyun(); };
export function yeniOyun(n) { const a = { ...kayit.ayar }; if (n !== no) oyunAc(n); kayit = bos(); kayit.ayar = a; arsiv = []; yaz(arsivAdi(n), null); sakla(); }
export const oyunSil = n => { if (n === no) { const a = kayit.ayar; kayit = bos(); kayit.ayar = a; arsiv = []; } yaz(yerAdi(n), null); yaz(arsivAdi(n), null); };
export const yedekten = (v, n = no) => { if (v?.surum !== 1 || v.basladi !== true) return false; if (n !== no) oyunAc(n); kayit = temizle(v); arsiv = []; yaz(arsivAdi(no), null); tasi(); sakla(); return true; };
// Para hareketi: eksiye düşmez. Deftere yazılır.
export function para(m, a) { m = Math.round(m); if (kayit.para + m < 0) m = -kayit.para; if (!m) return 0; kayit.para += m; kayit.defter.push({ a, m, t: Date.now() }); if (kayit.defter.length > 60) kayit.defter.shift(); return m; }
export const eceye = m => { kayit.fon += Math.abs(Math.round(m)); };
