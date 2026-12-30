// Arama işçisi: ekran donmasın diye düşünme burada yapılır.
import { Konum, yaz } from './kurallar.js'; import { dusun } from './motor.js'; import { basamakla } from './seviye.js';
const kur = ({ fen, hamleler }) => { const k = new Konum(fen); for (const y of hamleler) k.oyna(k.bul(y)); return k; };
// Sıradaki tarafın gözünden puan ve en iyi hamle. Düğüm sınırı, sonucu telefonun hızından bağımsız kılar.
export function bak(k, { dugum = 30000, sure = 1500 } = {}) { const b = k.bitti(); if (b) return { bitti: b, puan: b.kazanan ? -30000 : 0, iyi: '' }; const r = dusun(k, { dugum, sure, tam: true }); return { puan: r.puan, iyi: yaz(r.hamle), derinlik: r.derinlik }; }
if (globalThis.WorkerGlobalScope) onmessage = ({ data: { no, is, konum, ...a } }) => {
  let c = null; try { const k = kur(konum); if (is === 'bak') c = bak(k, a); else if (is === 'oyna') { const r = basamakla(k, a.basamak, a); c = r && { hamle: yaz(r.hamle), puan: r.puan }; } } catch (e) { c = { hata: String(e) }; }
  postMessage({ no, c });
};
