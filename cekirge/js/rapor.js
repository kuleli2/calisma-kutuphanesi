// Maç sonu raporu: her konumun puanından hamle notu, seviye tahmini ve dönüm noktaları çıkarır.
import { Konum } from './kurallar.js'; import { kazanma, kalitePuani } from './seviye.js'; import { neden, TEMA } from './neden.js'; import { acilisAdi } from './acilis.js';
export const NOT = { iyi: 'En iyi', saglam: 'Sağlam', eksik: 'Eksik', hata: 'Hata', gaf: 'Gaf' };
export const notla = k => k < 1 ? 'iyi' : k < 5 ? 'saglam' : k < 11 ? 'eksik' : k < 22 ? 'hata' : 'gaf';
// puan: beyazın gözünden, konum sayısı kadar (hamle + 1)
export const beyazca = t => t.map((x, i) => i % 2 ? -x.puan : x.puan);
// Oynanan hamle, aramanın gördüğünden iyi çıktıysa konumun puanı ona yükselir; tek yasal hamlede ikisi eşittir.
// Böylece derin bir feda, motor ilk bakışta göremedi diye hata sayılmaz.
export function duzelt(t, hamleler) {
  const k = new Konum(), tek = hamleler.map(y => { const l = k.hamleler(), b = l.length === 1; k.oyna(k.bul(y)); return b; }), o = t.map(x => ({ ...x }));
  for (let i = hamleler.length - 1; i >= 0; i--) { const s = -o[i + 1].puan; if (tek[i] || s > o[i].puan) { o[i].puan = s; o[i].iyi = hamleler[i]; } } return o;
}
export function cozumle({ hamleler, puan, iyi, ben }) {
  const k = new Konum(), h = []; let evre = 'acilis';
  hamleler.forEach((y, i) => {
    const r = i % 2 ? -1 : 1, once = puan[i] * r, sonra = puan[i + 1] * r, guc = k.t.reduce((a, x) => a + ([0, 0, 3, 3, 5, 9, 0][Math.abs(x)]), 0);
    if (guc <= 26) evre = 'son'; else if (i >= 20 && evre === 'acilis') evre = 'orta';
    const kayip = y === iyi[i] ? 0 : Math.max(0, kazanma(once) - kazanma(sonra)), m = k.bul(y);
    const x = { i, y, r, kayip, not: notla(kayip), evre, soz: k.soyle(m), belli: Math.abs(once) > 900 && Math.abs(sonra) > 900 };
    if (r === ben && kayip >= 9 && iyi[i]) { const e = k.bul(iyi[i]); let c = 0; if (iyi[i + 1]) { k.oyna(m); c = k.bul(iyi[i + 1]) || 0; k.geri(); } Object.assign(x, neden(k, { h: m, iyi: e, c, en: once, p: sonra }), { iyiSoz: k.soyle(e), iyi: iyi[i], fen: k.fen() }); }
    k.oyna(m); h.push(x);
  });
  const benim = h.filter(x => x.r === ben), olculen = benim.filter(x => !x.belli), ort = l => l.length ? l.reduce((a, x) => a + Math.min(x.kayip, 40), 0) / l.length : 0, isabet = l => l.length ? Math.round(Math.max(0, Math.min(100, 103.17 * Math.exp(-.0435 * ort(l)) - 3.17))) : null;
  return { h, benim, isabet: isabet(benim), rakipIsabet: isabet(h.filter(x => x.r !== ben)), olculen: olculen.length, tahmin: olculen.length >= 8 ? kalitePuani(ort(olculen)) : null, evreler: { acilis: isabet(benim.filter(x => x.evre === 'acilis')), orta: isabet(benim.filter(x => x.evre === 'orta')), son: isabet(benim.filter(x => x.evre === 'son')) }, sayim: Object.fromEntries(Object.keys(NOT).map(a => [a, benim.filter(x => x.not === a).length])), donum: benim.filter(x => x.tema).sort((a, b) => b.kayip - a.kayip).slice(0, 3).sort((a, b) => a.i - b.i), temalar: benim.filter(x => x.tema && x.kayip >= 11).map(x => x.tema), acilis: acilisAdi(hamleler) };
}
export { TEMA };
