// Ekrana ve tarayıcıya bağlı olmayan hesaplar (test/hesap.test.js ile denenir).
export const RENK = ['#7fb0ff', '#ff8f5a', '#ffcf52', '#ff8fb0', '#6fe0d2', '#ff6b5e', '#f3ead6', '#a8dc7a'];
export const HIZ = 20; // saniyedeki ölçüm sayısı

export const sure = s => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, n = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${n}` : `${m}:${n}`; };
export const sureYazi = s => { s = Math.round(s || 0); const m = Math.floor(s / 60); return m ? `${m} dk ${s % 60} sn` : `${s} sn`; };
export const mb = n => (n / 1048576).toFixed(n < 10485760 ? 1 : 0).replace('.', ',') + ' MB';
// Klasörden ekleme: ses dosyası mı, ve şarkı numarasına göre sıralama.
export const sesMi = (ad, tur = '') => !ad.startsWith('.') && (/\.(mp3|m4a|wav|aac|ogg|opus|flac)$/i.test(ad) || /^audio\/(?!midi|x-mpegurl|mpegurl)/.test(tur));
export const adSirasi = (a, b) => a.localeCompare(b, 'tr', { numeric: true });
export const dosyaAdi = ad => ad.replace(/\.[a-z0-9]{2,5}$/i, '').replace(/_+/g, ' ').replace(/^\d{1,3}\s*[-.)]\s*/, '').trim() || 'Adsız şarkı';

// Ses örneklerinden 0-255 arası gürlük (g) ve bas (b) dizileri çıkarır.
export function olc(kanallar, oran) {
  const boy = kanallar[0].length, adim = oran / HIZ, n = Math.max(1, Math.ceil(boy / adim)), g = new Float32Array(n), b = new Float32Array(n);
  const k = 1 - Math.exp(-2 * Math.PI * 150 / oran); let al = 0;
  for (let i = 0; i < n; i++) {
    const s = Math.floor(i * adim), e = Math.min(boy, Math.floor((i + 1) * adim)); let t = 0, u = 0;
    for (let j = s; j < e; j++) { let x = 0; for (const c of kanallar) x += c[j]; x /= kanallar.length; al += (x - al) * k; t += x * x; u += al * al; }
    const m = Math.max(1, e - s); g[i] = Math.sqrt(t / m); b[i] = Math.sqrt(u / m);
  }
  const olcekle = d => { let m = 0; for (const x of d) if (x > m) m = x; return Uint8Array.from(d, x => m > .0005 ? Math.round(x / m * 255) : 0); };
  return { g: olcekle(g), b: olcekle(b) };
}
export const deger = (d, t) => { if (!d || !d.length) return 0; const x = Math.max(0, Math.min(d.length - 1, t * HIZ)), i = Math.floor(x), y = d[Math.min(d.length - 1, i + 1)]; return (d[i] + (y - d[i]) * (x - i)) / 255; };
export function sutun(d, n) { // dalga çizimi için n sütuna indirger
  const c = new Float32Array(n); if (!d || !d.length) return c;
  for (let i = 0; i < n; i++) { const s = Math.floor(i * d.length / n), e = Math.max(s + 1, Math.floor((i + 1) * d.length / n)); let m = 0, t = 0;
    for (let j = s; j < e; j++) { t += d[j]; if (d[j] > m) m = d[j]; } c[i] = (t / (e - s) * .6 + m * .4) / 255; }
  return c;
}
export const karma = m => { let k = 7; for (const c of String(m)) k = (k * 31 + c.charCodeAt(0)) >>> 0; return k; };
// Resmin ne kadarı tamam (0-1): yarısı süreye, yarısı müziğin gürlüğüne bağlı. Gür bölümlerde hızlanır.
const birikim = new WeakMap();
export function dolum(d, oran) {
  if (!d || !d.length) return oran; let b = birikim.get(d); if (!b) { b = new Float64Array(d.length + 1); for (let i = 0; i < d.length; i++) b[i + 1] = b[i] + d[i]; birikim.set(d, b); }
  const top = b[d.length]; if (!top) return oran; const x = Math.max(0, Math.min(1, oran)) * d.length, i = Math.min(d.length - 1, Math.floor(x)); return oran * .5 + (b[i] + d[i] * (x - i)) / top * .5;
}
// Akan sözler: boş satırlar ve [Nakarat] gibi başlıklar dize sayılmaz. Zamanlar dize sayısıyla uyuşuyorsa geçerlidir.
export const satirlar = soz => (soz || '').split('\n').map(x => x.trim()).filter(x => x && !/^[[(][^\])]*[\])]$/.test(x));
export const zamanli = s => Array.isArray(s?.zaman) && s.zaman.length > 0 && s.zaman.length === satirlar(s.soz).length;
export const zamanTemiz = z => Array.isArray(z) && z.length <= 3000 && z.every(x => x === null || Number.isFinite(x) && x >= 0) ? z : undefined;
export function dizeNo(z, t) { let n = -1; for (let i = 0; i < z.length; i++) if (z[i] !== null && z[i] <= t) n = i; return n; }
// Dizenin ne kadar sürede söylendiği: sonraki dizeye kadarki süre, ama arada çalgı bölümü varsa şarkının kendi hızına göre daha kısa.
export function dizeSuresi(z, l, n, son) {
  const ara = i => { let j = i + 1; while (j < z.length && z[j] === null) j++; return Math.max(.3, (j < z.length ? z[j] : Math.max(son || 0, z[i] + .3)) - z[i]); };
  const h = z.map((x, i) => x === null || i + 1 >= z.length ? 0 : ara(i) / l[i].length).filter(x => x > 0).sort((a, b) => a - b), orta = h.length ? h[(h.length - 1) >> 1] : .09;
  return Math.min(ara(n) * .94, Math.max(.6, l[n].length * orta * 1.1));
}
// Rastgele görseller yaklaşık 75 saniyede bir değişir. Hangi bölümde olunduğunu ve o bölümün doluluğunu (0-1) verir.
export function bolum(d, oran, sure, tek) {
  const n = tek ? 1 : Math.max(1, Math.round(sure / 75)), no = Math.min(n - 1, Math.floor(oran * n)), a = dolum(d, no / n), b = dolum(d, (no + 1) / n);
  return { no, n, p: b > a ? Math.max(0, Math.min(1, (dolum(d, oran) - a) / (b - a))) : 0 };
}
export const karistir = (l, ilk, rast = Math.random) => { const a = l.filter(x => x !== ilk); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rast() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return l.includes(ilk) ? [ilk, ...a] : a; };
// Sıradaki şarkı; albüm bitti ve tekrar kapalıysa null.
export const komsu = (l, id, yon, tekrar) => { if (!l.length) return null; const i = l.indexOf(id) + yon; if (i >= 0 && i < l.length) return l[i]; return tekrar ? l[(i + l.length) % l.length] : null; };

// Yedek: "MUZIGIM1" + 4 bayt başlık boyu + JSON + ses dosyaları art arda.
const IMZA = 'MUZIGIM1';
export function yedekYap(albumler, sarkilar, dosyalar, resimler = []) { // resimler: {id, blob, cins}
  const s = sarkilar.map((x, i) => ({ id: x.id, ad: x.ad, soz: x.soz, sure: x.sure, kaynak: x.kaynak, favori: x.favori, zaman: x.zaman, tur: dosyalar[i].type, boy: dosyalar[i].size }));
  const bas = new TextEncoder().encode(JSON.stringify({ albumler, sarkilar: s, resimler: resimler.map(r => ({ id: r.id, cins: r.cins, tur: r.blob.type, boy: r.blob.size })) })), uz = new DataView(new ArrayBuffer(4)); uz.setUint32(0, bas.length);
  return new Blob([IMZA, uz.buffer, bas, ...dosyalar, ...resimler.map(r => r.blob)], { type: 'application/octet-stream' });
}
const yaz = (x, n) => typeof x === 'string' ? x.slice(0, n) : '', kimlikMi = x => typeof x === 'string' && /^[\w-]{1,64}$/.test(x);
export async function yedekOku(f) {
  const hata = () => new Error('Bu bir Tını yedeği değil ya da dosya eksik inmiş.');
  if (f.size < 12 || await f.slice(0, 8).text() !== IMZA) throw hata();
  const n = new DataView(await f.slice(8, 12).arrayBuffer()).getUint32(0); if (n > 5e7 || 12 + n > f.size) throw hata();
  let j; try { j = JSON.parse(await f.slice(12, 12 + n).text()); } catch { throw hata(); }
  if (!Array.isArray(j?.albumler) || !Array.isArray(j?.sarkilar)) throw hata();
  let yer = 12 + n; const sarkilar = [], var_ = new Set();
  for (const s of j.sarkilar) {
    if (!kimlikMi(s?.id) || var_.has(s.id) || !Number.isSafeInteger(s.boy) || s.boy < 1 || yer + s.boy > f.size) throw hata();
    const tur = /^(audio|video)\/[\w.+-]+$/.test(s.tur) ? s.tur : 'audio/mpeg'; var_.add(s.id);
    sarkilar.push({ sarki: { id: s.id, ad: yaz(s.ad, 200) || 'Adsız şarkı', soz: yaz(s.soz, 50000), sure: Number.isFinite(s.sure) ? Math.max(0, s.sure) : 0, kaynak: yaz(s.kaynak, 100), favori: Number.isFinite(s.favori) ? s.favori : 0, zaman: zamanTemiz(s.zaman) }, blob: f.slice(yer, yer + s.boy, tur) }); yer += s.boy;
  }
  const resimler = []; for (const r of Array.isArray(j.resimler) ? j.resimler : []) { if (!kimlikMi(r?.id) || !Number.isSafeInteger(r.boy) || r.boy < 1 || yer + r.boy > f.size) throw hata(); const cins = ['kapak', 'muzik'].includes(r.cins) ? r.cins : r.kapak === true ? 'kapak' : 'resim'; resimler.push({ id: r.id, cins, blob: f.slice(yer, yer + r.boy, cins !== 'muzik' ? 'image/jpeg' : /^(audio|video)\/[\w.+-]+$/.test(r.tur) ? r.tur : 'audio/mpeg') }); yer += r.boy; }
  const konan = new Set(), albumler = j.albumler.filter(a => kimlikMi(a?.id)).map(a => ({ id: a.id, ad: yaz(a.ad, 120) || 'Adsız albüm', yil: yaz(a.yil, 4), renk: Number.isInteger(a.renk) && RENK[a.renk] ? a.renk : 0, zaman: Number.isFinite(a.zaman) ? a.zaman : 0,
    sira: (Array.isArray(a.sira) ? a.sira : []).filter(x => var_.has(x) && !konan.has(x) && konan.add(x)) }));
  return { albumler, sarkilar: sarkilar.filter(s => konan.has(s.sarki.id)), resimler };
}
