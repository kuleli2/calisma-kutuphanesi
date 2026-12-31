// Çalışma odası: Ece, tahta ve düğmelerden oluşan ortak düzen. Günün soruları, oyunsonu ve açılış defteri kullanır.
import { e, dugme, dinle } from './arac.js'; import { Tahta } from './tahta.js'; import { kayit } from './kayit.js'; import { eceYuz } from './mac.js'; import { yuz } from './yuz.js'; import { oku as seslendir } from './ses.js';
// O: ana ekranın verdikleri { koy, nesil }
export function oda(O, { ekran = 'oda', baslik, donus, don, kunye, ust = null }) {
  const kutu = e('div#tahta', { role: 'group', 'aria-label': 'Çalışma tahtası' }); kutu.dataset.tahta = kayit.tahta; const tahta = new Tahta(kutu); tahta.takim = kayit.takim;
  const p = e('div.portre'), b = e('p.balon', { 'aria-live': 'polite' }), islem = e('div.islem'), alt = e('p.soluk'), kun = e('p.soluk', {}, kunye);
  const n = O.koy(ekran, e('header.bas', {}, e('h1', {}, baslik), dugme(donus, don)), e('div.kunyeSira', {}, ust, kun), e('div.ece', {}, p, e('div.balonkutu', {}, b, dinle(() => b.textContent))), e('div.masa', {}, kutu), alt, islem);
  // Küsken Ece'nin yerine düz not görünür
  const de = (s, f = 'ciddi', sade) => { p.replaceChildren(kayit.kus ? yuz('bos') : eceYuz(f)); b.textContent = kayit.kus && sade !== undefined ? sade : s; seslendir(b.textContent); };
  const dur = () => O.nesil() !== n;
  // Ya kurala uygun bir hamle ya da basılan düğmenin adı
  const al = async tuslar => { const iptal = new AbortController(); let istek = ''; islem.replaceChildren(...tuslar.filter(Boolean).map(([y, ad, s = '']) => dugme(y, () => { istek = ad; iptal.abort(); }, s))); const h = await tahta.iste({ sinyal: iptal.signal }); return h === null ? { istek } : { h }; };
  const sor = l => new Promise(r => islem.replaceChildren(...l.filter(Boolean).map(([y, x, s = '']) => dugme(y, () => r(x), s))));
  return { tahta, kutu, islem, alt, kun, de, dur, al, sor };
}
