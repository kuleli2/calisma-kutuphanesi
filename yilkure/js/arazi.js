// Tepe ve parseller. Evler dışarıdan içeri kıvrılarak çıkan tek bir sokağa dizilir; her tur bir teras yükselir.
import { EV } from './takvim.js';
export const CAM = 10, ZEMIN = -4.4, R0 = 7.2, ADIM = 1.72, TUR_YUKSEK = 1.22, IC = 2.05;
const IKI_PI = Math.PI * 2, yumusak = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const yaricap = tur => R0 - ADIM * tur;

/** Tekrarlanabilir rastgele sayı üreteci: aynı yıl hep aynı kasabayı verir. */
export function zar(tohum) { let a = tohum >>> 0; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const BAS = .02, SON = (R0 - IC) / ADIM;
const yol = t => { let u = 0; const m = 400; for (let i = 0; i < m; i++) { const x = BAS + (t - BAS) * (i + .5) / m; u += Math.hypot(yaricap(x) * IKI_PI, ADIM) * (t - BAS) / m; } return u; };
const BOY = yol(SON);
export const ARALIK = BOY / (EV - 1);
export const TEPE = TUR_YUKSEK * (SON + .22);
const turlar = (() => { const y = []; for (let k = 0; k < EV; k++) { let a = BAS, b = SON; for (let i = 0; i < 40; i++) { const o = (a + b) / 2; yol(o) < k * ARALIK ? a = o : b = o; } y.push((a + b) / 2); } return y; })();

/** Yerel yükseklik (kürenin tabanından); f: sokağa göre konum, 0 parsel ortası, eksi ön. */
export function teras(r, aci) {
  const t0 = ((aci / IKI_PI) % 1 + 1) % 1, x = (R0 - r) / ADIM - t0, n = Math.floor(x + .5), f = x - n;
  const alt = f < 0 ? TUR_YUKSEK * (t0 + n - 1 + yumusak(-.62, -.4, f)) : TUR_YUKSEK * (t0 + n + yumusak(.4, .62, f));
  return { y: Math.min(TEPE, Math.max(0, alt)), f, tur: t0 + n };
}
export const yukseklik = (x, z) => teras(Math.hypot(x, z), Math.atan2(x, z)).y;
/** Parsel: konum ve yön. Ön yüz merkezden dışarı bakar. */
export function parsel(k) {
  if (k >= EV) return { x: 0, y: TEPE, z: 0, aci: 0, r: 0 };
  const t = turlar[k], aci = t * IKI_PI, r = yaricap(t) - .06 * ADIM;
  return { x: Math.sin(aci) * r, y: Math.min(TEPE, TUR_YUKSEK * t), z: Math.cos(aci) * r, aci: aci % IKI_PI, r, tur: t };
}
/** Ağaçlar: ev aralarında yaprak döken, düzlükte ve tepede çam. */
export function agaclar(tohum) {
  const z = zar(tohum ^ 0x51ed), yaprakli = [], cam = [];
  for (let k = 0; k < EV - 1; k++) {
    const a = turlar[k], b = turlar[k + 1], t = (a + b) / 2, r = yaricap(t) - .16 - z() * .12, aci = t * IKI_PI, p = { x: Math.sin(aci) * r, y: TUR_YUKSEK * t, z: Math.cos(aci) * r, boy: .8 + z() * .35, don: z() * 6 };
    (z() < .72 ? yaprakli : cam).push(p);
  }
  // Düzlükteki çamlar yalnız ev aralarına gelir, pencerelerin önünü kapatmaz.
  for (let k = 0; turlar[k + 1] < 1; k++) { const orta = (turlar[k] + turlar[k + 1]) / 2 * IKI_PI; for (const [r0, boy] of [[8.12, .95], [8.62, .62]]) { const aci = orta + (z() - .5) * (r0 > 8.4 ? .05 : .016), r = r0 + z() * .14, x = Math.sin(aci) * r, w = Math.cos(aci) * r; cam.push({ x, y: yukseklik(x, w), z: w, boy: boy + z() * .3, don: z() * 6 }); } }
  return { yaprakli, cam };
}
