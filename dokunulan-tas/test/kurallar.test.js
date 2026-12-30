import test from 'node:test'; import assert from 'node:assert/strict';
import { Konum, yaz } from '../js/kurallar.js'; import { dusun, puanla } from '../js/motor.js';
const say = (k, d) => { if (!d) return 1; let n = 0; for (const h of k.sozde()) if (k.oyna(h)) { n += say(k, d - 1); k.geri(); } return n; };
for (const [f, d, n] of [['rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 4, 197281], ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 3, 97862], ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', 4, 43238], ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', 3, 9467], ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', 3, 62379]])
  test('hamle sayımı ' + f, () => { const k = new Konum(f); assert.equal(say(k, d), n); assert.equal(k.fen(), f); });
test('geri alma anahtarı ve konumu bozmaz', () => { const k = new Konum(), a = [k.h1, k.h2, k.fen()]; const l = []; for (let i = 0; i < 60; i++) { const h = k.hamleler(); if (!h.length) break; k.oyna(h[(i * 7) % h.length]); l.push(1); assert.equal(new Konum(k.fen()).h1, k.h1); } l.forEach(() => k.geri()); assert.deepEqual([k.h1, k.h2, k.fen()], a); });
test('eski kurallar', () => {
  const k = new Konum('4k3/8/8/8/8/8/P7/2BQK3 w - - 0 1', 'eski');
  assert.deepEqual(k.hamleler().map(yaz).sort(), ['a2a3', 'c1a3', 'c1e3', 'd1c2', 'd1e2', 'e1d2', 'e1e2', 'e1f1', 'e1f2'].sort());
  assert.equal(new Konum('7k/8/6K1/8/8/8/5R2/R7 b - - 0 1', 'eski').bitti().kazanan, 1);
  assert.equal(new Konum('7k/5K2/8/6N1/8/8/8/8 b - - 0 1', 'eski').bitti()?.kazanan, 1);
  assert.deepEqual(new Konum('8/P6k/8/8/8/8/8/K7 w - - 0 1', 'eski').hamleler().map(yaz).filter(x => x[0] === 'a' && x[1] === '7'), ['a7a8q']);
});
test('mat, pat, tekrar', () => {
  assert.equal(new Konum('7k/6Q1/6K1/8/8/8/8/8 b - - 0 1').bitti().tur, 'mat'); assert.equal(new Konum('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1').bitti().kazanan, 0);
  const k = new Konum(); for (let i = 0; i < 2; i++) for (const m of ['g1f3', 'g8f6', 'f3g1', 'f6g8']) k.oyna(k.bul(m)); assert.equal(k.bitti().tur, 'tekrar');
});
test('Türkçe yazım', () => { const k = new Konum('2r3k1/6p1/p2P4/8/4P3/B2n4/2p3PP/5RK1 b - - 0 38'); assert.equal(k.soyle(k.bul('g8h7')), 'Şh7'); assert.equal(k.soyle(k.bul('c2c1q')), 'c1=V'); });
test('motor matı ve vezir fedasını bulur', () => {
  const k = new Konum('4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 0 16'), f = k.fen(); assert.equal(yaz(dusun(k, { sure: 1500 }).hamle), 'b3b8'); assert.equal(k.fen(), f);
  assert.equal(yaz(dusun(new Konum('8/ppp3k1/8/PPP5/8/8/8/6K1 w - - 0 1'), { sure: 2500 }).hamle), 'b5b6');
});
test('puan bakışımlı', () => assert.equal(puanla(new Konum('4k3/pp6/8/3n4/8/8/8/4K3 w - - 0 1')) - 8, -(puanla(new Konum('4k3/8/8/8/3N4/8/PP6/4K3 b - - 0 1')) + 8)));
