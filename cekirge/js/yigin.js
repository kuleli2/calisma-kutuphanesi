// Alınan taşlar: tahtanın kenarına rastgele bırakılmış gibi durur. Kimi dik, kimi yan yatmış.
import { e } from './arac.js'; import { tasCiz } from './taslar.js';
const AD = ['', 'piyon', 'at', 'fil', 'kale', 'vezir', 'şah'], GENIS = 15;
// Aynı sıradaki taş hep aynı duruşta kalsın diye rastgelelik sıradan üretilir
const zar = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
function durus(i, tur, tohum) {
  const z = zar(i * 7 + tur * 3 + tohum), y = zar(i * 13 + tur + tohum + 5), yon = zar(i * 5 + tohum + 9) < .5 ? -1 : 1;
  const aci = z < .42 ? yon * y * 7 : z < .6 ? yon * (16 + y * 16) : yon * (78 + y * 30), yatik = Math.abs(aci) > 60;
  return { aci, x: (zar(i * 3 + tohum + 2) - .5) * 5, y: (yatik ? 5 : 0) + (zar(i * 11 + tohum + 4) - .7) * 7 };
}
// renk: yığındaki taşların rengi (1 beyaz, -1 siyah)
export function yigin(renk, takim, tohum = renk > 0 ? 3 : 40) {
  const kutu = e('div.yigin', { role: 'img' }), l = [];
  return { kutu, kur(konum) {
    const y = konum.gecmis.filter(g => g.al && Math.sign(g.al) === renk).map(g => Math.abs(g.al)); let ortak = 0; while (ortak < l.length && l[ortak].t === y[ortak]) ortak++;
    while (l.length > ortak) l.pop().d.remove();
    for (let i = ortak; i < y.length; i++) { const p = durus(i, y[i], tohum), d = e('span.' + (renk > 0 ? 'beyaz' : 'siyah') + '.tas'); d.append(tasCiz(y[i] * renk, takim)); d.style.left = `calc((100% - 1.9em) * ${i / (GENIS - 1)})`; d.style.transform = `translate(${p.x}px,${p.y}px) rotate(${p.aci}deg)`; d.style.zIndex = i % 2 ? 1 : 2; if (i % 2) d.classList.add('arka'); kutu.append(d); l.push({ t: y[i], d }); }
    const s = {}; y.forEach(t => { s[t] = (s[t] || 0) + 1; }); kutu.setAttribute('aria-label', `Alınan ${renk > 0 ? 'beyaz' : 'siyah'} taşlar: ${Object.entries(s).map(([t, n]) => `${n} ${AD[t]}`).join(', ') || 'yok'}`);
  } };
}
