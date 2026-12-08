// Liste yapıştırma ayrıştırıcısı: onaylı tasarımdaki parse() fonksiyonunun birebir aynısı.
// Her satır bir madde; madde işaretleri temizlenir, miktar ayrılır.
export interface Parsed {
  text: string;
  qty: string;
}

export const UNITS = 'kg|kilo|gr|g|lt|litre|l|ml|adet|paket|kutu|şişe|tane|demet|kavanoz|koli|poşet|top|dilim';
const reL = new RegExp(`^(\\d+(?:[.,]\\d+)?\\s*(?:${UNITS})?)\\.?\\s+(.+)$`, 'i');
const reR = new RegExp(`^(.+?)\\s*(?:[-–:,]\\s*|\\s)\\(?((?:x|×)\\s*\\d+|\\d+(?:[.,]\\d+)?\\s*(?:${UNITS})?|\\d+\\s*(?:x|×))\\)?$`, 'i');

export function parse(txt: string): Parsed[] {
  let lines = txt.split(/\r?\n/);
  if (lines.filter((s) => s.trim()).length === 1 && lines.join('').includes(',')) lines = lines.join('').split(',');
  return lines
    .map((s) => s.replace(/^\s*(?:\[[ x]\]|[-*•·–—✓✔☐▪◦]|\d+[.)])\s*/i, '').trim())
    .filter(Boolean)
    .slice(0, 60)
    .map((s) => {
      let text = s, qty = '', m = s.match(/^(.+?)\s*\(([^)]+)\)$/);
      if (m) { text = m[1]; qty = m[2]; }
      else if ((m = s.match(reL))) { qty = m[1]; text = m[2]; }
      else if ((m = s.match(reR))) { text = m[1]; qty = m[2]; }
      return { text: text.trim().slice(0, 120), qty: qty.trim().slice(0, 40) };
    })
    .filter((x) => x.text);
}
