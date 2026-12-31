// Takvim ile kasaba arasındaki bağ: 7 gün bir ev, yılın son günü (artık yılda son iki günü) kule.
export const ILK_YIL = 2027, EV = 52, HAFTA = 7;
const GUN = 864e5, iki = x => String(x).padStart(2, '0');

export const gunSayisi = yil => Math.round((Date.UTC(yil + 1, 0, 1) - Date.UTC(yil, 0, 1)) / GUN);
/** Yerel tarihe göre yılın kaçıncı günü (0'dan başlar, yıl dışıysa eksi ya da taşar). */
export const gunNo = (t, yil) => Math.round((Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) - Date.UTC(yil, 0, 1)) / GUN);
export const etkinYil = t => Math.max(ILK_YIL, t.getFullYear());
/** O yıl için bugüne kadar başlamış gün sayısı: yıl gelmediyse 0, bittiyse tamamı. */
export const gecen = (t, yil) => Math.min(gunSayisi(yil), Math.max(0, gunNo(t, yil) + 1));
export const yer = n => n < EV * HAFTA ? { ev: Math.floor(n / HAFTA), pencere: n % HAFTA } : { ev: EV, pencere: n - EV * HAFTA };
export const anahtar = (yil, n) => { const t = new Date(Date.UTC(yil, 0, 1) + n * GUN); return `${t.getUTCFullYear()}-${iki(t.getUTCMonth() + 1)}-${iki(t.getUTCDate())}`; };
export function anahtarNo(a) {
  const e = /^(\d{4})-(\d\d)-(\d\d)$/.exec(a); if (!e) return null;
  const yil = +e[1], n = Math.round((Date.UTC(yil, +e[2] - 1, +e[3]) - Date.UTC(yil, 0, 1)) / GUN);
  return n >= 0 && n < gunSayisi(yil) && anahtar(yil, n) === a ? { yil, n } : null;
}
export const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const GUNLER = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
export const parcala = (yil, n) => { const t = new Date(Date.UTC(yil, 0, 1) + n * GUN); return { gun: t.getUTCDate(), ay: t.getUTCMonth(), ad: GUNLER[t.getUTCDay()], yil }; };
export const uzun = (yil, n) => { const p = parcala(yil, n); return `${p.gun} ${AYLAR[p.ay]} ${p.yil}, ${p.ad}`; };
export const kisa = (yil, n) => { const p = parcala(yil, n); return `${p.gun} ${AYLAR[p.ay]} ${p.ad}`; };
export const yerAdi = (yil, n) => { const y = yer(n); return y.ev < EV ? `${y.ev + 1}. ev, ${y.pencere + 1}. pencere` : n === gunSayisi(yil) - 1 ? 'Kulenin feneri' : 'Kulenin penceresi'; };
/** Gece yarısına kalan süre, "3 saat 12 dakika" biçiminde. */
export function kalan(t, hedef) {
  const dk = Math.max(0, Math.ceil((hedef - t) / 6e4)), g = Math.floor(dk / 1440), s = Math.floor(dk % 1440 / 60), d = dk % 60;
  return [g && `${g} gün`, s && `${s} saat`, !g && (d || !s) && `${d} dakika`].filter(Boolean).join(' ');
}
