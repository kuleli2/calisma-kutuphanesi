// Oda: sırayla çekilmiş duvarlardan plan, alanlar ve malzeme. Uzunluklar metre.
// Duvarın kendi eksenleri: x soldan sağa, y yukarı doğru eksi, zemin y = 0.
import { alan, kirp, orta, icinde } from './geo.js'; import { satirlar, alanMi } from './hesap.js'; import { dose, siparis, boya } from './doseme.js'; import { say } from './bicim.js';

export const MAL = { duvar: { tur: 'boya', kat: 2, verim: 10, en: .3, boy: .6, derz: .002, fire: 10, yuk: 0 }, tavan: { tur: 'boya', kat: 2, verim: 10 }, zemin: { tur: 'seramik', en: .6, boy: .6, derz: .002, fire: 10, desen: 'duz', kutu: 0 }, supurge: { tur: 'var', boyu: 2.4, fire: 10 } };
const elPay = u => Math.max(.005, u * .002), KAPI_ESIGI = .12;

// Fotoğraftaki duvar: boşluk olmayan en büyük alan.
export const anaAlan = R => R.filter(r => alanMi(r.o) && !r.o.dus && Number.isFinite(r.v)).sort((a, b) => b.v - a.v)[0] || null;
const kutusu = p => { const X = p.map(q => q[0]), Y = p.map(q => q[1]); return [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)]; };

/* d: {foto} ya da {en, boy, bosluk: [{kapi, en, boy, adet}]}
   Dönen: {en, enPay, boy, cokgen, bosluk: [{kapi, en, boy, cokgen}], net, netPay} ya da {eksik: neden} */
export function duvarOku(d, foto, odaBoy) {
  if (d.foto) {
    if (!foto) return { eksik: 'Fotoğrafı silinmiş' }; if (!foto.ref) return { eksik: 'Köşeleri işaretlenmedi' }; let r; try { r = anaAlan(satirlar(foto)); } catch { r = null; } if (!r) return { eksik: 'Duvar alanı ölçülmedi' };
    const [x0, , x1, y1] = kutusu(r.cokgen), tasi = p => p.map(q => [q[0] - x0, q[1] - y1]), y0 = Math.min(...r.cokgen.map(q => q[1])), en = x1 - x0;
    const bosluk = r.bosluk.flatMap((o, i) => { const c = tasi(r.boslukCokgen[i]), [a, b, e, f] = kutusu(c); return Array.from({ length: Math.min(50, o.carpan || 1) }, (_, j) => ({ kapi: f > -KAPI_ESIGI, en: e - a, boy: f - b, cokgen: j ? null : c, alan: alan(c) })); });
    const tasan = bosluk.some(b => { if (!b.cokgen) return false; const [a, t, e, f] = kutusu(b.cokgen); return a < -.15 || e > en + .15 || t < y0 - y1 - .15 || f > .15; });
    return { tasan, en, enPay: r.enPay ?? Math.min(en, r.pay / Math.max(.1, y1 - y0)), boy: y1 - y0, cokgen: tasi(r.cokgen), bosluk, net: r.net, netPay: r.netPay };
  }
  const boy = d.boy || odaBoy; if (!(d.en > 0 && boy > 0)) return { eksik: 'Ölçüsü yok' };
  const l = d.bosluk.flatMap(b => Array.from({ length: b.adet }, () => ({ kapi: b.kapi, en: b.en, boy: Math.min(b.boy, boy) }))), ara = Math.max(0, d.en - l.reduce((s, b) => s + b.en, 0)) / (l.length + 1); let x = ara;
  const bosluk = l.map(b => { const y = b.kapi ? 0 : -Math.min(boy - b.boy, .9), c = [[x, y - b.boy], [x + b.en, y - b.boy], [x + b.en, y], [x, y]]; x += b.en + ara; return { ...b, cokgen: c, alan: b.en * b.boy }; });
  const net = Math.max(0, d.en * boy - bosluk.reduce((s, b) => s + b.alan, 0)); return { en: d.en, enPay: elPay(d.en), boy, cokgen: [[0, -boy], [d.en, -boy], [d.en, 0], [0, 0]], bosluk, net, netPay: elPay(d.en) * boy + elPay(boy) * d.en };
}

/* Duvarlar içeriden bakınca sağa doğru sıralıdır; köşeler 90 derece. dis: duvarın sağındaki köşe odaya doğru çıkıntılı.
   Uzunluklar, hata paylarına göre tartılıp plan kapanacak biçimde dengelenir (poligon dengelemesi). */
export function plan(D) {
  const n = D.length, yon = []; let y = 0; for (const d of D) { yon.push(y); y += d.dis ? 3 : 1; } const don = D.reduce((s, d) => s + (d.dis ? -1 : 1), 0), V = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(v => v), kapali = n >= 4 && don === 4;
  const diz = L => { const p = [[0, 0]]; L.forEach((l, i) => { const v = V[yon[i] % 4], a = p.at(-1); p.push([a[0] + v[0] * l, a[1] + v[1] * l]); }); return p; }, ham = D.map(d => d.en);
  if (!kapali) return { kapali: false, neden: n < 4 ? 'az' : 'kose', p: diz(ham), L: ham };
  const dengele = L => { const l = [...L]; for (const k of [0, 1]) { let a = 0, q = 0; D.forEach((d, i) => { const s = V[yon[i] % 4][k]; a += s * L[i]; q += s * s * d.enPay ** 2; }); D.forEach((d, i) => { const s = V[yon[i] % 4][k]; if (s) l[i] -= s * d.enPay ** 2 * a / q; }); } return l; };
  const acik = [0, 1].map(k => D.reduce((s, d, i) => s + V[yon[i] % 4][k] * d.en, 0)), sinir = [0, 1].map(k => 1.4 * Math.sqrt(D.reduce((s, d, i) => s + (V[yon[i] % 4][k] * d.enPay) ** 2, 0)) + .01), tutuyor = [0, 1].every(k => Math.abs(acik[k]) <= sinir[k]);
  const isaretli = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2, L = dengele(ham), p = diz(L).slice(0, -1), A = isaretli(p); if (!(A > 0) || L.some(l => !(l > 0))) return { kapali: false, neden: 'kose', p: diz(ham), L: ham };
  // Aynı telefon ve aynı yükseklik kullanıldığı için paylar birlikte yürür: karekökle değil düz toplanır.
  const pay = f => { const v = f(L); return Math.abs(D.reduce((s, d, i) => { const h = ham.map((u, j) => j === i ? u + d.enPay : u); return s + Math.abs(f(dengele(h)) - v); }, 0)); };
  // Duvarlar birbirini tutmuyorsa hangisinin yanlış olduğu bilinmez: farkın yarısı da paya eklenir.
  const [bx0, by0, bx1, by1] = kutusu(p), ek = tutuyor ? 0 : (Math.abs(acik[0]) * (by1 - by0) + Math.abs(acik[1]) * (bx1 - bx0)) / 2;
  return { kapali: true, tutuyor, acik, p, L, alan: A, alanPay: ek + pay(l => isaretli(diz(l).slice(0, -1))), cevre: L.reduce((a, b) => a + b, 0), cevrePay: pay(l => l.reduce((a, b) => a + b, 0)) };
}

const kare = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
// Duvarın zeminden h yüksekliğe kadarki net alanı
const altAlan = (w, h) => { const k = kare(-1, -h, w.en + 1, 0); return Math.max(0, alan(kirp(w.cokgen, k)) - w.bosluk.reduce((s, b) => s + (b.cokgen ? alan(kirp(b.cokgen, k)) : b.alan), 0)); };

export function odaHesap(oda, fotolar) {
  const D = oda.duvarlar.map(d => ({ d, ...duvarOku(d, d.foto ? fotolar.get(d.foto) : null, oda.boy) })), iyi = D.filter(w => !w.eksik), P = iyi.length && iyi.length === D.length ? plan(iyi.map(w => ({ en: w.en, enPay: w.enPay, dis: w.d.dis }))) : null, top = k => iyi.reduce((s, w) => s + w[k], 0);
  const zemin = oda.zemin > 0 ? { v: oda.zemin, pay: 0, elle: true } : P?.kapali ? { v: P.alan, pay: P.alanPay } : null, kapilar = iyi.flatMap(w => w.bosluk.filter(b => b.kapi)), cevre = P?.kapali ? P.cevre : top('en'), S = { v: Math.max(0, cevre - kapilar.reduce((s, b) => s + b.en, 0)), pay: P?.kapali ? P.cevrePay : top('enPay') };
  return { D, P, duvar: { v: top('net'), pay: top('netPay') }, zemin, supurge: S, kapi: kapilar.length, pencere: iyi.reduce((s, w) => s + w.bosluk.length, 0) - kapilar.length, malzeme: iyi.length ? malzemeler(oda.mal, iyi, P, zemin, S) : [] };
}

// Dönen: [{k, ad, metin, kalem: [[ad, birim, miktar]]}]
function malzemeler(m, W, P, zemin, S) {
  const r = [], boyaYaz = (A, g) => `${say(A, 1)} m², ${g.kat} kat: ${say(boya(A, g.kat, g.verim), 1)} litre boya`, olcu = g => `${say(g.en * 100, 0)}×${say(g.boy * 100, 0)}`, net = W.reduce((s, w) => s + w.net, 0);
  { const g = m.duvar; if (g.tur === 'boya') r.push({ k: 'duvar', ad: 'Duvar', metin: boyaYaz(net, g), kalem: [['Duvar boyası', 'litre', boya(net, g.kat, g.verim)]] });
    else if (g.tur === 'seramik') { let tam = 0, kesik = 0, A = 0, cok = false; for (const w of W) { const h = g.yuk > 0 ? Math.min(g.yuk, w.boy) : w.boy, c = kirp(w.cokgen, kare(-1, -h, w.en + 1, 0)); A += altAlan(w, h); const d = dose(c, w.bosluk.map(b => b.cokgen).filter(Boolean), { ...g, desen: 'duz', bas: [0, -g.boy] }); if (!d) continue; if (d.cok) cok = true; else { tam += d.tam; kesik += d.kesik; } }
      const q = siparis({ tam, kesik }, g.fire, 0), ust = Math.max(0, net - A), var2 = g.yuk > 0 && ust > .05, adet = cok ? Math.ceil(A / ((g.en + g.derz) * (g.boy + g.derz)) * (1 + g.fire / 100)) : q.gerekli; r.push({ k: 'duvar', ad: 'Duvar', metin: `${say(A, 1)} m² seramik ${olcu(g)}. ${cok ? 'Yaklaşık' : `${say(tam, 0)} tam, ${say(kesik, 0)} kesik; fireyle`} ${say(adet, 0)} adet` + (var2 ? `. Üstü ${boyaYaz(ust, g)}` : ''), kalem: [[`Duvar seramiği ${olcu(g)}`, 'adet', adet], ...(var2 ? [['Duvar boyası', 'litre', boya(ust, g.kat, g.verim)]] : [])] }); }
    else r.push({ k: 'duvar', ad: 'Duvar', metin: 'Hesaplanmıyor', kalem: [] }); }
  { const g = m.zemin; if (g.tur === 'yok') r.push({ k: 'zemin', ad: 'Zemin', metin: 'Hesaplanmıyor', kalem: [] }); else if (!zemin) r.push({ k: 'zemin', ad: 'Zemin', metin: 'Plan kapanınca hesaplanır', kalem: [] });
    else if (g.tur === 'parke') { const A = zemin.v * (1 + g.fire / 100), kutu = g.kutu > 0 ? Math.ceil(A / g.kutu - 1e-9) : 0; r.push({ k: 'zemin', ad: 'Zemin', metin: `${say(zemin.v, 1)} m² parke, fireyle ${say(A, 1)} m²` + (kutu ? `, ${kutu} paket` : ''), kalem: [['Parke', 'm²', A], ...(kutu ? [['Parke paketi', 'adet', kutu]] : [])] }); }
    else { const c = P?.kapali && !zemin.elle ? P.p : null, d = c && dose(c, [], { ...g, bas: [Math.min(...c.map(q => q[0])), Math.min(...c.map(q => q[1]))] }), tamam = d && !d.cok, q = tamam ? siparis(d, g.fire, 0).gerekli : Math.ceil(zemin.v / ((g.en + g.derz) * (g.boy + g.derz)) * (1 + g.fire / 100)); r.push({ k: 'zemin', ad: 'Zemin', metin: `${say(zemin.v, 1)} m² seramik ${olcu(g)}. ` + (tamam ? `${say(d.tam, 0)} tam, ${say(d.kesik, 0)} kesik; fireyle ${say(q, 0)} adet` : `Yaklaşık ${say(q, 0)} adet`), kalem: [[`Zemin seramiği ${olcu(g)}`, 'adet', q]] }); } }
  { const g = m.supurge, n = Math.ceil(S.v * (1 + g.fire / 100) / g.boyu - 1e-9); r.push(g.tur === 'var' ? { k: 'supurge', ad: 'Süpürgelik', metin: `${say(S.v, 1)} m, fireyle ${n} boy (${say(g.boyu, 2).replace(/,?0+$/, '')} m)`, kalem: [['Süpürgelik', 'boy', n]] } : { k: 'supurge', ad: 'Süpürgelik', metin: 'Hesaplanmıyor', kalem: [] }); }
  { const g = m.tavan; r.push({ k: 'tavan', ad: 'Tavan', metin: g.tur !== 'boya' ? 'Hesaplanmıyor' : zemin ? boyaYaz(zemin.v, g) : 'Plan kapanınca hesaplanır', kalem: g.tur === 'boya' && zemin ? [['Tavan boyası', 'litre', boya(zemin.v, g.kat, g.verim)]] : [] }); }
  return r;
}

// Köşeleri işaretlenen duvarın içine çizilen dikdörtgen kapı ya da penceredir.
export function boslukMu(r, ana) { if (!ana || r === ana || r.o.tur !== 'dikdortgen' || r.v > .8 * ana.v || !icinde(orta(r.cokgen), ana.cokgen)) return null; return kutusu(ana.cokgen)[3] - kutusu(r.cokgen)[3] < KAPI_ESIGI ? 'Kapı' : 'Pencere'; }
