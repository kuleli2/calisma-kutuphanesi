const test = require('node:test'), a = require('node:assert'), M = require('../js/motor.js');
const is = (id, sure, oncul = [], ek = {}) => ({ id, ad: id, seviye: 0, sure, oncul, yuzde: 0, ...ek });
const b = (id, tip = 'FS', fark = 0) => ({ id, tip, fark });
// 2027-01-04 pazartesi
const P = (isler, ek = {}) => ({ baslangic: '2027-01-04', isGunleri: [1, 2, 3, 4, 5], tatiller: [], isler, kalemler: [], hakedisler: [], ...ek });

test('hafta sonu atlanır, FS bağlantı', () => {
  const r = M.hesapla(P([is('a', 5), is('b', 3, [b('a')])]));
  a.equal(r.son.a.bit, '2027-01-08'); a.equal(r.son.b.bas, '2027-01-11'); a.equal(r.son.b.bit, '2027-01-13');
});
test('tatil ve cumartesi çalışması', () => {
  const r = M.hesapla(P([is('a', 6)], { isGunleri: [1, 2, 3, 4, 5, 6], tatiller: [{ tarih: '2027-01-06' }] }));
  a.equal(r.son.a.bit, '2027-01-11');
});
test('kritik yol ve bolluk', () => {
  const r = M.hesapla(P([is('a', 2), is('b', 5, [b('a')]), is('c', 2, [b('a')]), is('d', 1, [b('b'), b('c')])]));
  a.deepEqual(['a', 'b', 'c', 'd'].map(x => r.son[x].bolluk), [0, 0, 3, 0]); a.equal(r.sure, 8); a.equal(r.son.c.kritik, false);
});
test('SS, FF, SF ve gecikme', () => {
  const r = M.hesapla(P([is('a', 5), is('b', 5, [b('a', 'SS', 2)]), is('c', 2, [b('a', 'FF', 1)]), is('d', 2, [b('a', 'SF', 3)])]));
  a.equal(r.son.b.bas, '2027-01-06'); a.equal(r.son.c.bit, '2027-01-11'); a.equal(r.son.d.bit, '2027-01-06');
  a.equal(r.son.a.bolluk, 0); a.equal(r.son.c.bolluk, 1);
});
test('kilometre taşı öncülünün bitiş gününde görünür', () => {
  const r = M.hesapla(P([is('a', 5), is('m', 0, [b('a')]), is('n', 1, [b('m')])]));
  a.equal(r.son.m.bas, '2027-01-08'); a.equal(r.son.n.bas, '2027-01-11');
});
test('en erken başlangıç', () => {
  const r = M.hesapla(P([is('a', 1, [], { enErken: '2027-01-09' }), is('b', 1, [b('a')], { enErken: '2027-01-05' })]));
  a.equal(r.son.a.bas, '2027-01-11'); a.equal(r.son.b.bas, '2027-01-12');
});
test('özet iş toplar', () => {
  const r = M.hesapla(P([is('o', 1), is('a', 2, [], { seviye: 1, yuzde: 100 }), is('b', 6, [b('a')], { seviye: 1 })]));
  a.equal(r.son.o.sure, 8); a.equal(r.son.o.yuzde, 25); a.equal(r.son.o.bit, '2027-01-13');
});
test('döngü ve hatalı öncül reddedilir', () => {
  const l = [is('a', 1, [b('b')]), is('b', 1)];
  a.match(M.onculCoz('1', l, 'b').hata, /döngü/); a.match(M.onculCoz('9', l, 'b').hata, /yok/);
  a.match(M.onculCoz('x', l, 'b').hata, /anlaşılmadı/); a.match(M.onculCoz('2', l, 'b').hata, /kendisine/);
  const o = M.onculCoz('2fs+3', [is('a', 1), is('b', 1)], 'a').oncul;
  a.deepEqual(o, [b('b', 'FS', 3)]); a.equal(M.onculYaz(o, l), '2FS+3');
});
test('hakediş önceki dönemi düşer', () => {
  const p = P([], { kalemler: [{ id: 'k', miktar: 100, satis: 10.55, maliyet: 8, gercek: 300 }], hakedisler: [{ miktar: { k: 20 } }, { miktar: { k: 50 }, kdv: 20, teminat: 5, tevkifat: 40, diger: 10 }] });
  const h = M.hakedisHesapla(p, 1);
  a.equal(h.donem, 316.5); a.equal(h.kdv, 63.3); a.equal(h.tevkifat, 25.32); a.equal(h.teminat, 15.83); a.equal(h.net, 328.65);
  a.deepEqual(M.maliyetOzet(p), { satis: 1055, plan: 800, gercek: 300, kar: 255 });
});
test('rastgele ağlarda kısıtlar sağlanır, kritik iş hep vardır', () => {
  let s = 7; const z = n => (s = (s * 48271) % 2147483647) % n;
  for (let k = 0; k < 300; k++) {
    const l = [];
    for (let i = 0; i < 12; i++) { const o = []; for (let j = 0; j < i; j++) if (!z(4)) o.push(b('t' + j, ['FS', 'SS', 'FF', 'SF'][z(4)], z(5) - 1)); l.push(is('t' + i, z(7), o)); }
    const r = M.hesapla(P(l)); a.equal(r.hata, null);
    a.ok(Object.values(r.son).every(x => x.bolluk >= 0)); a.ok(Object.values(r.son).some(x => x.kritik));
  }
});
