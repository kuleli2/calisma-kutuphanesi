// Metin alanı ve alttaki düğmeler. Metinler yalnız textContent ile yazılır.
import { yuz } from './yuzler.js';
const metin = document.getElementById('metin'), alt = document.getElementById('dugmeler');
let no = 0; export const bolumde = n => { no = n; };
export function yazSatir(s) {
  const p = document.createElement('p'); const [k, d] = Array.isArray(s) ? s : [null, s];
  if (k) { const b = document.createElement('b'); b.textContent = k; const c = k.endsWith(': ') && yuz(k.slice(0, -2), no); p.className = 'soz'; if (c) { const i = document.createElement('i'), t = document.createElement('span'); i.innerHTML = c; /* yalnız depodaki sabit çizim */ t.append(b, d); p.append(i, t); p.classList.add('yuzlu'); if (metin.lastElementChild?.dataset.kim === k) p.classList.add('ayni'); p.dataset.kim = k; } else p.append(b, d); } else p.textContent = d;
  metin.querySelectorAll('.yeni').forEach(x => x.classList.remove('yeni')); p.classList.add('yeni'); metin.append(p); while (metin.children.length > 40) metin.firstChild.remove(); metin.scrollTop = metin.scrollHeight;
}
export const metniSil = () => metin.replaceChildren();
export const dugmeSil = () => alt.replaceChildren();
export function dugmeler(l) { alt.replaceChildren(...l.map(({ ad, is, ana, kapali }) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = ad; if (ana) b.className = 'ana'; b.disabled = !!kapali; b.onclick = is; return b; })); metin.scrollTop = metin.scrollHeight; }
export const sec = l => new Promise(r => dugmeler(l.map((x, i) => ({ ...(typeof x === 'string' ? { ad: x, ana: l.length === 1 || i === l.length - 1 } : x), is: () => { dugmeSil(); r(i); } }))));
export async function anlat(satirlar, son = 'Devam') { for (const s of satirlar) { yazSatir(s); await sec([{ ad: son, ana: true }]); } }
