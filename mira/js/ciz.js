// Ölçülerin çizimi: hem ekranda hem dışarı verilen resimde aynı çizgiler kullanılır.
import { orta, icinde } from './geo.js'; import { dose } from './doseme.js'; import { olcuYaz } from './bicim.js';
const KIRMIZI = '#d5202c', BEYAZ = '#ffffff', KOYU = '#14181a', MAVI = '#1673a8';
const ADIM = [.001, .005, .01, .05, .1, .5, 1, 5, 10, 50];

// Mira gibi, gerçek ölçüsü eşit aralıklı kırmızı beyaz çizgi. yer: düzlem → ekran
export function miraCizgi(x, a, b, yer, k = 1, renk = KIRMIZI) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), P = yer(a), Q = yer(b), ekran = Math.hypot(P[0] - Q[0], P[1] - Q[1]); if (!(ekran > 1)) return;
  const adim = ADIM.find(s => L / s <= 24 && ekran / (L / s) >= 9 * k) ?? L, n = Math.min(60, Math.ceil(L / adim - 1e-6)), at = t => yer([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  x.lineCap = 'butt'; x.lineWidth = 7 * k; x.strokeStyle = KOYU; x.beginPath(); x.moveTo(...P); x.lineTo(...Q); x.stroke();
  for (let i = 0; i < n; i++) { x.strokeStyle = i % 2 ? BEYAZ : renk; x.lineWidth = 4.6 * k; x.beginPath(); x.moveTo(...at(i * adim / L)); x.lineTo(...at(Math.min(1, (i + 1) * adim / L))); x.stroke(); }
}
const uc = (x, p, q, k) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, n = [-(q[1] - p[1]) / L * 9 * k, (q[0] - p[0]) / L * 9 * k]; for (const [w, r] of [[5, KOYU], [2.2, BEYAZ]]) { x.lineWidth = w * k; x.strokeStyle = r; x.beginPath(); x.moveTo(p[0] - n[0], p[1] - n[1]); x.lineTo(p[0] + n[0], p[1] + n[1]); x.stroke(); } };
export function etiket(x, p, yazi, kucuk, k = 1, secili = false, renk = KOYU) {
  x.textBaseline = 'middle'; x.textAlign = 'left'; const f1 = `600 ${17 * k}px "Barlow Condensed", sans-serif`, f2 = `600 ${12.5 * k}px "Barlow Condensed", sans-serif`; x.font = f1; const a = x.measureText(yazi).width; x.font = f2; const b = kucuk ? x.measureText(kucuk).width + 5 * k : 0, w = a + b + 14 * k, h = 24 * k, X = p[0] - w / 2, Y = p[1] - h / 2;
  x.fillStyle = secili ? renk : BEYAZ; x.strokeStyle = secili ? BEYAZ : renk; x.lineWidth = 1.5 * k; x.beginPath(); x.roundRect(X, Y, w, h, 3 * k); x.fill(); x.stroke(); x.fillStyle = secili ? BEYAZ : renk; x.font = f1; x.fillText(yazi, X + 7 * k, p[1] + 1 * k); if (kucuk) { x.globalAlpha = .72; x.font = f2; x.fillText(kucuk, X + 7 * k + a + 5 * k, p[1] + 1.5 * k); x.globalAlpha = 1; } return [X, Y, w, h];
}
const yol = (x, p) => { p.forEach((q, i) => i ? x.lineTo(...q) : x.moveTo(...q)); x.closePath(); };

// r: hesap satırı, yer: düzlem → ekran, k: çizgi ölçeği
export function olcuCiz(x, r, yer, { k = 1, secili = false, birim = 'oto', ham } = {}) {
  const o = r.o;
  if (o.tur === 'say') { o.p.forEach((p, i) => { const q = ham(p); x.beginPath(); x.arc(q[0], q[1], 10 * k, 0, 7); x.fillStyle = secili ? KIRMIZI : BEYAZ; x.fill(); x.lineWidth = 1.5 * k; x.strokeStyle = KOYU; x.stroke(); x.fillStyle = secili ? BEYAZ : KOYU; x.font = `600 ${(i > 98 ? 9 : 12) * k}px "Barlow Condensed", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(i + 1, q[0], q[1] + .5 * k); }); return; }
  const g = r.cokgen, e = g.map(yer); if (e.some(p => !Number.isFinite(p[0] + p[1]))) return;
  const kapali = o.tur !== 'uzunluk', renk = o.dus ? MAVI : KIRMIZI;
  if (kapali && !o.giydir?.goster) { x.save(); x.beginPath(); yol(x, e); x.fillStyle = o.dus ? 'rgba(22,115,168,.26)' : `rgba(213,32,44,${secili ? .2 : .13})`; x.fill(); if (o.dus) { x.clip(); x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 1.2 * k; const X = e.map(p => p[0]), Y = e.map(p => p[1]), a = Math.min(...X), b = Math.max(...X), c = Math.min(...Y), d = Math.max(...Y), s = 11 * k; if ((b - a + d - c) / s < 2000) { x.beginPath(); for (let i = a - (d - c); i < b; i += s) { x.moveTo(i, d); x.lineTo(i + d - c, c); } x.stroke(); } } x.restore(); }
  for (let i = 0; i < g.length - (kapali ? 0 : 1); i++) miraCizgi(x, g[i], g[(i + 1) % g.length], yer, secili ? k * 1.15 : k, renk);
  if (!kapali) { uc(x, e[0], e[1], k); uc(x, e.at(-1), e.at(-2), k); }
}
const etiketBoy = (x, yazi, kucuk, k) => { x.font = `600 ${17 * k}px "Barlow Condensed", sans-serif`; const a = x.measureText(yazi).width; x.font = `600 ${12.5 * k}px "Barlow Condensed", sans-serif`; return a + (kucuk ? x.measureText(kucuk).width + 5 * k : 0) + 14 * k; };
const cakisir = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
// dolu: önceden konmuş etiketlerin kutuları. Alan etiketi boşlukların ve öbür etiketlerin üstüne düşmeyen bir yere konur.
export function olcuEtiket(x, r, yer, { k = 1, secili = false, birim = 'oto', ad = false, dolu = [] } = {}) {
  const o = r.o; if (o.tur === 'say') return; const e = r.cokgen.map(yer); if (e.some(p => !Number.isFinite(p[0] + p[1]))) return;
  const X = e.map(p => p[0]), Y = e.map(p => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), b = olcuYaz(o.tur, r.net, r.netPay, birim), S = []; let p = orta(e);
  if (o.tur === 'dikdortgen') { const w = q => q.deger + (q.birim === 'm' ? ' m' : ''), a = olcuYaz('uzunluk', r.en, r.enPay, birim), c = olcuYaz('uzunluk', r.boy, r.boyPay, birim); S.push([`${w(a)} × ${w(c)}`, a.birim === 'cm' && c.birim === 'cm' ? 'cm' : '']); }
  if (!S.length || y1 - y0 > 84 * k) S.push([(o.dus ? '−' : '') + b.deger + ' ' + b.birim, '±' + b.pay]);
  const W = Math.max(...S.map(s => etiketBoy(x, ...s, k))), H = (S.length * 28 - 4 + (ad ? 20 : 0)) * k, kutu = q => [q[0] - W / 2, q[1] - H / 2, W, H], bos = (r.boslukCokgen || []).map(g => { const n = g.map(yer), a = n.map(v => v[0]), c = n.map(v => v[1]), l = Math.min(...a), t = Math.min(...c); return [l, t, Math.max(...a) - l, Math.max(...c) - t]; }), A = [];
  if (o.tur === 'uzunluk') { let en = 0, i = 0; for (let j = 0; j < e.length - 1; j++) { const L = Math.hypot(e[j + 1][0] - e[j][0], e[j + 1][1] - e[j][1]); if (L > en) { en = L; i = j; } } const [u, v] = [e[i], e[i + 1]], yatik = Math.abs(v[0] - u[0]) > Math.abs(v[1] - u[1]); for (const t of [.5, .3, .7, .15, .85]) { const m = [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t]; for (const s of [-1, 1]) A.push(yatik ? [m[0], m[1] + s * (H / 2 + 8 * k)] : [m[0] - s * (W / 2 + 9 * k), m[1]]); } }
  else { A.push(p); const n = []; for (let i = 1; i < 10; i++) for (let j = 1; j < 10; j++) { const q = [x0 + (x1 - x0) * i / 10, y0 + (y1 - y0) * j / 10]; if (icinde(q, e)) n.push(q); } n.sort((a, c) => Math.hypot(a[0] - p[0], a[1] - p[1]) - Math.hypot(c[0] - p[0], c[1] - p[1])); A.push(...n); }
  p = A.find(q => ![...dolu, ...bos].some(d => cakisir(kutu(q), d))) || A.find(q => !dolu.some(d => cakisir(kutu(q), d))) || A[0]; r.kutu = kutu(p); dolu.push(r.kutu);
  let y = p[1] - H / 2 + 12 * k; for (const s of S) { etiket(x, [p[0], y], ...s, k, secili, o.dus ? MAVI : KOYU); y += 28 * k; }
  if (ad) { x.font = `600 ${13 * k}px Barlow, sans-serif`; x.textAlign = 'center'; x.lineWidth = 3 * k; x.lineJoin = 'round'; x.strokeStyle = 'rgba(0,0,0,.65)'; y -= 6 * k; x.strokeText(o.ad, p[0], y); x.fillStyle = BEYAZ; x.fillText(o.ad, p[0], y); }
}

const onalti = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const dosemeHesap = r => { const g = r.o.giydir, X = r.cokgen.map(p => p[0]), Y = r.cokgen.map(p => p[1]); return dose(r.cokgen, r.boslukCokgen, { ...g, bas: [Math.min(...X) + g.kay[0], Math.max(...Y) - g.boy + g.kay[1]] }); };
/* Giydirme katmanı: seramik ya da boya, fotoğrafın kendi gölgesiyle.
   kaynak: canvas (fotoğraf ya da düz görünüş), yer: düzlem → kaynak pikseli */
export function giydirme(kaynak, r, yer, doseme) {
  const g = r.o.giydir, e = r.cokgen.map(yer), X = e.map(p => p[0]), Y = e.map(p => p[1]), a = Math.max(0, Math.floor(Math.min(...X))), b = Math.max(0, Math.floor(Math.min(...Y))), c = Math.min(kaynak.width, Math.ceil(Math.max(...X))), d = Math.min(kaynak.height, Math.ceil(Math.max(...Y))); if (!(c - a > 2 && d - b > 2)) return null;
  const olcek = Math.min(1, 1500 / Math.max(c - a, d - b)), W = Math.round((c - a) * olcek), H = Math.round((d - b) * olcek), k = document.createElement('canvas'); k.width = W; k.height = H; const x = k.getContext('2d', { willReadFrequently: true }), t = p => { const q = yer(p); return [(q[0] - a) * olcek, (q[1] - b) * olcek]; };
  x.save(); x.beginPath(); yol(x, r.cokgen.map(t)); for (const h of r.boslukCokgen) yol(x, h.map(t)); x.clip('evenodd'); x.fillStyle = g.tur === 'boya' ? g.renk : g.derzRenk; x.fillRect(0, 0, W, H);
  if (g.tur === 'seramik' && doseme?.p) { const R = onalti(g.renk); const kalin = 1.1; x.lineWidth = kalin; x.strokeStyle = g.derzRenk; doseme.p.forEach((q, i) => { const s = 1 + (((i * 7919) % 13) / 12 - .5) * .07; x.fillStyle = `rgb(${R.map(v => Math.min(255, v * s) | 0)})`; x.beginPath(); const n = q.p.map(t); yol(x, n); x.fill(); if (g.derz && (Math.hypot(n[1][0] - n[0][0], n[1][1] - n[0][1]) * g.derz / Math.hypot(q.p[1][0] - q.p[0][0], q.p[1][1] - q.p[0][1])) < kalin && Math.hypot(n[2][0] - n[1][0], n[2][1] - n[1][1]) > 6) x.stroke(); }); }
  x.restore();
  // Gölge: yüzeyin ortalama parlaklığına oranı. Seramikte eski dokuyu taşımamak için yumuşatılır.
  const yum = g.tur === 'seramik' ? 14 : 1, s = document.createElement('canvas'); s.width = Math.max(2, Math.round(W / yum)); s.height = Math.max(2, Math.round(H / yum)); const y = s.getContext('2d', { willReadFrequently: true }); y.imageSmoothingQuality = 'high'; y.drawImage(kaynak, a, b, c - a, d - b, 0, 0, s.width, s.height); let gol = y.getImageData(0, 0, s.width, s.height);
  if (yum > 1) { const z = document.createElement('canvas'); z.width = W; z.height = H; const q = z.getContext('2d', { willReadFrequently: true }); q.imageSmoothingQuality = 'high'; q.drawImage(s, 0, 0, W, H); gol = q.getImageData(0, 0, W, H); }
  const v = x.getImageData(0, 0, W, H), D = v.data, G = gol.data, top = []; for (let i = 0; i < D.length; i += 4 * 97) if (D[i + 3] > 128) top.push(G[i] * .3 + G[i + 1] * .59 + G[i + 2] * .11); top.sort((m, n) => m - n); const ort = top[top.length * .6 | 0] || 128;
  for (let i = 0; i < D.length; i += 4) if (D[i + 3]) { const f = Math.min(1.35, Math.pow((G[i] * .3 + G[i + 1] * .59 + G[i + 2] * .11) / ort, .9)); D[i] *= f; D[i + 1] *= f; D[i + 2] *= f; }
  x.putImageData(v, 0, 0); return { k, a, b, w: c - a, h: d - b };
}
