// Açılış kitabı: hem oynanan açılışın adını bulur hem rakiplere başlangıç hamlesi verir.
const L = `Şah Piyonu|e2e4
Vezir Piyonu|d2d4
İngiliz Açılışı|c2c4
Réti Açılışı|g1f3
Sicilya Savunması|e2e4 c7c5
Sicilya, Ejderha|e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 g7g6
Sicilya, Najdorf|e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6
Fransız Savunması|e2e4 e7e6 d2d4 d7d5
Fransız, İlerleme|e2e4 e7e6 d2d4 d7d5 e4e5 c7c5 c2c3
Caro-Kann Savunması|e2e4 c7c6 d2d4 d7d5
Caro-Kann, Klasik|e2e4 c7c6 d2d4 d7d5 b1c3 d5e4 c3e4 c8f5
İskandinav Savunması|e2e4 d7d5 e4d5 d8d5 b1c3 d5a5
Pirc Savunması|e2e4 d7d6 d2d4 g8f6 b1c3 g7g6
İtalyan Açılışı|e2e4 e7e5 g1f3 b8c6 f1c4 f8c5
İtalyan, Sakin|e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6 d2d3
İki At Savunması|e2e4 e7e5 g1f3 b8c6 f1c4 g8f6
Evans Gambiti|e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 b2b4
İspanyol Açılışı|e2e4 e7e5 g1f3 b8c6 f1b5
İspanyol, Kapalı|e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7
İskoç Oyunu|e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4
Petrov Savunması|e2e4 e7e5 g1f3 g8f6
Philidor Savunması|e2e4 e7e5 g1f3 d7d6
Dört At Oyunu|e2e4 e7e5 g1f3 b8c6 b1c3 g8f6
Şah Gambiti|e2e4 e7e5 f2f4
Viyana Oyunu|e2e4 e7e5 b1c3
Fil Açılışı|e2e4 e7e5 f1c4
Çoban Matı Denemesi|e2e4 e7e5 d1h5
Çoban Matı Denemesi|e2e4 e7e5 f1c4 b8c6 d1h5
Vezir Gambiti|d2d4 d7d5 c2c4
Vezir Gambiti, Reddedilmiş|d2d4 d7d5 c2c4 e7e6 b1c3 g8f6
Vezir Gambiti, Kabul|d2d4 d7d5 c2c4 d5c4
Slav Savunması|d2d4 d7d5 c2c4 c7c6
Londra Sistemi|d2d4 d7d5 c1f4
Londra Sistemi|d2d4 g8f6 c1f4
Colle Sistemi|d2d4 d7d5 g1f3 g8f6 e2e3
Şah-Hint Savunması|d2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6
Grünfeld Savunması|d2d4 g8f6 c2c4 g7g6 b1c3 d7d5
Nimzo-Hint Savunması|d2d4 g8f6 c2c4 e7e6 b1c3 f8b4
Vezir-Hint Savunması|d2d4 g8f6 c2c4 e7e6 g1f3 b7b6
Benoni Savunması|d2d4 g8f6 c2c4 c7c5 d4d5
Hollanda Savunması|d2d4 f7f5
İngiliz, Simetrik|c2c4 c7c5
İngiliz, Ters Sicilya|c2c4 e7e5
Bird Açılışı|f2f4
Larsen Açılışı|b2b3
Grob Saldırısı|g2g4`.split('\n').map(x => { const [ad, h] = x.split('|'); return { ad, h: h.split(' ') }; });
export const ACILISLAR = L;
export function acilisAdi(hamleler) { let en = null; for (const a of L) if (a.h.length <= hamleler.length && a.h.every((x, i) => x === hamleler[i]) && (!en || a.h.length > en.h.length)) en = a; return en?.ad || ''; }
// Kitaptan devam: sevdiği açılışlar öne alınır
export function kitapHamlesi(hamleler, sever = [], rast = Math.random) {
  if (hamleler.length > 9) return null;
  let l = L.filter(a => a.h.length > hamleler.length && hamleler.every((x, i) => x === a.h[i]) && !/Çoban|Grob|Bird|Larsen/.test(a.ad) || sever.includes(a.ad) && a.h.length > hamleler.length && hamleler.every((x, i) => x === a.h[i]));
  const s = l.filter(a => sever.some(x => a.ad.startsWith(x))); if (s.length) l = s;
  return l.length ? l[Math.floor(rast() * l.length)].h[hamleler.length] : null;
}
// Yan masada görülen konum: adı bilinen bir açılış
export function ornekAcilis(rast = Math.random) { const l = L.filter(a => a.h.length >= 5 && !/Çoban/.test(a.ad)), a = l[Math.floor(rast() * l.length)]; return { ad: a.ad, hamleler: a.h }; }
