const test = require('node:test'), assert = require('node:assert'), H = require('../cati/js/hesap.js');
const yak = (a, b, h = 1e-6) => assert.ok(Math.abs(a - b) < h, `${a} ≠ ${b}`);
const [salon, kopru, hol] = H.ORNEK().map(H.modelKur);
const K = (e, k, s, d = '2026-01-10', y = null, t = 1) => ({ b: 1, t, d, e, k, y, s, n: '', w: '' });

test('cam alanı elle hesapla tutar', () => {
  // 5×5 taban, 1,80 yükseklik: eğik yükseklik √(1,8²+2,5²)=3,0806; dört yüz 30,806 m²
  yak(H.miktar(salon.pir[0], 'cam'), 4 * 5 * Math.sqrt(1.8 ** 2 + 2.5 ** 2) / 2);
  yak(H.miktar(salon.pir[0], 'cam'), 30.806, .001);
  // 6×4 taban, 1,60: kuzey yüzü 6·√(1,6²+2²)/2, doğu yüzü 4·√(1,6²+3²)/2
  yak(H.miktar(kopru.pir[0], 'cam', 0), 3 * Math.sqrt(1.6 ** 2 + 4)); yak(H.miktar(kopru.pir[0], 'cam', 1), 2 * Math.sqrt(1.6 ** 2 + 9));
});
test('baza, etek ve eğim', () => { const p = salon.pir[0]; yak(H.miktar(p, 'baza'), 20); yak(H.miktar(p, 'etek'), 10); yak(H.egim(p), 35.754, .001); });
test('karkas çubukları yüzeyin üstünde ve tepe aşılmıyor', () => {
  for (const p of [salon.pir[0], kopru.pir[0], hol.pir[0]]) { const c = H.cubuklar(p.a, p.b, p.h);
    for (const [u, v] of [...c.mahya, ...c.taban, ...c.ara]) for (const [x, y, z] of [u, v]) yak(Math.max(Math.abs(x) / (p.a / 2), Math.abs(z) / (p.b / 2)) + y / p.h, 1, 1e-9);
    assert.ok(H.miktar(p, 'karkas') - H.miktar(p, 'silikon') > 2 * (p.a + p.b) - 1e-6); }
});
test('çatı bölgeleri: bölge + piramit = toplam çatı', () => { for (const m of [salon, kopru, hol]) yak(m.bol.reduce((t, b) => t + b.alan, 0) + m.pir.reduce((t, p) => t + p.a * p.b, 0), m.G * m.D, 1e-6); });
test('adetler', () => { assert.deepEqual([salon, kopru, hol].map(m => [m.pir.length, m.bol.length]), [[24, 24], [4, 4], [5, 8]]); });
test('durum: gün sırası yazılma sırasından önce gelir', () => {
  const e = 'salon:P01', l = [K(e, 'baza', 2, '2026-01-12', null, 1), K(e, 'baza', 1, '2026-01-10', null, 2)];
  assert.equal(H.kadDurum(H.durumlar(l), e, 'baza'), 2); assert.equal(H.kadDurum(H.durumlar(l, '2026-01-11'), e, 'baza'), 1); assert.equal(H.kadDurum(H.durumlar(l, '2026-01-09'), e, 'baza'), 0);
});
test('cam yüz yüz sayılır, sürüyor metraja girmez', () => {
  const p = salon.pir[0], m = H.durumlar([K(p.id, 'cam', 2, '2026-01-10', 0), K(p.id, 'cam', 1, '2026-01-10', 1), K(p.id, 'karkas', 1)]);
  assert.equal(H.kadDurum(m, p.id, 'cam'), 1); yak(H.biten(m, p, 'cam'), H.yuzAlan(p, 0)); assert.equal(H.biten(m, p, 'karkas'), 0);
  assert.equal(H.kadDurum(H.durumlar([K(p.id, 'cam', 2)]), p.id, 'cam'), 2);
});
test('sıra uyarısı', () => {
  const p = salon.pir[0]; assert.equal(H.siraUyari(H.durumlar([K(p.id, 'cam', 2, '2026-01-10', 0)]), [p]).length, 1);
  assert.equal(H.siraUyari(H.durumlar([K(p.id, 'baza', 2), K(p.id, 'karkas', 2), K(p.id, 'cam', 2)]), [p]).length, 0);
});
test('dönem = toplam − önceki; geri alınan iş eksi yazar', () => {
  const p = salon.pir[0], l = [K(p.id, 'baza', 2, '2026-01-05'), K(p.id, 'karkas', 2, '2026-01-15'), K(p.id, 'baza', 0, '2026-01-16')], d = H.donem(l, salon.ogeler, '2026-01-10', '2026-01-31');
  yak(d.find(k => k.id === 'baza').bu, -20); yak(d.find(k => k.id === 'karkas').bu, H.miktar(p, 'karkas'));
});
test('örnek kayıt: gelecek tarih yok, kademeli ve bir uyarılı', () => {
  for (const g of ['2026-12-31', '2027-03-01', '2028-02-29']) { const mod = H.ORNEK(), l = H.ornekKayit(mod, g), hep = mod.map(H.modelKur).flatMap(m => m.ogeler), m = H.durumlar(l), o = H.genelOran(H.ozet(m, hep));
    assert.ok(l.every(r => r.d <= g)); assert.ok(o > .3 && o < .8, 'oran ' + o); const u = H.siraUyari(m, hep); assert.ok(u.some(x => x.o.id === 'salon:P24')); assert.ok(u.length <= 2, 'uyarı ' + u.length); }
});
test('yedek denetimi: bozuk ve kötü niyetli içerik atılır', () => {
  const iyi = { tur: 'cati-takip', v: 1, modeller: H.ORNEK(), kayitlar: H.ornekKayit(H.ORNEK(), '2026-12-31') };
  assert.deepEqual(H.dogrula(JSON.parse(JSON.stringify(iyi))).kayitlar, iyi.kayitlar);
  for (const v of [null, 5, {}, { tur: 'cati-takip', modeller: [], kayitlar: [] }, { ...iyi, tur: 'x' }]) assert.equal(H.dogrula(v), null);
  const r = H.dogrula({ ...iyi, modeller: [{ ...iyi.modeller[0], nx: 1e9, a: 'x', id: 'salon' }, { id: '<b>' }, iyi.modeller[1]], kayitlar: [K('salon:P01', '__proto__', 2), K('salon:P01', 'constructor', 2), K('x"><img', 'baza', 2), K('kopru:P01', 'su', 2), K('kopru:P01', 'baza', 7), K('kopru:P01', 'baza', 2, '2026-13-45'), K('kopru:P01', 'baza', 2)] });
  assert.equal(r.kayitlar.length, 1); assert.ok(r.modeller.every(m => m.nx * m.nz <= 150));
});
test('csv: formül çalışmaz, sayı virgüllü', () => { const s = H.csv([['=1+1', '-x', 'a;b', 12.345, -3]]); assert.equal(s, "\ufeff'=1+1;'-x;\"a;b\";12,35;-3".replace('12,35', String(Math.round(1234.5) / 100).replace('.', ','))); });
