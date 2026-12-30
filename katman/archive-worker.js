// RAR arşivlerini açar. Ağ erişimi yoktur.
import { createExtractorFromData } from './vendor/unrar.js';
let ex, wasm;
self.onmessage = async ({ data }) => {
  try {
    if (data.open) {
      wasm ??= await (await fetch(new URL('./vendor/unrar.wasm', import.meta.url))).arrayBuffer();
      ex = await createExtractorFromData({ wasmBinary: wasm, data: data.buffer, password: data.password });
      const list = [...ex.getFileList().fileHeaders].map((h) => ({ path: h.name, size: h.unpSize, dir: h.flags.directory, enc: h.flags.encrypted }));
      self.postMessage({ id: data.id, list }); return;
    }
    const got = [...ex.extract({ files: [data.path], password: data.password }).files][0]?.extraction;
    if (!got) throw new Error('ERAR_BAD_DATA');
    self.postMessage({ id: data.id, bytes: got }, [got.buffer]);
  } catch (e) { self.postMessage({ id: data.id, error: e.reason || String(e?.message || e) }); }
};
