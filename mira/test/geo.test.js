import test from 'node:test'; import assert from 'node:assert/strict';
import * as g from '../js/geo.js';

// Bilinen bir kamerayla duvara bakan sentetik fotoğraf
let tohum = 7; const rnd = () => { tohum = (tohum * 1103515245 + 12345) % 2147483648; return tohum / 2147483648; }, gauss = () => Math.sqrt(-2 * Math.log(rnd() || 1e-9)) * Math.cos(2 * Math.PI * rnd());
export function kamera({ yaw = 25, pitch = 8, roll = 2, uzak = 4, w = 3200, h = 2400, f35 = 26, k1 = 0 } = {}) {
  const f = f35 * Math.hypot(w, h) / 43.27, r = Math.PI / 180, [a, b, c] = [yaw * r, pitch * r, roll * r];
  const Ry = [Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)], Rx = [1, 0, 0, 0, Math.cos(b), -Math.sin(b), 0, Math.sin(b), Math.cos(b)], Rz = [Math.cos(c), -Math.sin(c), 0, Math.sin(c), Math.cos(c), 0, 0, 0, 1];
  const R = g.carp3(Rz, g.carp3(Rx, Ry)), cx = w / 2, cy = h / 2, R2 = cx * cx + cy * cy;
  return { dik: uzak * Math.cos(a) * Math.cos(b), foto: { w, h, f, fGuven: .03 }, at: ([x, y, z = 0]) => {
    const p = [0, 3, 6].map(i => R[i] * x + R[i + 1] * y + R[i + 2] * z + (i === 6 ? uzak : 0)); let u = f * p[0] / p[2], v = f * p[1] / p[2]; const s = 1 - k1 * (u * u + v * v) / R2; return [cx + u * s, cy + v * s]; } };
}
const kutu = (x, y, w, h, z = 0) => [[x, y, z], [x + w, y, z], [x + w, y + h, z], [x, y + h, z]];
const yakin = (a, b, e) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b} (±${e})`);

test('bilinen dikdörtgenle uzunluk ve alan tam çıkar', () => {
  const k = kamera(), ref = { tur: 'dortgen', p: kutu(-1, -.4, .21, .297).map(k.at), en: .21, boy: .297 };
  yakin(g.olc(g.coz(k.foto, ref), { tur: 'uzunluk', p: [[.2, -.7], [1.4, -.7]].map(k.at) }).v, 1.2, 1e-6);
  yakin(g.olc(g.coz(k.foto, ref), { tur: 'alan', p: kutu(.2, -.7, 1.2, 1.4).map(k.at) }).v, 1.68, 1e-9);
});
test('tek kenarı bilinen dikdörtgenin öbür kenarı bulunur', () => {
  for (const o of [{}, { yaw: 0, pitch: 0, roll: 0 }, { yaw: -40, pitch: 15 }]) { const k = kamera(o), c = g.coz(k.foto, { tur: 'dortgen', p: kutu(-.6, -.7, 1.2, 1.4).map(k.at), en: 1.2, boy: null }); yakin(c.boy, 1.4, 1e-6); yakin(c.kamera, k.dik, 1e-5); }
});
test('kamera uzaklığı ve bakış açısı', () => { const k = kamera({ yaw: 30, pitch: 0, roll: 0, uzak: 5 }), c = g.coz(k.foto, { tur: 'dortgen', p: kutu(-.5, -.5, 1, 1).map(k.at), en: 1, boy: 1 }); yakin(c.kamera, 5 * Math.cos(Math.PI / 6), 1e-6); yakin(c.aci, 30, 1e-6); });
test('odak iki yönlü perspektiften bulunur, düz bakışta bulunmaz', () => { const m = [1600, 1200], k = kamera({ yaw: 35, pitch: 20 }); yakin(g.odakBul(kutu(-1, -1, 2, 2).map(k.at), m, 4000) / k.foto.f, 1, 1e-6); const d = kamera({ yaw: 0, pitch: 0, roll: 0 }); assert.equal(g.odakBul(kutu(-1, -1, 2, 2).map(d.at), m, 4000), null); });
test('girintili düzlemde ölçü', () => { const k = kamera(), ref = { tur: 'dortgen', p: kutu(-1, -.4, .5, .5).map(k.at), en: .5, boy: .5 }, p = [[.2, .1, .15], [1.1, .1, .15]].map(k.at); yakin(g.olc(g.coz(k.foto, ref), { tur: 'uzunluk', p, z: .15 }).v, .9, 1e-6); assert.ok(Math.abs(g.olc(g.coz(k.foto, ref), { tur: 'uzunluk', p }).v - .9) > .02); });
test('görüntüye gidip dönme', () => { const k = kamera(), c = g.coz(k.foto, { tur: 'dortgen', p: kutu(-.5, -.5, 1, 1).map(k.at), en: 1, boy: 1 }); for (const z of [0, .2]) { const q = c.duzleme(c.goruntuye([1.3, .4], z), z); yakin(q[0], 1.3, 1e-9); yakin(q[1], .4, 1e-9); } });
test('ters ya da yanlış girilen ölçü fark edilir', () => { const k = kamera(), p = kutu(-.5, -.5, .6, .9).map(k.at), r = (en, boy) => ({ tur: 'dortgen', p, en, boy }); assert.ok(g.denetle(k.foto, r(.6, .9)).tutuyor); const t = g.denetle(k.foto, r(.9, .6)); assert.ok(!t.tutuyor && t.ters); const y = g.denetle(k.foto, r(.8, .9)); assert.ok(!y.tutuyor && !y.ters); const ek = uz => [{ p: [[.2, 0], [1.2, 0]].map(k.at), uz }]; assert.ok(g.denetle(k.foto, r(.6, .9), ek(1)).tutuyor); assert.ok(!g.denetle(k.foto, r(.6, .9), ek(1.15)).tutuyor); });
test('bozuk girdide çökmez', () => { const k = kamera(), q = kutu(-.5, -.5, 1, 1).map(k.at); for (const r of [{ tur: 'dortgen', p: [q[0], q[0], q[0], q[0]], en: 1, boy: 1 }, { tur: 'dortgen', p: q, en: null, boy: null }, { tur: 'cizgi', p: [q[0], q[0]], uz: 1 }, { tur: 'cizgi', p: q.slice(0, 2), uz: 0 }]) assert.equal(g.coz(k.foto, r), null); });

// Asıl sınav: gösterilen ± gerçekten tutuyor mu? Köşe, odak, mercek ve ölçü hatalarıyla 800 deneme.
const dene = (ad, kur, enAz = .92, enCok = .995) => test(`hata payı dürüst: ${ad}`, () => {
  let ic = 0, n = 800, pay = 0; for (let i = 0; i < n; i++) { const { foto, ref, olcu, gercek, ek } = kur(); const s = g.olc(g.coz(foto, ref, ek), olcu); if (Math.abs(s.v - gercek) <= s.pay) ic++; pay += s.pay / gercek / n; }
  console.log(`  ${ad}: ${(100 * ic / n).toFixed(1)}% içinde, ortalama pay %${(100 * pay).toFixed(1)}`); assert.ok(ic / n >= enAz && ic / n <= enCok, `${ic / n}`);
});
const oyna = (p, s) => [p[0] + s * gauss(), p[1] + s * gauss()];
const rk = (o = {}) => kamera({ yaw: 70 * (rnd() - .5), pitch: 30 * (rnd() - .5), roll: 6 * (rnd() - .5), uzak: 3 + 3 * rnd(), k1: g.MERCEK * gauss(), ...o });
const kaba = k => ({ ...k.foto, f: k.foto.f * (1 + .03 * gauss()) });
dene('A4 ile 1,2 m', () => { const k = rk({ uzak: 3 }); return { foto: kaba(k), ref: { tur: 'dortgen', p: kutu(-.5, -.3, .21, .297).map(k.at).map(p => oyna(p, .8)), s: .8, en: .21 + .0005 * gauss(), boy: .297 + .0005 * gauss(), pay: .0005 }, olcu: { tur: 'uzunluk', p: [[-.1, .1], [1.1, .1]].map(k.at).map(p => oyna(p, 1.5)) }, gercek: 1.2 }; });
dene('pencere eni biliniyor, 4 m² duvar', () => { const k = rk(); return { foto: kaba(k), ref: { tur: 'dortgen', p: kutu(-.6, -.7, 1.2, 1.4).map(k.at).map(p => oyna(p, 1.5)), en: 1.2 * (1 + .002 * gauss()), boy: null }, olcu: { tur: 'alan', p: kutu(-1, -1, 2, 2).map(k.at).map(p => oyna(p, 1.5)) }, gercek: 4 }; });
dene('A4 ve elle ölçülmüş bir uzunluk', () => { const k = rk({ uzak: 3 }); return { foto: kaba(k), ref: { tur: 'dortgen', p: kutu(-.5, -.3, .21, .297).map(k.at).map(p => oyna(p, .8)), s: .8, en: .21 + .0005 * gauss(), boy: .297 + .0005 * gauss(), pay: .0005 }, ek: [{ p: [[-1, .6], [.8, .6]].map(k.at).map(p => oyna(p, 1.5)), uz: 1.8 * (1 + .002 * gauss()) }], olcu: { tur: 'uzunluk', p: [[-.1, .1], [1.1, .1]].map(k.at).map(p => oyna(p, 1.5)) }, gercek: 1.2 }; });
dene('bir kenarı ölçülü 1 m kare, 1,2 m', () => { const k = rk({ uzak: 3 }); return { foto: kaba(k), ref: { tur: 'dortgen', p: kutu(-1.2, -.5, 1, 1).map(k.at).map(p => oyna(p, 1.5)), en: 1 + .002 * gauss(), boy: null }, olcu: { tur: 'uzunluk', p: [[-.1, .1], [1.1, .1]].map(k.at).map(p => oyna(p, 1.5)) }, gercek: 1.2 }; });
dene('karşıdan, tek çizgi', () => { const k = kamera({ yaw: 3 * gauss(), pitch: 3 * gauss(), roll: 0, uzak: 4, k1: g.MERCEK * gauss() }); return { foto: kaba(k), ref: { tur: 'cizgi', p: [[-.8, 0], [.2, 0]].map(k.at).map(p => oyna(p, 1.5)), uz: 1 + .002 * gauss() }, olcu: { tur: 'uzunluk', p: [[-1, -.8], [1.4, -.8]].map(k.at).map(p => oyna(p, 1.5)) }, gercek: 2.4 }; });

test('kırpma alanı', () => { const L = [[0, 0], [2, 0], [2, 1], [1, 1], [1, 2], [0, 2]]; yakin(g.alan(g.kirp(L, [[.5, .5], [1.5, .5], [1.5, 1.5], [.5, 1.5]])), .75, 1e-12); yakin(g.alan(g.kirp(L, [[1.5, .5], [.5, .5], [.5, 1.5], [1.5, 1.5]])), .75, 1e-12); });
test('uzaktan yükseklik', () => { const d = 18, H = 12, e = 1.6, s = g.yukseklik({ taban: Math.atan(-e / d), tepe: Math.atan((H - e) / d), goz: e }); yakin(s.yukseklik, 12, 1e-9); yakin(s.mesafe, 18, 1e-9); assert.ok(s.pay > .5); const m = g.yukseklik({ taban: Math.atan(-e / d), tepe: Math.atan((H - e) / d), mesafe: 18 }); assert.ok(m.pay < s.pay); assert.equal(g.yukseklik({ taban: .1, tepe: .5, goz: 1.6 }), null); });
test('kameranın baktığı açı', () => { yakin(g.bakis(90, 0), 0, 1e-9); yakin(g.bakis(0, 0), -Math.PI / 2, 1e-9); yakin(g.bakis(120, 0), Math.PI / 6, 1e-9); });
