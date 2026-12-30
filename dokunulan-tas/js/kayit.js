// İlerleme yalnız bu cihazda durur. Okunan her alan denetlenir; bozuksa yok sayılır.
let AD = 'dokunulan-tas-1'; const TAS = ['saglam', 'yarim', 'catlak', 'rakipte', 'yok'];
const bos = () => ({ adim: 'ev', taslar: {}, tavsiye: [], ayar: { dokunma: false, zorluk: 'kolay', ses: true, yol: 'tarih' }, mac: null });
export function temizle(v) {
  const o = bos(); if (!v || typeof v !== 'object') return o;
  if (typeof v.adim === 'string' && /^[a-z0-9-]{1,40}$/.test(v.adim)) o.adim = v.adim; else if (Number.isInteger(v.adim)) o.adim = ['ev', 'ev-hint', 'gemi', 'gemi-rihtim', 'son'][v.adim] || 'ev'; // ilk sürümün sıra numarası
  for (const [b, t] of Object.entries(v.taslar || {})) if (/^\d{1,2}$/.test(b) && TAS.includes(t)) o.taslar[b] = t;
  if (Array.isArray(v.tavsiye)) o.tavsiye = v.tavsiye.filter(x => Number.isInteger(x) && x > 0 && x < 39).slice(0, 30);
  o.ayar.dokunma = v.ayar?.dokunma === true; o.ayar.ses = v.ayar?.ses !== false; if (v.ayar?.yol === 'rivayet') o.ayar.yol = 'rivayet'; if (['kolay', 'orta', 'zor'].includes(v.ayar?.zorluk)) o.ayar.zorluk = v.ayar.zorluk;
  const m = v.mac; if (m && typeof m.ad === 'string' && m.ad.length < 30 && Array.isArray(m.hamleler) && m.hamleler.length < 900 && m.hamleler.every(x => /^[a-h][1-8][a-h][1-8][nbrq]?$/.test(x)) && ['hak', 'guven', 'fisilti'].every(x => Number.isInteger(m[x]) && m[x] >= 0 && m[x] < 9) && Array.isArray(m.kayip) && m.kayip.every(x => Number.isFinite(x?.k) && Number.isInteger(x.n) && /^[a-h1-8nbrq]{4,5}$/.test(x.iyi)))
    o.mac = { ad: m.ad, hamleler: [...m.hamleler], hak: m.hak, guven: m.guven, fisilti: m.fisilti, oturdu: m.oturdu === true, yolda: m.yolda === true, kayip: m.kayip.map(x => ({ k: x.k, n: x.n, iyi: x.iyi })) };
  return o;
}
export let kayit = bos();
export const oku = () => { try { kayit = temizle(JSON.parse(localStorage.getItem(AD))); } catch { kayit = bos(); } return kayit; };
export const sakla = () => { try { localStorage.setItem(AD, JSON.stringify(kayit)); } catch { /* gizli pencere: kayıtsız sürer */ } };
export const sifirla = () => { const a = kayit.ayar; kayit = bos(); kayit.ayar = a; sakla(); };
// Deneme ayrı yerde tutulur; asıl yolculuğun kaydına dokunmaz
export const denemeAc = () => { const a = kayit.ayar; AD = 'dokunulan-tas-deneme'; oku(); kayit.ayar = a; };
export const denemeSil = () => { try { localStorage.removeItem('dokunulan-tas-deneme'); } catch { /* kayıt yok */ } };
