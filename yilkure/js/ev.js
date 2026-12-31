// Evlerin ve kulenin gövdesi: ahşap karkas, her gün bir göz (bölme) dolar, yedinci gün çatı kapanır.
import { zar } from './arazi.js';
const cev = {}, renk = h => cev[h] ??= [h >> 16 & 255, h >> 8 & 255, h & 255].map(x => { x /= 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; });
export class Kalip {
  p = []; n = []; c = []; i = [];
  yuz(k, r) { // dört ya da üç köşe, saat yönünün tersi
    const [a, b, d] = k, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1, s = this.p.length / 3, q = renk(r);
    for (const x of k) { this.p.push(...x); this.n.push(n[0] / l, n[1] / l, n[2] / l); this.c.push(...q); }
    for (let j = 2; j < k.length; j++) this.i.push(s, s + j - 1, s + j);
  }
  kutu(x, y, z, w, h, d, r) { // x, z ortası; y altı
    const a = x - w / 2, b = x + w / 2, e = y + h, f = z - d / 2, g = z + d / 2;
    this.yuz([[a, y, g], [b, y, g], [b, e, g], [a, e, g]], r); this.yuz([[b, y, f], [a, y, f], [a, e, f], [b, e, f]], r); this.yuz([[b, y, g], [b, y, f], [b, e, f], [b, e, g]], r);
    this.yuz([[a, y, f], [a, y, g], [a, e, g], [a, e, f]], r); this.yuz([[a, e, g], [b, e, g], [b, e, f], [a, e, f]], r); this.yuz([[a, y, f], [b, y, f], [b, y, g], [a, y, g]], r);
  }
  kirma(y, z, w, d, h, r, alt) { // dört yana kırma çatı
    const x = w / 2, g = z + d / 2, f = z - d / 2, m = Math.max(0, (w - d) / 2);
    const A = [-x, y, g], B = [x, y, g], C = [x, y, f], D = [-x, y, f], P = [-m, y + h, z], Q = [m, y + h, z];
    this.yuz([A, B, Q, P], r); this.yuz([C, D, P, Q], r); this.yuz([B, C, Q], r); this.yuz([D, A, P], r); this.kutu(0, y - .035, z, w, .035, d, alt);
  }
}
const SIVA = [0xf1e8d8, 0xe9cf9b, 0xc4d2cc, 0xdfae93, 0xf4efe6, 0xa9bfc9, 0xecdab8, 0xd8c3b0], AHSAP = [0x47301f, 0x5a3b27, 0x38453f, 0x3b2a22], KIREMIT = [0xb06a4c, 0xb97553, 0xa05d45, 0xc08362], TAS = 0x8d8b84, CAM_AHSAP = 0xc49a62;
const ALT = .56, UST = .6, CIKMA = .13;

/** Evin değişmeyen özellikleri. */
export function evTipi(yil, k) { const z = zar(yil * 131 + k * 7919); z(); return { w: 1.18 + z() * .12, d: .9, siva: SIVA[z() * SIVA.length | 0], ustSiva: z() < .35 ? SIVA[z() * SIVA.length | 0] : 0, ahsap: AHSAP[z() * AHSAP.length | 0], kiremit: KIREMIT[z() * KIREMIT.length | 0], kapi: 1 + (z() * 2 | 0), cati: .36 + z() * .12, baca: z() < .5 ? -1 : 1 }; }
/** Pencere p (0–6) evin kendi ekseninde nerede: altta üç, üstte dört. */
export function pencere(t, p) {
  const g = t.w / 4;
  if (p < 3) { const goz = p < t.kapi ? p : p + 1; return { x: -t.w / 2 + g * (goz + .5), y: .1 + ALT * .53, z: t.d / 2 + .004, w: .165, h: .23 }; }
  return { x: -t.w / 2 + g * (p - 3 + .5), y: .1 + ALT + .06 + UST * .5, z: t.d / 2 + CIKMA + .004, w: .165, h: .35 };
}
export const bacaUcu = t => ({ x: t.baca * t.w * .27, y: .1 + ALT + .06 + UST + t.cati + .12, z: -t.d * .16 });

export function evKalibi(t, asama) {
  const k = new Kalip(), { w, d } = t, on = d / 2, g = w / 4;
  if (asama <= 0) { // aplikasyon: dört kazık, ip
    const a = w / 2, b = d / 2;
    for (const [x, z] of [[a, b], [-a, b], [a, -b], [-a, -b]]) k.kutu(x, -.12, z, .035, .36, .035, CAM_AHSAP);
    for (const z of [b, -b]) k.kutu(0, .17, z, w + .16, .012, .012, 0xc8452f); for (const x of [a, -a]) k.kutu(x, .17, 0, .012, .012, d + .16, 0xc8452f);
    return k;
  }
  const ust = asama > 3, bitti = asama >= 7, y1 = .1, y2 = y1 + ALT, y3 = y2 + .06, y4 = y3 + UST;
  k.kutu(0, -.5, 0, w + .06, .6, d + .06, TAS);
  const direk = .034;
  // Zemin kat karkası, kapı gözü ve dolan gözler
  for (let i = 0; i <= 4; i++) k.kutu(-w / 2 + g * i, y1, on - .01, direk, ALT, direk, t.ahsap);
  for (const x of [-w / 2, w / 2]) k.kutu(x, y1, -on + .02, direk, ALT, direk, t.ahsap);
  const goz = (i, y, h, z, r) => k.kutu(-w / 2 + g * (i + .5), y, z - .035, g, h, .06, r);
  goz(t.kapi, y1, ALT, on, t.siva); { const x = -w / 2 + g * (t.kapi + .5); k.kutu(x, y1, on, .19, .4, .03, t.ahsap); k.kutu(x, y1, on + .012, .14, .36, .02, 0x6d4a30); k.kutu(x, y1 - .06, on + .08, .22, .07, .14, TAS); }
  for (let p = 0; p < Math.min(3, asama); p++) goz(p < t.kapi ? p : p + 1, y1, ALT, on, t.siva);
  if (asama >= 3) { k.kutu(0, y1, -on + .03, w, ALT, .06, t.siva); for (const s of [-1, 1]) k.kutu(s * (w / 2 - .03), y1, 0, .06, ALT, d - .02, t.siva); }
  k.kutu(0, y2 - .02, on - .01, w + .03, .035, .05, t.ahsap);
  if (ust) {
    const uz = on + CIKMA, r = t.ustSiva || t.siva;
    k.kutu(0, y2, CIKMA / 2, w + .04, .06, d + CIKMA + .02, t.ahsap);
    for (let i = 0; i <= 4; i += 2) k.kutu(-w / 2 + g * i, y2 - .1, on + CIKMA / 2, .04, .1, CIKMA * .8, t.ahsap);
    for (let i = 0; i <= 4; i++) k.kutu(-w / 2 + g * i, y3, uz - .01, direk, UST, direk, t.ahsap);
    for (const x of [-w / 2, w / 2]) k.kutu(x, y3, -on + .02, direk, UST, direk, t.ahsap);
    for (let p = 3; p < asama; p++) goz(p - 3, y3, UST, uz, r);
    if (bitti) { k.kutu(0, y3, -on + .03, w, UST, .06, r); for (const s of [-1, 1]) k.kutu(s * (w / 2 - .03), y3, CIKMA / 2, .06, UST, d + CIKMA - .02, r); }
    k.kutu(0, y4 - .03, uz - .01, w + .03, .04, .05, t.ahsap);
  }
  for (let p = 0; p < asama && p < 7; p++) { const q = pencere(t, p); k.kutu(q.x, q.y - q.h / 2 - .02, q.z - .012, q.w + .045, q.h + .04, .03, p < 3 ? t.ahsap : 0xf3ede0); k.kutu(q.x, q.y - q.h / 2 - .035, q.z + .012, q.w + .07, .022, .05, t.ahsap); const r = p < 3 ? t.ahsap : 0xf3ede0; k.kutu(q.x, q.y - q.h / 2, q.z + .012, .014, q.h, .012, r); k.kutu(q.x, q.y + (p < 3 ? 0 : q.h * .14) - .006, q.z + .012, q.w, .012, .012, r); }
  if (bitti) { k.kirma(y4 + .035, CIKMA / 2, w + .34, d + CIKMA + .32, t.cati, t.kiremit, t.ahsap); const b = bacaUcu(t); k.kutu(b.x, y4 + .1, b.z, .13, b.y - y4 - .1, .13, 0xb9aa98); k.kutu(b.x, b.y - .03, b.z, .17, .04, .17, TAS); }
  else { // iskele
    const h = ust ? y4 + .18 : y2 + .22, x = w / 2 + .17, z = on + (ust ? CIKMA : 0) + .2;
    for (const a of [-x, 0, x]) k.kutu(a, -.15, z, .026, h + .15, .026, CAM_AHSAP);
    for (const a of [-x, x]) { k.kutu(a, -.15, -on, .026, h + .15, .026, CAM_AHSAP); k.kutu(a, h - .1, (z - on) / 2, .022, .022, z + on, CAM_AHSAP); }
    k.kutu(0, h - .1, z, x * 2 + .1, .022, .022, CAM_AHSAP); k.kutu(0, ust ? y2 + .02 : y1 + .02, z - .02, x * 2, .022, .1, 0xa67c48);
  }
  return k;
}
/** Saat kulesi: yıl boyunca karanlık bekler, feneri son günde yanar. */
export const KULE = { saatY: 2.15, saatZ: .372, fenerY: 3.02 };
export function kuleKalibi() {
  const k = new Kalip(), T1 = 0xd8cbb2, T2 = 0xc6b698, KUR = 0x4f6b66;
  k.kutu(0, -.6, 0, 1.25, .78, 1.25, TAS); k.kutu(0, .18, 0, .9, 1.35, .9, T1); k.kutu(0, 1.53, 0, .98, .07, .98, T2); k.kutu(0, 1.6, 0, .74, 1, .74, T1); k.kutu(0, 2.6, 0, .96, .07, .96, T2);
  for (const y of [.55, .95, 1.3]) k.kutu(0, y, 0, .92, .025, .92, T2);
  for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { k.kutu(x * .24, 2.67, z * .24, .07, .62, .07, T2); k.kutu(x * .44, 2.67, z * .44, .035, .13, .035, 0x3a3a36); }
  for (const s of [-1, 1]) { k.kutu(s * .44, 2.78, 0, .02, .02, .9, 0x3a3a36); k.kutu(0, 2.78, s * .44, .9, .02, .02, 0x3a3a36); }
  k.kutu(0, 3.29, 0, .66, .05, .66, T2); k.kirma(3.36, 0, .74, .74, .75, KUR, T2); k.kutu(0, 4.08, 0, .03, .24, .03, 0xc79a4b);
  k.kutu(0, .18, .455, .3, .62, .03, 0x4a3324);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, s = Math.sin(a), c = Math.cos(a), q = .372; k.kutu(s * q, KULE.saatY - .24, c * q, Math.abs(c) > .5 ? .48 : .02, .48, Math.abs(c) > .5 ? .02 : .48, 0xf6f1e4); }
  return k;
}
/** Kulenin pencereleri: son gün fener; artık yılda bir önceki gün kapı üstündeki pencere. */
export const kulePenceresi = fener => fener ? { x: 0, y: KULE.fenerY, z: 0, w: .34, h: .46, derin: .34 } : { x: 0, y: 1.12, z: .47, w: .2, h: .32, derin: .03 };
