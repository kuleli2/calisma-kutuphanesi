// Taş rehberi: o bölümün taşlarını adı, resmi ve gidişiyle gösterir. Bakmak hamle sayılmaz.
import { tasCiz } from './taslar.js';
const NS = 'http://www.w3.org/2000/svg';
const ORTAK = { 6: ['Şah', 'Her yöne bir kare. Onu kaybetmemek için oynuyorsun.'], 4: ['Kale', 'Düz gider, önü açık olduğu kadar.'], 2: ['At', 'L çizer: iki düz, bir yan. Taşların üstünden atlar.'] };
const SOZ = {
  yeni: { ...ORTAK, 5: ['Vezir', 'Düz ve çapraz, önü açık olduğu kadar.'], 3: ['Fil', 'Çapraz gider, önü açık olduğu kadar.'], 1: ['Piyon', 'İleri bir kare, ilk hamlede iki de olur. Çaprazındaki taşı alır. Sona varınca başka taşa dönüşür.'] },
  eski: { ...ORTAK, 5: ['Vezir', 'Çapraz bir kare. Bu dönemde daha zayıf bir taş.'], 3: ['Fil', 'Çaprazda tam iki kare atlar. Aradaki taş onu durdurmaz.'], 1: ['Piyon', 'İleri bir kare. Çaprazındaki taşı alır. Sona varınca vezir olur.'] },
};
SOZ.timur = { ...SOZ.eski, 3: ['Deve', 'Üç düz, bir yan sıçrar. Taşların üstünden atlar.'] };
SOZ.kemer = { ...SOZ.yeni, 1: ['Piyon', SOZ.yeni[1][1] + ' Arkasında durduğu taş alınamaz.'] };
const DEVE = [[1, 3], [3, 1], [-1, 3], [-3, 1], [1, -3], [3, -1], [-1, -3], [-3, -1]];
const D = [[0, -1], [0, 1], [-1, 0], [1, 0]], C = [[-1, -1], [1, -1], [-1, 1], [1, 1]], uzat = l => l.flatMap(([x, y]) => [1, 2].map(n => [x * n, y * n]));
export const gidis = (t, eski) => t === 6 ? [...D, ...C] : t === 4 ? uzat(D) : t === 2 ? [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]] : t === 5 ? (eski ? C : uzat([...D, ...C])) : t === 3 ? (eski ? C.map(([x, y]) => [x * 2, y * 2]) : uzat(C)) : eski ? [[0, -1]] : [[0, -1], [0, -2]];
function sema(t, eski, deve) {
  const s = document.createElementNS(NS, 'svg'), ek = (ad, o) => { const e = document.createElementNS(NS, ad); for (const [k, v] of Object.entries(o)) e.setAttribute(k, v); s.append(e); };
  const n = deve ? 7 : 5, g = 50 / n, l = deve ? DEVE : gidis(t, eski); s.setAttribute('viewBox', '0 0 50 50'); s.setAttribute('class', 'sema'); s.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < n * n; i++) ek('rect', { x: i % n * g, y: Math.floor(i / n) * g, width: g, height: g, class: (i % 2 ? 'k' : 'a') });
  ek('rect', { x: 21.5, y: 21.5, width: 7, height: 7, class: 'ben' }); for (const [x, y] of l) ek('circle', { cx: 25 + x * g, cy: 25 + y * g, r: g * .28, class: 'git' });
  if (t === 1) for (const x of [15, 35]) ek('circle', { cx: x, cy: 15, r: 2.6, class: 'al' }); return s;
}
export function rehberAc(kutu, takim, kural) {
  const eski = kural === 'eski' || kural === 'timur', soz = SOZ[kural] || SOZ.yeni, liste = kutu.querySelector('.liste'); liste.replaceChildren();
  for (const t of [6, 5, 4, 3, 2, 1]) {
    const r = document.createElement('div'), y = document.createElement('p'), b = document.createElement('b'); r.className = 'sira';
    for (const [c, i] of [['beyaz', t], ['siyah', -t]]) { const d = document.createElement('div'); d.className = 'tas ' + c; d.append(tasCiz(i, takim)); r.append(d); }
    b.textContent = soz[t][0]; y.append(b, ' ' + soz[t][1]); r.append(y, sema(t, eski, t === 3 && kural === 'timur')); liste.append(r);
  }
  kutu.showModal(); liste.scrollTop = 0;
}
