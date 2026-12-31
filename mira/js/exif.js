// Fotoğrafın odak bilgisini okur. Yalnız ihtiyaç duyulan alanlara bakar; konum bilgisi okunmaz ve saklanmaz.
export function exifOku(tampon) {
  const d = new DataView(tampon), s = {}; if (d.byteLength < 20 || d.getUint16(0) !== 0xFFD8) return s;
  let i = 2; while (i + 4 < d.byteLength) {
    if (d.getUint8(i) !== 0xFF) break; const m = d.getUint16(i), n = d.getUint16(i + 2); if (m === 0xFFDA || n < 2) break;
    if (m === 0xFFE1 && i + 18 < d.byteLength && d.getUint32(i + 4) === 0x45786966) { try { tiff(d, i + 10, Math.min(d.byteLength, i + 2 + n), s); } catch { /* bozuk alan: yok sayılır */ } break; }
    i += 2 + n;
  }
  return s;
}
function tiff(d, b, son, s) {
  const k = d.getUint16(b) === 0x4949; if (!k && d.getUint16(b) !== 0x4D4D) return;
  const u16 = o => d.getUint16(o, k), u32 = o => d.getUint32(o, k);
  const dizin = o => { const r = {}; if (o + 2 > son) return r; const n = Math.min(u16(o), 200); for (let i = 0; i < n; i++) { const e = o + 2 + 12 * i; if (e + 12 > son) break; const t = u16(e), tip = u16(e + 2), c = u32(e + 4); r[t] = tip === 3 ? u16(e + 8) : tip === 4 ? u32(e + 8) : tip === 5 && b + u32(e + 8) + 8 <= son ? u32(b + u32(e + 8)) / (u32(b + u32(e + 8) + 4) || 1) : tip === 2 && c < 64 && b + u32(e + 8) + c <= son ? String.fromCharCode(...new Uint8Array(d.buffer, d.byteOffset + (c > 4 ? b + u32(e + 8) : e + 8), c)).replace(/\0.*$/s, '') : null; } return r; };
  const a = dizin(b + u32(b + 4)); if (!a[0x8769]) return; const e = dizin(b + a[0x8769]);
  if (e[0xA405] > 0) s.f35 = e[0xA405]; if (e[0x920A] > 0) s.mm = e[0x920A]; if (typeof a[0x110] === 'string') s.model = a[0x110].replace(/[^\p{L}\p{N} ._()+-]/gu, '').trim().slice(0, 40); if (e[0xA404] > 0) s.yakinlastirma = e[0xA404]; if (e[0xA002] > 0) s.en = e[0xA002]; if (e[0xA003] > 0) s.boy = e[0xA003];
  const t = /^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d)/.exec(e[0x9003] || ''); if (t) s.tarih = `${t[1]}-${t[2]}-${t[3]}T${t[4]}:${t[5]}`;
}
// Piksel cinsinden odak ve ne kadar güvenildiği. en, boy: fotoğrafın asıl boyutu.
export function odak(x, en, boy) {
  const kirpik = x.en && x.boy && Math.abs(Math.max(x.en, x.boy) / Math.min(x.en, x.boy) - Math.max(en, boy) / Math.min(en, boy)) > .02;
  if (x.f35 >= 10 && x.f35 <= 400 && !kirpik) return { f35: x.f35, fGuven: x.yakinlastirma > 1.05 ? .15 : .03, bilgi: true };
  return { f35: 26, fGuven: .15, bilgi: false }; // telefonların ana kamerası çoğunlukla 23–28 mm
}
// Aynı telefonun aynı merceğiyle, yakınlaştırmadan ve kırpmadan çekilmiş fotoğraflarda aynı olan ad; yoksa boş.
export function mercekAdi(x, en, boy) { return odak(x, en, boy).fGuven < .1 && x.model ? [x.model, Math.round(x.f35), x.mm ? x.mm.toFixed(2) : '', (Math.max(en, boy) / Math.min(en, boy)).toFixed(2)].join('|') : ''; }
export const pikselOdak = (f35, w, h) => f35 * Math.hypot(w, h) / 43.27;
