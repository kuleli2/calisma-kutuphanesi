import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs';
import { Konum } from '../js/kurallar.js'; import { temizle } from '../js/kayit.js'; import { MAC } from '../bolumler/22-gemi.js'; import { MASA } from '../bolumler/00-ev.js'; import { YOL } from '../js/yol.js';
test('gemi kaydı kurallara uygun, kritik an gerçek konum', () => {
  const k = new Konum(MAC.fen); MAC.hamleler.forEach((y, n) => { const h = k.bul(y); assert.ok(h, y);
    const c = MAC.kritik[n]; if (c) { assert.equal(k.fen().split(' ')[0], '2r3k1/6p1/p2P4/8/4P3/B2n4/2p3PP/5RK1'); const q = k.kopya(); for (const z of [c.niyet, ...c.sonra]) { assert.ok(q.bul(z), z); q.oyna(q.bul(z)); } }
    k.oyna(h); });
  assert.ok(Object.keys(MAC.kritik).every(n => MAC.hamleler[n]));
});
test('dedenin masası geçerli', () => { const k = new Konum(MASA); assert.ok(k.hamleler().length); assert.ok(!k.sahta(-1)); });
test('bozuk kayıt ayıklanır', () => {
  assert.deepEqual(temizle('x'), temizle(null)); const r = temizle({ adim: -3, taslar: { 22: '<img>', 4: 'saglam' }, tavsiye: ['a', 5], ayar: { dokunma: 1 }, mac: { ad: 'gemi', hamleler: ['zz'], kayip: [] } });
  assert.deepEqual(r, { adim: 0, taslar: { 4: 'saglam' }, tavsiye: [5], ayar: { dokunma: false, zorluk: 'kolay' }, mac: null });
});
test('her parça internetsiz listede ve yolda', async () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8'); for (const d of ['bolumler', 'gecisler']) for (const f of readdirSync(new URL(`../${d}`, import.meta.url))) assert.ok(sw.includes(`${d}/${f}`), f);
  for (const [, f] of sw.match(/KABUK = \[([^;]*)\]/)[1].matchAll(/'([^'$]+\.\w+)'/g)) assert.ok(readFileSync(new URL('../' + f, import.meta.url)).length, f);
  for (const y of YOL) { const m = await y.yukle(); assert.equal(typeof (y.tur === 'bolum' ? m.oyna : m.gec), 'function'); }
});
