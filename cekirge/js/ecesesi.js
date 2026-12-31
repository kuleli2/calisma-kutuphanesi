// Ece'nin sesi: sabit sözlerinin hazır kayıtları (ses/ klasörü). Bir metni kayıtlara çevirir; kaydı olmayan söz varsa null döner.
import { KAYIT } from './seslist.js';
// Dosya adı sözün kendisinden çıkar: söz değişirse eski kayıt kullanılmaz.
export const sesAdi = s => { let a = 0x811c9dc5, b = 0x1b873593; for (const x of s) { const c = x.codePointAt(0); a = Math.imul(a ^ c, 0x01000193) >>> 0; b = Math.imul(b ^ c, 0x85ebca6b) >>> 0; b = (b << 13 | b >>> 19) >>> 0; } return a.toString(36).padStart(7, '0') + b.toString(36).padStart(7, '0'); };
// O anki oyuna göre değişen kısımlar (kare, hamle, sayı) söylenmez, ekranda okunur.
const KARE = /(^|[.!?] )[a-h][1-8]’[a-zçğıöşü]+ (\S)/g, SADE = [
  [/^\d+\. (Sen|Rakip|Ece|Deneme): \S+\. /, ''], [/ (Doğrusu|Cevabı): \S+\.(?= |$)/g, ''],
  [/^Burada \S+ oynamıştın\./, 'Burada yanlış oynamıştın.'], [/^Doğrusu \S+\. Bunu/, 'Bunu'], [/^\S+ oynamak vardı: .*$/, 'Doğrusu okla gösterdiğim hamleydi.'],
  [/^(Tamam, ben söyleyeyim): .*$/, '$1.'], [/Bu hamleden sonra \d+ hamlede mat geliyor\./, 'Bu hamleden sonra mat geliyor.'], [/(^| )\d+ hamlede mat vardı\./, '$1Birkaç hamlede mat vardı.'],
  [/Rakip [a-h][1-8]’\S+ gelip .* aynı anda vuruyor\./, 'Rakip gelip iki taşına birden vuruyor.'], [/[a-h][1-8]’\S+ iki taşa birden/, 'İki taşa birden'],
  [/^Ölçtüm\. \d+\./, 'Ölçtüm.'], [/^“Benim Elom \d+\.” /, ''], [/^\d+ seviyesine gelene/, 'Yeni hedefine gelene'], [/^\d+ demiştim, \d+ oldun\./, 'Hedefini geçtin.'], [/^Sıradaki \d+\. /, 'Sıradaki hedefin belli. '],
  [/([A-ZÇĞİÖŞÜ][a-zçğıöşü]+) [a-h][1-8]’\S+ (karşılıksız gidiyor|daha ucuz bir taşa gidiyor)\./, '$1 $2.'], [KARE, (_, a, b) => a + b.toLocaleUpperCase('tr')],
];
export const sadele = s => SADE.reduce((a, [x, y]) => a.replace(x, y), s.trim()).trim();
// En uzun kayıttan başlayarak baştan sona döşer
const dose = (s, var_) => {
  if (!s) return []; if (var_(s)) return [s]; const kes = [...s.matchAll(/[.!?…”] /g)].map(m => m.index + 1).reverse();
  for (const k of kes) if (var_(s.slice(0, k))) { const g = dose(s.slice(k + 1), var_); if (g) return [s.slice(0, k), ...g]; } return null;
};
const kayitli = new Set(KAYIT);
export function parcala(metin, var_ = s => kayitli.has(sesAdi(s))) { const s = metin.trim().replace(/\s+/g, ' '); if (!s) return null; const d = dose(s, var_) || dose(sadele(s), var_); return d?.length ? d : null; }
export const kayitlar = metin => parcala(metin)?.map(sesAdi) || null;
