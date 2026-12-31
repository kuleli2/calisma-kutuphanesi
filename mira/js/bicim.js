// Sayı yazımı: virgüllü, hata payına göre yuvarlanmış.
export const say = (v, n = 2) => (Number.isFinite(v) ? v : 0).toLocaleString('tr-TR', { minimumFractionDigits: n, maximumFractionDigits: n });
const yukari = (v, n) => Math.ceil(v * 10 ** n - 1e-6) / 10 ** n;
export function uzunlukYaz(v, pay = 0, birim = 'oto') {
  const cm = birim === 'cm' || (birim === 'oto' && Math.abs(v) < 10);
  if (cm) { const n = pay * 100 < .95 ? 1 : 0; return { deger: say(v * 100, n), pay: say(yukari(pay * 100, n), n), birim: 'cm' }; }
  const n = pay < .0095 ? 3 : pay < .095 ? 2 : 1; return { deger: say(v, n), pay: say(yukari(pay, n), n), birim: 'm' };
}
export function alanYaz(v, pay = 0) { const n = pay < .0095 ? 3 : pay < .095 ? 2 : 1; return { deger: say(v, n), pay: say(yukari(pay, n), n), birim: 'm²' }; }
export const olcuYaz = (tur, v, pay, birim) => tur === 'say' ? { deger: String(v), pay: null, birim: 'adet' } : tur === 'uzunluk' ? uzunlukYaz(v, pay, birim) : tur === 'hacim' ? { ...alanYaz(v, pay), birim: 'm³' } : alanYaz(v, pay);
// "120,5" ya da "120.5" → sayı. "1.200,5" gibi binlik yazım da okunur.
export function sayiOku(s) { s = String(s ?? '').trim().replace(/\s/g, ''); if (!s) return null; if (s.includes(',')) s = s.replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'); const v = /^\d*\.?\d+$|^\d+\.$/.test(s) ? parseFloat(s) : NaN; return Number.isFinite(v) ? v : NaN; }
export const tarihYaz = t => { const d = new Date(t); return isNaN(d) ? '' : d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }); };
