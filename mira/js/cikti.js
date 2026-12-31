// Dışarı verilen dosyalar: DXF, tablo, düzleştirilmiş görüntü, şifreli yedek.
import { cokgen } from './hesap.js';

const dxfYazi = s => String(s).replace(/[\r\n]+/g, ' ').replace(/[^\x20-\x7e]/gu, c => c.codePointAt(0) < 0x10000 ? '\\U+' + c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0') : '?');
// satirlar: hesap.satirlar çıktısı. birim: 'cm' | 'm' | 'mm'
export function dxf(satirlar, c, ref, birim = 'cm', etiket = r => r.o.ad) {
  const k = { mm: 1000, cm: 100, m: 1 }[birim], L = [], ek = (...a) => { for (let i = 0; i < a.length; i += 2) L.push(String(a[i]), typeof a[i + 1] === 'number' && a[i] >= 10 && a[i] < 60 ? a[i + 1].toFixed(4) : String(a[i + 1])); };
  const p = q => [q[0] * k, -q[1] * k], KAT = [['MIRA-OLCU', 1], ['MIRA-BOSLUK', 5], ['MIRA-SAYIM', 3], ['MIRA-YAZI', 7], ['MIRA-REFERANS', 8]], yuk = .06 * k;
  const cizgi = (pts, kapali, kat) => { ek(0, 'POLYLINE', 8, kat, 66, 1, 10, 0, 20, 0, 30, 0, 70, kapali ? 1 : 0); for (const q of pts) { const [x, y] = p(q); ek(0, 'VERTEX', 8, kat, 10, x, 20, y, 30, 0); } ek(0, 'SEQEND', 8, kat); };
  const yazi = (q, s) => { const [x, y] = p(q); ek(0, 'TEXT', 8, 'MIRA-YAZI', 10, x, 20, y, 30, 0, 40, yuk, 1, dxfYazi(s)); };
  ek(0, 'SECTION', 2, 'HEADER', 9, '$ACADVER', 1, 'AC1009', 9, '$INSUNITS', 70, { mm: 4, cm: 5, m: 6 }[birim], 0, 'ENDSEC', 0, 'SECTION', 2, 'TABLES', 0, 'TABLE', 2, 'LAYER', 70, KAT.length);
  for (const [a, r] of KAT) ek(0, 'LAYER', 2, a, 70, 0, 62, r, 6, 'CONTINUOUS'); ek(0, 'ENDTAB', 0, 'ENDSEC', 0, 'SECTION', 2, 'ENTITIES');
  if (ref) cizgi(ref.p.map(q => c.duzleme(q)), ref.tur === 'dortgen', 'MIRA-REFERANS');
  for (const r of satirlar) { const g = cokgen(r.o, c); if (r.o.tur === 'say') { for (const q of g) { const [x, y] = p(q); ek(0, 'CIRCLE', 8, 'MIRA-SAYIM', 10, x, 20, y, 30, 0, 40, .02 * k); } if (g[0]) yazi(g[0], etiket(r)); continue; } cizgi(g, r.o.tur !== 'uzunluk', r.o.dus ? 'MIRA-BOSLUK' : 'MIRA-OLCU'); yazi([g.reduce((s, q) => s + q[0], 0) / g.length, g.reduce((s, q) => s + q[1], 0) / g.length], etiket(r)); }
  ek(0, 'ENDSEC', 0, 'EOF'); return L.join('\r\n') + '\r\n';
}

// Excel hücresi: ayraçlar tırnaklanır, formül sayılabilecek başlangıçlar etkisizleştirilir.
const hucre = v => { if (typeof v === 'number') return (Math.round(v * 1000) / 1000).toString().replace('.', ','); let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[;"\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
export function csv(kalemler) {
  const s = [['Kalem', 'Birim', 'Kaynak', 'Yer', 'Tek miktar', 'Düşülen boşluk', 'Çarpan', 'Miktar', 'Hata payı ±']];
  for (const k of kalemler) { for (const r of k.satir) s.push([k.ad, k.birim, r.kaynakAdi ? r.kaynakAdi : r.foto ? r.foto.ad : r.el.kaynak === 'yukseklik' ? 'Uzaktan yükseklik' : 'Elle girildi', (r.foto || r.el).yer || '', r.tek, r.bosluk ? r.brut - r.tek : 0, r.carpan, r.miktar, r.pay]); s.push([k.ad + ' toplamı', k.birim, '', '', '', '', '', k.toplam, k.pay]); }
  return '\ufeff' + s.map(r => r.map(hucre).join(';')).join('\r\n') + '\r\n';
}

// Fotoğrafın ölçülen düzleme karşılık gelen parçası (metre): çok uzağa kaçan ve ufka yaklaşan bölümler alınmaz.
export function duzCerceve(c, w, h) {
  const m = c.derin(c.duzleme([w / 2, h / 2])), r = c.ref.p.map(q => c.duzleme(q)), d0 = m > 0 && Number.isFinite(m) ? Math.min(m, c.derin(r[0]) * 1.5) : c.derin(r[0]); let k = [Infinity, Infinity, -Infinity, -Infinity];
  const kat = q => { k = [Math.min(k[0], q[0]), Math.min(k[1], q[1]), Math.max(k[2], q[0]), Math.max(k[3], q[1])]; }; r.forEach(kat);
  for (let j = 0; j <= 24; j++) for (let i = 0; i <= 24; i++) { const p = [w * i / 24, h * j / 24]; if (!c.onunde(p)) continue; const q = c.duzleme(p), d = c.derin(q); if (d > 0 && d < d0 * 2.2) kat(q); }
  return k;
}
export function duzlestir(kaynak, w, h, c, [x0, y0, x1, y1], enCok = 1800) {
  const p = Math.min(enCok / (x1 - x0), enCok / (y1 - y0)), W = Math.max(1, Math.round((x1 - x0) * p)), H = Math.max(1, Math.round((y1 - y0) * p)), d = new Uint8ClampedArray(W * H * 4), N = 16;
  // Mercek düzeltmesi yumuşak olduğundan her satırda 16 pikselde bir tam hesap, arası doğrusal
  for (let y = 0; y < H; y++) { let a = c.goruntuye([x0, y0 + (y + .5) / p]); for (let x = 0; x < W; x += N) { const b = c.goruntuye([x0 + (x + N) / p, y0 + (y + .5) / p]); for (let i = 0; i < N && x + i < W; i++) { const u = a[0] + (b[0] - a[0]) * (i + .5) / N - .5, v = a[1] + (b[1] - a[1]) * (i + .5) / N - .5, o = (y * W + x + i) * 4, X = Math.floor(u), Y = Math.floor(v); if (X < 0 || Y < 0 || X >= w - 1 || Y >= h - 1) { d[o] = d[o + 1] = d[o + 2] = 38; d[o + 3] = 255; continue; } const s = u - X, t = v - Y, k = (Y * w + X) * 4, m = k + w * 4; for (let q = 0; q < 3; q++) d[o + q] = (kaynak[k + q] * (1 - s) + kaynak[k + 4 + q] * s) * (1 - t) + (kaynak[m + q] * (1 - s) + kaynak[m + 4 + q] * s) * t; d[o + 3] = 255; } a = b; } }
  return { d, w: W, h: H, p, x0, y0 };
}

// Yedek: [MIRA1][tuz 16][iv 12][AES-256-GCM( [n][json][fotoğraflar] )]
const IM = new TextEncoder().encode('MIRA1'), TUR = 600000;
const anahtar = async (parola, tuz) => crypto.subtle.deriveKey({ name: 'PBKDF2', salt: tuz, iterations: TUR, hash: 'SHA-256' }, await crypto.subtle.importKey('raw', new TextEncoder().encode(parola.normalize('NFC')), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
export async function yedekYap(veri, dosyalar, parola) {
  const j = new TextEncoder().encode(JSON.stringify({ ...veri, boylar: dosyalar.map(d => d.byteLength) })), u = new Uint8Array(4 + j.length + dosyalar.reduce((s, d) => s + d.byteLength, 0)); new DataView(u.buffer).setUint32(0, j.length); u.set(j, 4); let o = 4 + j.length; for (const d of dosyalar) { u.set(new Uint8Array(d), o); o += d.byteLength; }
  const tuz = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), s = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: IM }, await anahtar(parola, tuz), u); return new Blob([IM, tuz, iv, s], { type: 'application/octet-stream' });
}
export async function yedekAc(tampon, parola) {
  const u = new Uint8Array(tampon); if (u.length < 60 || IM.some((b, i) => u[i] !== b)) throw new Error('Bu dosya bir Mira yedeği değil.');
  let a; try { a = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(21, 33), additionalData: IM }, await anahtar(parola, u.slice(5, 21)), u.subarray(33))); } catch { throw new Error('Parola yanlış ya da dosya bozulmuş.'); }
  const n = new DataView(a.buffer).getUint32(0), v = JSON.parse(new TextDecoder().decode(a.subarray(4, 4 + n))), d = []; let o = 4 + n; for (const b of v.boylar) { if (!(b >= 0) || o + b > a.length) throw new Error('Yedek eksik.'); d.push(a.slice(o, o + b)); o += b; } return { veri: v, dosyalar: d };
}
