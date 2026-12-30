import { Konum, yaz } from './kurallar.js'; import { dusun } from './motor.js';
const kur = ({ fen, kural, hamleler }) => { const k = new Konum(fen, kural); for (const y of hamleler) k.oyna(k.bul(y)); return k; };
onmessage = ({ data: { no, is, konum, ...a } }) => {
  const k = kur(konum); let c;
  if (is === 'oyna') { const r = dusun(k, a); c = r && { hamle: yaz(r.hamle), puan: r.puan }; }
  // tart: en iyi puan ve sorulan hamlelerin puanı (sıradaki oyuncu açısından)
  else if (is === 'tart') { const e = dusun(k, { sure: a.sure }); c = { en: e.puan, iyi: yaz(e.hamle), p: a.sor.map(y => { const h = k.bul(y); if (h === e.hamle) return e.puan; k.oyna(h); const b = k.bitti(), r = b || dusun(k, { sure: a.sure }), p = b ? (b.kazanan ? 29999 : 0) : -r.puan; k.geri(); return p; }) }; }
  postMessage({ no, c });
};
