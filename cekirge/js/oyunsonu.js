// Oyunsonu odası: kazanılmışı kazan, kurtarılabileni kurtar. Rakip tam güçte Stockfish; sonucu bozan hamlede oyun durur.
import { Konum, yaz, nereden, nereye, terfi, S as SAH } from './kurallar.js'; import { bekle } from './tahta.js'; import { tart } from './beyin.js'; import { kayit, sakla } from './kayit.js'; import { e, dugme } from './arac.js'; import { soz, IFADE } from './ece.js'; import { OYUNSONLARI } from './oyunsonlari.js'; import { oda } from './oda.js';
const ESIK = 200;
// Kendi hamlenden sonraki durum. p: senin gözünden puan. Dönen: 'tamam', 'pat', 'kacti', 'battin' ya da '' (sürüyor)
export function yargi(o, k, h, { p, benimSayi, guvenilir = true }) {
  const b = k.bitti(); if (b) { if (b.kazanan === o.ben) return 'tamam'; if (o.hedef === 'berabere') return b.kazanan ? 'battin' : 'tamam'; return b.tur === 'pat' ? 'pat' : 'kacti'; }
  if (!guvenilir) return ''; if (o.hedef === 'berabere') return p < -ESIK ? 'battin' : benimSayi >= o.sur ? 'tamam' : '';
  if (p <= ESIK) return 'kacti'; if (o.hedef === 'terfi' && h && terfi(h)) return 'tamam'; if (o.hedef === 'al' && !k.t.some(x => x * o.ben < 0 && Math.abs(x) !== SAH)) return 'tamam'; return '';
}
export function odaListesi(O) {
  const n = OYUNSONLARI.filter(q => kayit.oyunsonu[q.id]).length;
  O.koy('ders', e('header.bas', {}, e('h1', {}, 'Oyunsonu odası'), dugme('Derslere dön', () => O.git('ders'))), O.ece('osBasla'), e('p.soluk', {}, `Karşında tam güçte bilgisayar var. Sonucu bozan hamlede oyun durur, geri alıp yeniden denersin. ${n ? `${OYUNSONLARI.length} konumdan ${n} tanesi tamam.` : 'Kolaydan zora dizili.'}`),
    e('section', {}, OYUNSONLARI.map(q => { const v = kayit.oyunsonu[q.id]; return e('div.satir', {}, e('div', {}, e('b', {}, q.ad), v && e('span.tik', {}, v.temiz ? ' tamam' : ' geri alarak'), e('p.soluk', {}, q.gorev)), dugme('Oyna', () => oyunsonuEkrani(O, q.id), '', { 'aria-label': `Oyna: ${q.ad}` })); })));
}
export async function oyunsonuEkrani(O, id) {
  const q = OYUNSONLARI.find(x => x.id === id), S = t => soz(t), d = oda(O, { baslik: q.ad, donus: 'Odaya dön', don: () => O.git('oyunsonu'), kunye: q.gorev }), { tahta } = d;
  const ilk = await Promise.race([tart(q.fen, [], { dugum: 100000 }).catch(() => null), bekle(15000)]); if (d.dur()) return; const guvenilir = !!ilk && (q.hedef === 'berabere' ? Math.abs(ilk.puan) < ESIK : ilk.puan > ESIK);
  bastan: for (;;) {
    let k = new Konum(q.fen), l = [], geri = 0; tahta.kur(k, q.ben < 0); d.alt.textContent = ''; d.de(q.giris, 'ciddi');
    for (;;) {
      const c = await d.al([['Geri al', 'geri'], ['İpucu', 'ipucu'], ['Baştan', 'bastan']]); if (d.dur()) return;
      if (c.istek === 'bastan') continue bastan; if (c.istek === 'ipucu') { d.de(q.ipucu, 'imali'); continue; } if (c.istek === 'geri') { if (l.length > 1) { geri++; tahta.geri(2); l.length -= 2; const s = k.gecmis.at(-1); if (s) tahta.isaret('son', nereden(s.h), nereye(s.h)); } continue; }
      d.islem.replaceChildren(); await tahta.oyna(c.h); l.push(yaz(c.h)); if (d.dur()) return; const r = await tart(q.fen, l, { dugum: 100000 }); if (d.dur()) return; let y = yargi(q, k, c.h, { p: -r.puan, benimSayi: Math.ceil(l.length / 2), guvenilir });
      if (!y) { d.alt.textContent = q.hedef === 'berabere' ? `${Math.ceil(l.length / 2)} hamledir dayanıyorsun. ${q.sur} hamle yeter.` : `${Math.ceil(l.length / 2)}. hamle.`; await bekle(250); await tahta.oyna(k.bul(r.iyi)); l.push(r.iyi); if (d.dur()) return; const b = k.bitti(); if (!b) continue; y = b.kazanan === -q.ben ? 'battin' : q.hedef === 'berabere' ? 'tamam' : 'kacti'; }
      if (y === 'tamam') { const v = kayit.oyunsonu[q.id] ||= { n: 0, temiz: false }; v.n++; if (!geri) v.temiz = true; sakla(); d.de(q.son, 'gulen'); d.alt.textContent = geri ? `Tamam. ${geri} kez geri aldın; geri almadan da dene.` : 'Tamam, hiç geri almadan.'; const i = OYUNSONLARI.indexOf(q), s = OYUNSONLARI[i + 1]; const z = await d.sor([['Bir daha', 'bastan'], s && [`Sıradaki: ${s.ad}`, 'sonraki', 'ana'], !s && ['Bitir', 'bitir', 'ana']]); if (d.dur()) return; if (z === 'bastan') continue bastan; return z === 'sonraki' ? oyunsonuEkrani(O, s.id) : O.git('oyunsonu'); }
      const tur = y === 'pat' ? 'osPat' : y === 'battin' ? 'osBattin' : 'osKacti'; d.de(S(tur), IFADE[tur], y === 'pat' ? 'Pat oldu.' : 'Bu hamle sonucu değiştirdi. Geri al.'); const z = await d.sor([['Geri al', 'geri', 'ana'], ['Baştan', 'bastan']]); if (d.dur()) return; if (z === 'bastan') continue bastan;
      const n = l.length % 2 ? 1 : 2; geri++; tahta.geri(n); l.length -= n; const s = k.gecmis.at(-1); if (s) tahta.isaret('son', nereden(s.h), nereye(s.h));
    }
  }
}
