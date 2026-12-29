// Karaoke modelinin bir kez indirilip telefonda saklanması ve ayırma işinin arka planda yürütülmesi.
import * as D from './depo.js';
const DOSYA = [
  ['vokal.onnx', 19681017, '24cef84aedcd1fe87c0b743ef3370ad34dc1fabf6c9014d6128a75a538c7b668'],
  ['muzik.onnx', 19681024, 'd14cea55793cc531a5875f5f4da08207d1c5ab9292e8e0099a104eecb014fcc0'],
  ['ort.wasm', 14848852, '4b884c203b0fa48d057be3332c65513ff85aa3c5bddd6946acc0fab7ecda001d'],
];
export const BOY = DOSYA.reduce((t, x) => t + x[1], 0);
const anahtar = x => 'model:' + x[2].slice(0, 12);
export async function modelVar() { for (const x of DOSYA) if ((await D.dosya(anahtar(x)))?.size !== x[1]) return false; return true; }
export async function modelIndir(ilerle) {
  let gelen = 0;
  for (const x of DOSYA) {
    if ((await D.dosya(anahtar(x)))?.size === x[1]) { gelen += x[1]; continue; }
    const y = await fetch('model/' + x[0], { cache: 'no-store' }); if (!y.ok) throw new Error('indirilemedi'); const p = [], o = y.body.getReader();
    for (;;) { const { done, value } = await o.read(); if (done) break; p.push(value); gelen += value.length; ilerle(Math.min(1, gelen / BOY)); }
    const b = new Blob(p), z = [...new Uint8Array(await crypto.subtle.digest('SHA-256', await b.arrayBuffer()))].map(v => v.toString(16).padStart(2, '0')).join('');
    if (z !== x[2]) throw new Error('eksik indi'); await D.hamYaz(anahtar(x), b); // yarım ya da değişmiş dosya saklanmaz
  }
}
// { soz: Promise<Blob>, dur } döner. dur() işi hemen bırakır.
export function ayirma(L, R, oran, ilerle) {
  const w = new Worker('js/vokal-isci.js', { type: 'module' }); let birak;
  const soz = (async () => { const m = await Promise.all(DOSYA.map(x => D.dosya(anahtar(x)))); return await new Promise((tamam, rej) => { birak = rej; w.onmessage = ({ data: d }) => d.p !== undefined ? ilerle(d.p) : d.hata ? rej(new Error(d.hata)) : tamam(new Blob([d.wav], { type: 'audio/wav' })); w.onerror = e => rej(new Error(e.message)); w.postMessage({ L, R, oran, m }, [L.buffer, R.buffer]); }); })().finally(() => w.terminate());
  return { soz, dur: () => { w.terminate(); birak?.(new Error('bırakıldı')); } };
}
