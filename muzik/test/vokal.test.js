import test from 'node:test'; import assert from 'node:assert/strict'; import { sozsuz, tekKanal } from '../js/vokal.js';
const O = 44100, n = O * 4, T = 2 * Math.PI, S = f => Float32Array.from({ length: n }, (_, i) => f(i / O));
const vok = S(t => .25 * [1, 2, 3, 4].reduce((s, h) => s + Math.sin(T * 260 * h * t + 3 * Math.sin(T * 5 * t)) / h, 0) * (.6 + .4 * Math.sin(T * 2 * t))), git = S(t => .2 * (Math.sin(T * 440 * t) + Math.sin(T * 1318 * t))), klv = S(t => .2 * (Math.sin(T * 587 * t) + Math.sin(T * 1760 * t))), bas = S(t => .3 * Math.sin(T * 60 * t));
const guc = (w, f) => { const d = new Int16Array(w, 44); let a = 0, b = 0, s = 0; for (let i = O; i < 3 * O; i++) { const x = (d[2 * i] + d[2 * i + 1]) / 65534; a += x * Math.cos(T * f * i / O); b += x * Math.sin(T * f * i / O); s++; } return 2 * Math.hypot(a, b) / s; };
test('ortadaki vokal kısılır, yanlardaki çalgı ve bas kalır', () => {
  const L = S(() => 0), R = S(() => 0); for (let i = 0; i < n; i++) { L[i] = vok[i] + .9 * git[i] + .2 * klv[i] + bas[i]; R[i] = vok[i] + .2 * git[i] + .9 * klv[i] + bas[i]; }
  const w = sozsuz(L, R, O), sz = sozsuz(vok, vok, O), top = d => { let t = 0; for (let i = O; i < 3 * O; i++) t += d[i] ** 2; return t; }, v = Float32Array.from({ length: n }, (_, i) => new Int16Array(sz, 44)[2 * i] / 32767);
  assert.ok(10 * Math.log10(top(vok) / top(v)) > 14); assert.ok(guc(w, 60) > .24, 'bas'); assert.ok(guc(w, 440) > .2 * .55 * .8, 'gitar'); assert.ok(guc(w, 1760) > .2 * .55 * .8, 'klavye');
});
test('aynı iki kanal tek sayılır', () => { assert.ok(tekKanal(vok, vok)); assert.ok(!tekKanal(git, klv)); });
test('uzunluk ve başlık doğru', () => { const w = sozsuz(git.slice(0, 9999), klv.slice(0, 9999), O); assert.equal(w.byteLength, 44 + 9999 * 4); assert.equal(new DataView(w).getUint32(24, true), O); });
