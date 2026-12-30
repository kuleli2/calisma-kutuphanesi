import * as ort from './ort-gpu.mjs';
import { ayirYuksek } from './yuksek.js';
import { ayir } from './ayir.js';
import { kazanc, wav } from './vokal.js';
onmessage = async ({ data: { L, R, oran, m, T } }) => { try {
  const [v, a, , h, w] = await Promise.all(m.map(b => b.arrayBuffer())); ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = w; ort.env.logLevel = 'error';
  const kur = (b, e) => ort.InferenceSession.create(new Uint8Array(b), { executionProviders: [e] }), H = await kur(h, 'webgpu');
  const y = await ayirYuksek(L, R, async (g, t) => { const s = (await H.run({ input: new ort.Tensor('float32', g, [1, 4, 3072, t]) })).output, d = await s.getData(); s.dispose(); if (!Number.isFinite(d[t * 40])) throw new Error('ekran kartı bozuk sonuç verdi'); return d; }, p => postMessage({ p: p * .8 }), T);
  await H.release();
  // İki model farklı yerlerde yanılır: hızlı modelin bulduğu vokal, temiz sonuçtan da kısılır.
  const V = await kur(v, 'wasm'), S = await kur(a, 'wasm'), bir = async (s, x) => (await s.run({ x })).y.data;
  const [oL, oR] = await ayir(L, R, async g => { const x = new ort.Tensor('float32', g, [2, 1, 512, 1024]); return { v: await bir(V, x), a: await bir(S, x) }; }, p => postMessage({ p: .8 + p * .2 }), .5, y);
  const z = wav(oL, oR, oran, kazanc(L, R, oL, oR), 'kznZ'); postMessage({ wav: z }, [z]);
} catch (e) { postMessage({ hata: String(e?.message || e).slice(0, 200) }); } };
