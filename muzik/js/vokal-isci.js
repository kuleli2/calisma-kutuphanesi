import * as ort from './ort.mjs';
import { ayir } from './ayir.js';
import { kazanc, wav } from './vokal.js';
onmessage = async ({ data: { L, R, oran, m } }) => { try {
  const [v, a, w] = await Promise.all(m.map(b => b.arrayBuffer())); ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = w; ort.env.logLevel = 'error';
  const kur = b => ort.InferenceSession.create(new Uint8Array(b), { executionProviders: ['wasm'] }), V = await kur(v), A = await kur(a), bir = async (s, x) => (await s.run({ x })).y.data;
  const [oL, oR] = await ayir(L, R, async g => { const x = new ort.Tensor('float32', g, [2, 1, 512, 1024]); return { v: await bir(V, x), a: await bir(A, x) }; }, p => postMessage({ p }));
  const y = wav(oL, oR, oran, kazanc(L, R, oL, oR)); postMessage({ wav: y }, [y]);
} catch (e) { postMessage({ hata: String(e?.message || e).slice(0, 200) }); } };
