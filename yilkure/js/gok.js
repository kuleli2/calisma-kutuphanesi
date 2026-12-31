// Güneşin yüksekliği ve ayın evresi. Konum istenmez: Ankara'ya göre hesaplanır.
const R = Math.PI / 180, ENLEM = 39.93, BOYLAM = 32.86;
const gunler = t => t.getTime() / 864e5 - 10957.5; // J2000'den beri geçen gün

export function gunes(t, enlem = ENLEM, boylam = BOYLAM) {
  const d = gunler(t), g = (357.529 + .98560028 * d) * R, l = (280.459 + .98564736 * d) * R + (1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * R;
  const e = 23.439 * R, dek = Math.asin(Math.sin(e) * Math.sin(l)), sag = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l));
  const saat = (280.46061837 + 360.98564736629 * d + boylam) * R - sag, f = enlem * R;
  const yuk = Math.asin(Math.sin(f) * Math.sin(dek) + Math.cos(f) * Math.cos(dek) * Math.cos(saat));
  return { yukseklik: yuk / R, saatAcisi: Math.atan2(Math.sin(saat), Math.cos(saat)) / R }; // saat açısı: öğleden önce eksi
}
/** Evre 0..1 (0 yeni ay, .5 dolunay) ve aydınlık oranı. Meeus'un kısa açılımı. */
export function ay(t) {
  const d = gunler(t), D = (297.8502 + 12.19074912 * d) * R, M = (357.5291 + .98560028 * d) * R, A = (134.9634 + 13.06499295 * d) * R;
  const uz = D / R + 6.289 * Math.sin(A) - 2.1 * Math.sin(M) + 1.274 * Math.sin(2 * D - A) + .658 * Math.sin(2 * D) + .214 * Math.sin(2 * A) + .11 * Math.sin(D);
  const evre = ((uz % 360) + 360) % 360 / 360;
  return { evre, aydinlik: (1 - Math.cos(evre * 2 * Math.PI)) / 2 };
}
const hex = h => [h >> 16 & 255, h >> 8 & 255, h & 255].map(x => { x /= 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; });
const kar = (a, b, k) => Array.isArray(a) ? a.map((x, i) => x + (b[i] - x) * k) : a + (b - a) * k;
const karis = (a, b, k) => Object.fromEntries(Object.keys(a).map(x => [x, kar(a[x], b[x], k)]));

// Ay ortalarına göre: kar örtüsü, çim, yaprak rengi, yaprak miktarı; havada uçuşan kar, çiçek, tohum, yaprak payları.
const AY = [
  [1, 0x6f7a55, 0xa8502a, 0, 1, 0, 0, 0], [.92, 0x6f7a55, 0xf0bccb, 0, 1, 0, 0, 0], [.2, 0x7c9150, 0xf2bfce, .45, .25, .5, 0, 0], [0, 0x6b9c42, 0xf4c6d2, .95, 0, 1, 0, 0],
  [0, 0x5c9638, 0x79ab49, 1, 0, .3, .5, 0], [0, 0x6f9b3c, 0x4b8a36, 1, 0, 0, 1, 0], [0, 0x9a9546, 0x437b32, 1, 0, 0, 1, 0], [0, 0xb09a4b, 0x587f35, 1, 0, 0, .8, 0],
  [0, 0xa58f47, 0xa58a33, 1, 0, 0, .2, .5], [0, 0x938148, 0xc9682a, .95, 0, 0, 0, 1], [0, 0x7d744a, 0xa84c27, .5, .05, 0, 0, .8], [.82, 0x6f7650, 0xa84c27, .04, 1, 0, 0, 0],
].map(([ortu, cim, yaprak, miktar, k, c, t, y]) => ({ ortu, cim: hex(cim), yaprak: hex(yaprak), miktar, ucusan: [k, c, t, y] }));
/** oran: yılın neresi (0 = 1 Ocak, 1 = 31 Aralık sonu). */
export function mevsim(oran) { const x = ((oran * 12 - .5) % 12 + 12) % 12, i = Math.floor(x); return karis(AY[i], AY[(i + 1) % 12], x - i); }

// Güneş yüksekliğine göre gök ve ışık.
const IS = [
  [-14, 0x0a1530, 0x22345a, 0x9fb8ea, 1.0, 0x5b75ad, .8, 1], [-6, 0x182850, 0x75566d, 0xa9b4e0, .9, 0x6d7cae, .95, .9], [-1, 0x3b5688, 0xe39a6c, 0xffb184, 1.3, 0x8d93b5, 1.1, .55],
  [6, 0x5a8abf, 0xeccfae, 0xffd3a0, 2.2, 0xa9bcd2, 1.25, .18], [18, 0x5290cc, 0xcfe2ea, 0xfff0d6, 2.7, 0xb9cfe0, 1.35, 0], [60, 0x4789cc, 0xc6e0ee, 0xfff6e6, 2.9, 0xc2d6e6, 1.4, 0],
].map(([y, ust, alt, isik, guc, dolgu, dolguGuc, gece]) => ({ y, ust: hex(ust), alt: hex(alt), isik: hex(isik), guc, dolgu: hex(dolgu), dolguGuc, gece }));
export function isik(yuk) { if (yuk <= IS[0].y) return IS[0]; for (let i = 1; i < IS.length; i++) if (yuk <= IS[i].y) return karis(IS[i - 1], IS[i], (yuk - IS[i - 1].y) / (IS[i].y - IS[i - 1].y)); return IS.at(-1); }
