// Ece'nin iddiaları: oyun başlamadan kabul edilir, oyun bitince hamlelere bakılarak sonuçlanır.
import { Konum, nereden, nereye, P, A, F, V, S } from './kurallar.js';
export const BEDEL = 20;
// bak: kendi hamlelerin gezilir → 1 tuttu, 0 bozuldu, null daha belli değil
const gez = (hamleler, ben, is) => { const k = new Konum(); let n = 0; for (const [i, y] of hamleler.entries()) { const h = k.bul(y); if ((i % 2 ? -1 : 1) === ben) { n++; const s = is(k, h, n); if (s !== undefined) return s; } k.oyna(h); } return is(k, null, n) ?? null; };
export const IDDIA = {
  vezir: { soz: 'Bu oyunda vezirini ilk on hamlede çıkarmazsan çay benden.', kisa: 'ilk 10 hamlede vezirin yerinden oynamayacak', tema: ['erken-vezir'], bak: (l, b) => gez(l, b, (k, h, n) => h !== null && n <= 10 && Math.abs(k.t[nereden(h)]) === V ? 0 : n > 10 || h === null && n >= 10 ? 1 : undefined) },
  rok: { soz: 'İlk on iki hamlede rok atamazsın. Atarsan ben öderim.', kisa: 'ilk 12 hamlede rok atacaksın', tema: ['sah', 'mat-yedin'], bak: (l, b) => gez(l, b, (k, h, n) => h !== null && n <= 12 && Math.abs(k.t[nereden(h)]) === S && Math.abs((nereden(h) & 7) - (nereye(h) & 7)) === 2 ? 1 : n > 12 || h === null && n >= 12 ? 0 : undefined) },
  gelisim: { soz: 'On hamlede iki atını ve iki filini evden çıkar. Çıkaramazsın.', kisa: '10. hamleye kadar atların ve fillerin evden çıkacak', tema: ['gelisim'], bak: (l, b) => gez(l, b, (k, h, n) => { if (h !== null && n <= 10) return; if (n < 10) return; const s = b > 0 ? 0 : 56; return [1, 2, 5, 6].some(x => k.t[s + x] === b * (x === 1 || x === 6 ? A : F)) ? 0 : 1; }) },
  tekrar: { soz: 'İlk sekiz hamlede aynı taşı iki kez oynama. Zor gelecek.', kisa: 'ilk 8 hamlede aynı taş iki kez oynamayacak, piyonlar serbest', tema: ['plan', 'koruma'], bak: (l, b) => { const g = new Set(); return gez(l, b, (k, h, n) => { if (h !== null && n <= 8) { const a = nereden(h); if (Math.abs(k.t[a]) !== P) { if (g.has(a)) return 0; g.add(nereye(h)); } return; } return n >= 8 ? 1 : undefined; }); } },
  gaf: { soz: 'Bu oyunu gaf yapmadan bitir. Ben gafa oynuyorum.', kisa: 'raporda hiç gaf çıkmayacak', tema: ['asili', 'kacan', 'catal'], rapor: true, bak: (l, b, { cozum }) => l.length < 24 ? null : cozum ? cozum.sayim.gaf ? 0 : 1 : null },
  geri: { soz: 'Hiç geri alma. Bir kere bile. Ben kumbarayı hazırladım.', kisa: 'hiç geri almayacaksın', tema: ['mat-kacti', 'kacan-catal'], yalniz: 'ece', bak: (l, b, { geri, sonuc }) => geri ? 0 : sonuc !== undefined && l.length >= 30 ? 1 : null },
  dayan: { soz: 'Otuz hamle dayan. Kazanırsan da olur, ama ona para yatırmam.', kisa: '30 hamle dayanacak ya da kazanacaksın', tema: ['oyunsonu'], bak: (l, b, { sonuc }) => Math.ceil(l.length / 2) >= 30 || sonuc === 1 ? 1 : sonuc === undefined ? null : 0 },
};
// En çok yapılan hataya dokunan iddia öne geçer
export function iddiaSec(tur, istat = {}, rast = Math.random) { const l = Object.keys(IDDIA).filter(a => !IDDIA[a].yalniz || IDDIA[a].yalniz === tur), en = Object.entries(istat).sort((a, b) => b[1] - a[1])[0]?.[0], uy = l.find(a => IDDIA[a].tema.includes(en)); return uy && rast() < .5 ? uy : l[Math.floor(rast() * l.length)]; }
// Oyun sürerken: bozulduysa 0, tuttuysa 1. Oyun bitince sonuc verilir; kısa oyunda erken kazanmak iddiayı da kazandırır.
export function iddiaBak(ad, hamleler, ben, ek = {}) { const x = IDDIA[ad]?.bak(hamleler, ben, ek) ?? null; return x === null && ek.sonuc === 1 && !IDDIA[ad]?.rapor ? 1 : x; }
