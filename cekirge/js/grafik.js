// İki küçük çizim: oyunun akışı ve puanın seyri. Tek seri oldukları için açıklama kutusu yerine doğrudan etiket taşırlar.
import { e } from './arac.js'; import { kazanma } from './seviye.js';
// Akış: orta çizginin üstü sen öndesin, altı rakip önde. sec(i): i. hamleden sonraki konum
export function akis(puan, ben, donum, sec) {
  const G = 320, Y = 96, n = puan.length - 1, x = i => 4 + i / Math.max(1, n) * (G - 8), y = p => 6 + (100 - kazanma(p * ben)) / 100 * (Y - 12), o = Y / 2;
  const yol = puan.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p).toFixed(1)}`).join(''), im = e('line.imlec', { x1: 0, x2: 0, y1: 0, y2: Y });
  const s = e('svg.akis', { viewBox: `0 0 ${G} ${Y}`, role: 'img', 'aria-label': 'Oyunun akışı: çizgi yukarıdaysa sen öndesin' },
    e('path.alan', { d: `${yol}L${x(n)} ${o}L${x(0)} ${o}Z` }), e('line.orta', { x1: 0, x2: G, y1: o, y2: o }), e('path.hat', { d: yol }), donum.map(d => e('circle.donum', { cx: x(d.i + 1), cy: y(puan[d.i + 1]), r: 4.5 })), im);
  const kutu = e('div.grafik', {}, e('span.et', {}, 'Sen önde'), s, e('span.et', {}, 'Rakip önde'));
  const git = ev => { const b = s.getBoundingClientRect(), i = Math.max(0, Math.min(n, Math.round(((ev.clientX - b.left) / b.width * G - 4) / (G - 8) * n))); sec(i); };
  s.addEventListener('pointerdown', ev => { s.setPointerCapture(ev.pointerId); git(ev); }); s.addEventListener('pointermove', ev => { if (ev.buttons) git(ev); });
  return { kutu, imlec: i => { im.setAttribute('x1', x(i)); im.setAttribute('x2', x(i)); } };
}
export function seyir(l) {
  const G = 320, Y = 70, en = Math.min(...l) - 20, ust = Math.max(...l) + 20, x = i => 6 + i / Math.max(1, l.length - 1) * (G - 60), y = p => Y - 8 - (p - en) / (ust - en) * (Y - 16), son = l.length - 1, etiket = e('text', { x: x(son) + 8, y: y(l[son]) + 4 }, l[son]), im = e('circle.nokta', { cx: x(son), cy: y(l[son]), r: 4 });
  const s = e('svg.seyir', { viewBox: `0 0 ${G} ${Y}`, role: 'img', 'aria-label': `Puanın son ${l.length} oyundaki seyri: ${l[0]} ile başladı, şimdi ${l[son]}` }, e('path.hat', { d: l.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p).toFixed(1)}`).join('') }), im, etiket);
  const goster = i => { im.setAttribute('cx', x(i)); im.setAttribute('cy', y(l[i])); etiket.setAttribute('x', x(i) + 8); etiket.setAttribute('y', Math.max(12, y(l[i]) + 4)); etiket.textContent = l[i]; };
  s.addEventListener('pointermove', ev => { const b = s.getBoundingClientRect(); goster(Math.max(0, Math.min(son, Math.round(((ev.clientX - b.left) / b.width * G - 6) / (G - 60) * son)))); }); s.addEventListener('pointerleave', () => goster(son)); return s;
}
// Farkı taş diliyle söyler: "Sen öndesin, bir at kadar."
export function farkSoz(p, ben) {
  const f = Math.abs(p); if (f < 50) return 'Kimse önde değil, durum denk.'; const kim = p * ben > 0 ? 'Sen öndesin' : 'Rakip önde';
  if (f > 25000) return p * ben > 0 ? 'Sen mat ediyorsun.' : 'Rakip mat ediyor.';
  return `${kim}, ${f < 150 ? 'bir piyon' : f < 250 ? 'iki piyon' : f < 400 ? 'bir at ya da fil' : f < 600 ? 'bir kale' : f < 800 ? 'bir kaleden fazla' : f < 1100 ? 'bir vezir' : 'bir vezirden fazla'}${f >= 600 && f < 800 || f >= 1100 ? '' : ' kadar'}.`;
}
// Üstünlük çubuğu: tahtanın yanında durur. Açık bölüm beyazın, koyu bölüm siyahın payıdır; altındaki yazı farkı taş diliyle söyler.
export function ustunluk(ben) {
  const pay = e('i.pay'), kutu = e('div.ustunluk', { role: 'img' }, pay), yazi = e('p.fark'); kutu.dataset.ben = ben < 0 ? 'siyah' : 'beyaz';
  // p: beyazın gözünden puan; null: gösterilmez
  return { kutu, yazi, kur(p) {
    const yok = p === null; kutu.classList.toggle('yok', yok); const w = yok ? 50 : Math.abs(p) > 25000 ? (p > 0 ? 100 : 0) : Math.max(4, Math.min(96, kazanma(p))); pay.style.transform = `scaleY(${(ben < 0 ? 100 - w : w) / 100})`;
    yazi.textContent = yok ? '' : farkSoz(p, ben); kutu.setAttribute('aria-label', yok ? 'Üstünlük bu konumda gösterilmez' : yazi.textContent);
  } };
}
