import { oku, sus, sesVar } from './ses.js'; import { kayitlar } from './ecesesi.js';
// Küçük yardımcılar. Metin her zaman düz yazı olarak basılır (textContent).
const NS = 'http://www.w3.org/2000/svg', SVGL = new Set(['svg', 'path', 'line', 'circle', 'rect', 'g', 'text', 'polyline']);
export function e(ad, oz = {}, ...ic) {
  const [on, ...s] = ad.split('.'), [t, no] = on.split('#'), d = SVGL.has(t) ? document.createElementNS(NS, t) : document.createElement(t); if (no) d.id = no; if (s.length) d.setAttribute('class', s.join(' '));
  for (const [a, v] of Object.entries(oz || {})) { if (v === undefined || v === null || v === false) continue; if (a.startsWith('on')) d.addEventListener(a.slice(2), v); else if (a === 'value' || a === 'checked') d[a] = v; else d.setAttribute(a, v === true ? '' : v); }
  d.append(...ic.flat(9).filter(x => x !== null && x !== undefined && x !== false).map(x => x instanceof Node ? x : String(x))); return d;
}
export const tl = n => Math.round(n).toLocaleString('tr-TR') + ' ₺';
export const saatYaz = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export const tarih = t => new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', ...(new Date(t).getFullYear() !== new Date().getFullYear() && { year: 'numeric' }) });
export const dugme = (yazi, is, sinif = '', oz = {}) => e('button' + (sinif ? '.' + sinif : ''), { type: 'button', onclick: is, ...oz }, yazi);
// Pencere: { baslik, ic, dugmeler: [[yazi, deger, ana]] } → basılan düğmenin değeri
export function pencere({ baslik, ic = [], dugmeler = [['Tamam', true, true]], sinif = '' }) {
  return new Promise(bit => { const d = e('dialog' + (sinif ? '.' + sinif : ''), { 'aria-label': baslik || 'Pencere' }, baslik && e('h2', {}, baslik), ic, e('div.sira', {}, dugmeler.map(([y, v, ana, kapali]) => dugme(y, () => { deger = v; d.close(); }, ana ? 'ana' : '', { disabled: kapali })))); let deger = null; d.addEventListener('close', () => { d.remove(); bit(deger); }); document.body.append(d); d.showModal(); });
}
// Metnin yanındaki "Dinle" düğmesi; okurken "Sustur" olur
let okunan = null;
export function dinle(metin) { if (!sesVar() && !(typeof metin === 'function' || kayitlar(metin))) return null; const b = dugme('Dinle', () => { const ayni = okunan === b; okunan?.classList.remove('okuyor'); if (okunan) okunan.textContent = 'Dinle'; okunan = null; if (ayni) return sus(); okunan = b; b.textContent = 'Sustur'; b.classList.add('okuyor'); oku(typeof metin === 'function' ? metin() : metin, { zorla: true, bitince: () => { b.textContent = 'Dinle'; b.classList.remove('okuyor'); if (okunan === b) okunan = null; } }); }, 'dinle'); return b; }
