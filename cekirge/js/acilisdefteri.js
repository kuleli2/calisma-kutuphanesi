// Açılış defteri: üç cevap seçilir (beyaz, siyahla e4'e, siyahla d4'e), yolları aralıklı tekrar edilir. Raporda defterden çıkılan yer gösterilir.
import { Konum, yaz, nereden, nereye } from './kurallar.js'; import { bekle } from './tahta.js'; import { kayit, sakla } from './kayit.js'; import { e, dugme } from './arac.js'; import { soz, IFADE } from './ece.js'; import { REPERTUAR } from './repertuar.js'; import { gunAdi, gunFarki } from './gunluk.js'; import { oda } from './oda.js';
export const YAN = { b: 'Beyazla', e: 'Siyahla, e4’e karşı', d: 'Siyahla, d4’e karşı' }, ARALIK = [0, 1, 3, 7, 16, 35];
export const defter = id => REPERTUAR.find(r => r.id === id);
const secili = a => ['b', 'e', 'd'].map(y => defter(a[y])).filter(Boolean), yolAdi = (r, i) => `${r.id}/${i}`;
export const sirada = (a, bugun = gunAdi()) => secili(a).flatMap(r => r.yol.map((y, i) => ({ r, y, i, k: a.k[yolAdi(r, i)] }))).filter(x => !x.k || gunFarki(x.k[1], bugun) >= ARALIK[x.k[0]]).sort((x, y) => (x.k?.[0] ?? 9) - (y.k?.[0] ?? 9));
const anahtar = k => k.fen().split(' ').slice(0, 3).join(' ');
// Oyun defterdeki yolu nereye kadar izledi: { kim: 'sen' | 'rakip' | 'tam', i, oynanan, beklenen } ya da null
export function defterdenCikis(hamleler, ben, a) {
  const r = defter(ben > 0 ? a.b : hamleler[0] === 'e2e4' ? a.e : hamleler[0] === 'd2d4' ? a.d : ''); if (!r || hamleler.length < 4) return null;
  const M = new Map(), sonlar = new Set(); for (const y of r.yol) { const k = new Konum(); for (const [i, h] of y.hamle.split(' ').entries()) { if ((i % 2 ? -1 : 1) === ben) M.set(anahtar(k), h); k.oyna(k.bul(h)); } sonlar.add(anahtar(k)); }
  const k = new Konum(); let izlenen = 0; for (const [i, y] of hamleler.entries()) { if (sonlar.has(anahtar(k))) return { kim: 'tam', i, r }; if ((i % 2 ? -1 : 1) === ben) { const b = M.get(anahtar(k)); if (!b) return izlenen > 1 ? { kim: 'rakip', i: i - 1, r } : null; if (b !== y) return { kim: 'sen', i, r, h: k.bul(b), oynanan: k.soyle(k.bul(y)), beklenen: k.soyle(k.bul(b)) }; izlenen++; } k.oyna(k.bul(y)); } return null;
}
export const cikisSoz = c => { const no = Math.floor(c.i / 2) + 1; return c.kim === 'sen' ? `${no}. hamlede defterinden sen çıktın: ${c.oynanan} oynadın, defterinde ${c.beklenen} yazıyor.` : c.kim === 'rakip' ? `${c.r.ad} defterini doğru izledin. ${no}. hamlede rakibin başka yola saptı.` : `${c.r.ad} defterindeki yolu sonuna kadar eksiksiz oynadın.`; };
const durum = (k, bugun) => !k ? 'yeni' : k[0] >= 4 ? 'oturdu' : gunFarki(k[1], bugun) >= ARALIK[k[0]] ? 'tekrar günü geldi' : `${ARALIK[k[0]] - gunFarki(k[1], bugun)} gün sonra`;
export function defterimEkrani(O) {
  const a = kayit.acilis, bugun = gunAdi(), l = sirada(a);
  const sec = y => e('label', {}, e('span', {}, YAN[y]), e('select', { onchange: ev => { a[y] = ev.target.value; sakla(); defterimEkrani(O); } }, [['', 'Seç'], ...REPERTUAR.filter(r => r.yan === y).map(r => [r.id, r.ad])].map(([v, ad]) => e('option', { value: v, selected: a[y] === v }, ad))));
  O.koy('ders', e('header.bas', {}, e('h1', {}, 'Açılış defterin'), dugme('Derslere dön', () => O.git('ders'))), O.ece(secili(a).length && !l.length ? 'acBitti' : 'acBasla'), e('section', {}, e('div.suzgec.uclu', {}, sec('b'), sec('e'), sec('d')), secili(a).length ? e('div.sira', {}, dugme(l.length ? `Tekrar et (${Math.min(5, l.length)})` : 'Yine de tekrar et', () => tekrar(O, l.length ? l.slice(0, 5) : secili(a).flatMap(r => r.yol.map((y, i) => ({ r, y, i, k: a.k[yolAdi(r, i)] }))).sort(() => Math.random() - .5).slice(0, 5)), 'ana')) : e('p.soluk', {}, 'Birini seçmen yeter, ötekileri sonra eklersin.')),
    secili(a).map(r => e('section', {}, e('h2', {}, r.ad), e('p', {}, r.giris), r.yol.map((y, i) => e('div.satir', {}, e('div', {}, e('b', {}, y.ad), e('p.soluk', {}, durum(a.k[yolAdi(r, i)], bugun))), dugme('Çalış', () => tekrar(O, [{ r, y, i, k: a.k[yolAdi(r, i)] }])))))));
}
async function tekrar(O, l) {
  const S = t => soz(t), d = oda(O, { baslik: 'Açılış defterin', donus: 'Deftere dön', don: () => defterimEkrani(O), kunye: '' }), { tahta } = d, a = kayit.acilis;
  for (const [no, x] of l.entries()) {
    const ben = x.r.yan === 'b' ? 1 : -1, ham = x.y.hamle.split(' '); let hata = 0;
    // Yeni yol önce okla gösterilir, sonra oksuz sorulur
    for (const ogren of x.k ? [false] : [true, false]) {
      const k = new Konum(); tahta.kur(k, ben < 0); d.kun.textContent = `${x.r.ad}, ${x.y.ad}. ${l.length > 1 ? `Yol ${no + 1} / ${l.length}. ` : ''}${ogren ? 'Önce oklarla bir kez.' : 'Şimdi aklından.'}`; if (ogren) d.de(x.r.giris, 'ciddi'); else d.de('Sıra sende. Defterindeki hamleleri oyna.', 'ciddi'); let yazi = '';
      for (const [i, y] of ham.entries()) {
        const h = k.bul(y), s = k.soyle(h); if ((i % 2 ? -1 : 1) !== ben) { await bekle(i ? 350 : 500); if (d.dur()) return; await tahta.oyna(h); }
        else for (let yan = 0; ;) { if (ogren || yan > 1) tahta.oklar([[nereden(h), nereye(h)]], 'mavi'); else if (yan) tahta.isaret('ipucu', nereden(h)); const c = await d.al([]); if (d.dur()) return; if (c.h === undefined) continue; await tahta.oyna(c.h); if (d.dur()) return; if (yaz(c.h) === y) break; yan++; hata += ogren ? 0 : 1; await bekle(300); if (d.dur()) return; tahta.geri(); const g = k.gecmis.at(-1); if (g) tahta.isaret('son', nereden(g.h), nereye(g.h)); d.de(S('acYanlis'), IFADE.acYanlis, 'Defterinde başka hamle yazıyor.'); }
        if (d.dur()) return; yazi += `${i % 2 ? '' : `${i ? '  ' : ''}${i / 2 + 1}.`} ${s}`; d.alt.textContent = yazi;
      }
      if (ogren) { d.de(x.y.soz, 'imali'); await d.sor([['Şimdi aklından', 1, 'ana']]); if (d.dur()) return; }
    }
    const e1 = a.k[yolAdi(x.r, x.i)]; a.k[yolAdi(x.r, x.i)] = [hata ? 1 : Math.min(5, (e1?.[0] || 0) + 1), gunAdi()]; sakla(); const tur = hata ? 'acEksik' : 'acTamam'; d.de(`${S(tur)} ${x.y.soz}`, IFADE[tur], x.y.soz);
    await d.sor([[no + 1 < l.length ? 'Sıradaki yol' : 'Deftere dön', 1, 'ana']]); if (d.dur()) return;
  }
  defterimEkrani(O);
}
