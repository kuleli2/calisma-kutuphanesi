import test from 'node:test'; import assert from 'node:assert/strict';
import { Konum, yaz } from '../js/kurallar.js'; import { DERSLER } from '../js/ders.js'; import { dusun } from '../js/motor.js';
test('ders oyunları kurala uygun, sorular doğru yerde', () => {
  for (const d of DERSLER) {
    const k = new Konum(); d.hamleler.forEach((y, i) => {
      const q = d.soru.find(s => s.i === i); if (q) { if (d.id !== 'coban') assert.equal(q.h, y, `${d.id} ${i}: ${y}`); assert.ok(k.bul(q.h)); assert.equal(k.sira, d.taraf, d.id); for (const b of q.baska) assert.ok(k.bul(b), `${d.id} ${b}`); }
      const h = k.bul(y); assert.ok(h !== undefined, `${d.id} ${i} ${y}`); k.oyna(h);
    });
    for (const q of d.soru) assert.ok(q.i >= d.bas && q.i < d.hamleler.length, d.id);
    if (['coban', 'legal', 'opera', 'reti', 'thomas', 'yuzyil'].includes(d.id)) assert.equal(k.bitti()?.tur, 'mat', d.id);
  }
});
test('çoban matında kabul edilen savunmalar gerçekten savunuyor', () => {
  const d = DERSLER[0], q = d.soru[0]; for (const b of [q.h, ...q.baska]) { const k = new Konum(); d.hamleler.slice(0, q.i).forEach(y => k.oyna(k.bul(y))); k.oyna(k.bul(b)); const r = dusun(k, { sure: 400 }); assert.ok(r.puan < 200, b + ' ' + r.puan); }
});
