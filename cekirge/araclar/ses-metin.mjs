// Ece'nin kaydı gereken bütün sözleri. Çalıştırılınca JSON basar; ses-uret.py bunu okur, test de kapsamı buradan denetler.
import { readFileSync } from 'node:fs'; import { SOZ } from '../js/ece.js'; import { SAHNE } from '../js/hikaye.js'; import { DERSLER, ders } from '../js/ders.js'; import { ACILISLAR } from '../js/acilis.js'; import { sadele, sesAdi } from '../js/ecesesi.js'; import { NOT } from '../js/rapor.js'; import { durum } from '../js/incele.js'; import { tasAdi } from '../js/kurallar.js'; import { KONU } from '../js/gunluk.js'; import { OYUNSONLARI } from '../js/oyunsonlari.js'; import { REPERTUAR } from '../js/repertuar.js'; import { IDDIA } from '../js/iddia.js'; import { SUREN, AZALAN } from '../js/karne.js'; import { TEMA } from '../js/neden.js';
const oku = f => readFileSync(new URL('../js/' + f, import.meta.url), 'utf8'), bas = s => s[0].toLocaleUpperCase('tr') + s.slice(1), TAS = [1, 2, 3, 4, 5, 6].map(t => tasAdi(t)), SENIN = ['Piyonun', 'Atın', 'Filin', 'Kalen', 'Vezirin'];
export function metinler() {
  const l = [];
  for (const a of Object.values(SOZ)) for (const s of a) l.push(s.replace(/^\*/, ''));
  for (const a of Object.values(SAHNE)) for (const [k, s] of a) if (k === 'Ece') l.push(s.replace(/\{\w+\}/g, '1000'));
  for (const { id } of DERSLER) { const d = ders(id); l.push(d.giris, d.son, ...Object.values(d.not), ...d.soru.flatMap(q => [q.soru, q.ipucu, q.acik])); }
  for (const a of ACILISLAR) if (a.h.length >= 3) l.push(`Bunun adı var: ${a.ad}. Ezberleme, tanı yeter.`);
  for (const t of SENIN) l.push(`${t} karşılıksız gidiyor.`, `${t} daha ucuz bir taşa gidiyor.`, `${t} artık korunmuyor; bu hamle korumayı bozdu.`, `${t} zaten tehdit altındaydı, sen başka yere baktın.`);
  for (const t of TAS.slice(0, 5)) l.push(`${bas(t)} alınabiliyordu.`, `Tehdit altında bir taşın var. ${bas(t)} sana bakıyor.`);
  for (const t of TAS) l.push(`Oynayacak taş: ${t}.`);
  l.push(...Object.values(NOT).map(x => x + '.'), ...[3e4, 600, 200, 60, 0, -60, -200, -600, -3e4].map(durum), 'Mat.', 'Berabere.');
  const ev = ['açılış', 'ortaoyun', 'oyunsonu']; for (const a of ev) for (const b of ev) if (a !== b) l.push(`En zayıf yerin ${a}, en sağlam yerin ${b}.`);
  l.push('Rakip gelip iki taşına birden vuruyor.', 'İki taşa birden vuran bir hamle vardı.', 'Bu hamleden sonra mat geliyor.', 'Birkaç hamlede mat vardı.', 'Burada yanlış oynamıştın.', 'Sıra yine sende.', 'Bunu silmiyorum, yine soracağım.', 'Doğrusu okla gösterdiğim hamleydi.', 'Tamam, ben söyleyeyim.', 'Bunu daha oynamadın. Önce sen karar ver, sonra konuşuruz.');
  for (const [, a, b] of Object.values(KONU)) l.push(a, b); for (const o of OYUNSONLARI) l.push(o.giris, o.ipucu, o.son); for (const r of REPERTUAR) l.push(r.giris, ...r.yol.map(y => y.soz)); for (const x of Object.values(IDDIA)) l.push(x.soz); for (const t of Object.keys(TEMA)) l.push(SUREN(t), AZALAN(t));
  l.push('Beyazsın. En iyi hamleyi bul.', 'Siyahsın. En iyi hamleyi bul.', 'Sıra sende. Defterindeki hamleleri oyna.');
  // Kodun içindeki düz cümleler
  const al = (f, ...r) => { const s = oku(f); for (const x of r) for (const m of s.matchAll(x)) l.push(m[1]); };
  al('neden.js', /don\('[\w-]+', '([^']+)'/g, /=== 1 \? '([^']+)'/g, /: '(Bu hamleden sonra zorunlu[^']+|Zorunlu mat[^']+)'/g);
  al('mac.js', /return '([^']+[.])'/g, /[^\w]de\('([^']+)'/g, /[^\w]de\(rk \? '[^']+' : '([^']+)'/g, /else de\('([^']+)'/g);
  al('incele.js', /soyle\('([^']+)'\)/g, /: '(Şu anki konum[^']+)'/g); { const s = oku('ana.js'); al('ana.js', /[^\w]ece\('([^']+)'/g); const h = s.slice(s.indexOf('function hukum'), s.indexOf('async function raporAc')); for (const m of h.matchAll(/'([A-ZÇĞİÖŞÜ][^']+\.)'/g)) l.push(m[1]); }
  return [...new Set(l.map(s => s.trim()).map(s => /\d/.test(s) && !/[a-h][1-8]/.test(s) ? sadele(s) : s))].filter(Boolean).map(metin => ({ ad: sesAdi(metin), metin }));
}
if (process.argv[1]?.endsWith('ses-metin.mjs')) console.log(JSON.stringify(metinler()));
