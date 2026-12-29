// Albüm paylaşma dosyası: sıkıştırmasız ZIP. Uygulaması olmayan da şarkıları içinden çıkarıp dinleyebilir.
import { zamanTemiz } from './hesap.js';
const TABLO = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
export async function crc(b) { let c = 0xFFFFFFFF; for (let y = 0; y < b.size; y += 4194304) for (const x of new Uint8Array(await b.slice(y, y + 4194304).arrayBuffer())) c = TABLO[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
export const temizAd = s => s.replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').replace(/^[. ]+|[. ]+$/g, '').slice(0, 80).trim() || 'Adsız';
export const uzanti = t => ({ 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/m4a': 'm4a', 'video/mp4': 'm4a', 'audio/aac': 'aac', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/wave': 'wav', 'audio/ogg': 'ogg', 'audio/opus': 'opus', 'audio/flac': 'flac', 'audio/x-flac': 'flac' })[t] || 'mp3';
const TUR = { mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', wav: 'audio/wav', ogg: 'audio/ogg', opus: 'audio/ogg', flac: 'audio/flac' };

async function zip(dosyalar) { // {ad, blob}
  const p = [], son = []; let yer = 0; const yz = new TextEncoder();
  for (const { ad, blob } of dosyalar) {
    const a = yz.encode(ad), k = await crc(blob), o = new DataView(new ArrayBuffer(26)); // iki başlıkta ortak olan alanlar
    o.setUint16(0, 20, true); o.setUint16(2, 0x800, true); o.setUint16(8, 0x21, true); o.setUint32(10, k, true); o.setUint32(14, blob.size, true); o.setUint32(18, blob.size, true); o.setUint16(22, a.length, true);
    const y = new Uint8Array(4); y.set([80, 75, 3, 4]); p.push(y, o.buffer, a, blob);
    const m = new DataView(new ArrayBuffer(46)); m.setUint32(0, 0x02014b50, true); m.setUint16(4, 20, true); new Uint8Array(m.buffer).set(new Uint8Array(o.buffer), 6); m.setUint32(42, yer, true); son.push(m.buffer, a);
    yer += 30 + a.length + blob.size;
  }
  const mb = son.reduce((t, x) => t + (x.byteLength ?? x.length), 0); if (yer + mb > 4e9) throw new Error('Albüm tek dosya için çok büyük.');
  const e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, dosyalar.length, true); e.setUint16(10, dosyalar.length, true); e.setUint32(12, mb, true); e.setUint32(16, yer, true);
  return new Blob([...p, ...son, e.buffer], { type: 'application/zip' });
}
export function albumDosyasi(album, sarkilar, sesler, kapak) {
  const l = [], s = sarkilar.map((x, i) => { const ad = `${String(i + 1).padStart(2, '0')} - ${temizAd(x.ad)}`, dosya = `${ad}.${uzanti(sesler[i].type)}`; l.push({ ad: dosya, blob: sesler[i] }); if (x.soz?.trim()) l.push({ ad: `Sözler/${ad}.txt`, blob: new Blob([x.soz]) }); return { dosya, id: x.id, ad: x.ad, soz: x.soz || '', zaman: x.zaman, sure: x.sure }; });
  if (kapak) l.push({ ad: 'kapak.jpg', blob: kapak });
  l.push({ ad: 'muzigim.json', blob: new Blob([JSON.stringify({ surum: 1, album: { ad: album.ad, yil: album.yil, renk: album.renk }, sarkilar: s })]) }); return zip(l);
}
export const zipMi = async f => f.size > 22 && await f.slice(0, 4).text() === 'PK\u0003\u0004';
const yaz = (x, n) => typeof x === 'string' ? x.slice(0, n) : '';
export async function albumAc(f) {
  const hata = m => new Error(m || 'Bu bir Müziğim albüm dosyası değil ya da eksik inmiş.');
  const e = new DataView(await f.slice(-22).arrayBuffer()); if (e.byteLength < 22 || e.getUint32(0, true) !== 0x06054b50) throw hata();
  const n = e.getUint16(10, true), mb = e.getUint32(12, true), my = e.getUint32(16, true); if (n > 5000 || mb > 5e6 || my + mb + 22 > f.size) throw hata();
  const m = new DataView(await f.slice(my, my + mb).arrayBuffer()), L = new Map(); let y = 0;
  for (let i = 0; i < n; i++) {
    if (y + 46 > mb || m.getUint32(y, true) !== 0x02014b50) throw hata(); const a = m.getUint16(y + 28, true), boy = m.getUint32(y + 24, true), yer = m.getUint32(y + 42, true); if (y + 46 + a > mb) throw hata();
    if (m.getUint16(y + 10, true) !== 0) throw hata('Bu dosya yeniden sıkıştırılmış. Sana gönderilen ilk hâlini seç.');
    L.set(new TextDecoder().decode(new Uint8Array(m.buffer, y + 46, a)), { boy, yer }); y += 46 + a + m.getUint16(y + 30, true) + m.getUint16(y + 32, true);
  }
  const al = async (ad, tur) => { const d = L.get(ad); if (!d || !d.boy) return null; const b = new DataView(await f.slice(d.yer, d.yer + 30).arrayBuffer()); if (b.byteLength < 30 || b.getUint32(0, true) !== 0x04034b50) throw hata(); const s = d.yer + 30 + b.getUint16(26, true) + b.getUint16(28, true); if (s + d.boy > my) throw hata(); return f.slice(s, s + d.boy, tur); };
  let j; try { const b = await al('muzigim.json'); if (b.size > 2e7) throw 0; j = JSON.parse(await b.text()); } catch { throw hata(); }
  if (!Array.isArray(j?.sarkilar)) throw hata(); const sarkilar = [];
  for (const s of j.sarkilar.slice(0, 1000)) { const d = yaz(s?.dosya, 300), blob = await al(d, TUR[d.split('.').pop()] || 'audio/mpeg'); if (!blob) throw hata(); sarkilar.push({ ad: yaz(s.ad, 200) || 'Adsız şarkı', soz: yaz(s.soz, 50000), zaman: zamanTemiz(s.zaman), kaynak: 'paylasim:' + yaz(s.id, 64), blob }); }
  return { ad: yaz(j.album?.ad, 120) || 'Adsız albüm', yil: yaz(j.album?.yil, 4), renk: Number.isInteger(j.album?.renk) ? j.album.renk : 0, sarkilar, kapak: await al('kapak.jpg', 'image/jpeg') };
}
