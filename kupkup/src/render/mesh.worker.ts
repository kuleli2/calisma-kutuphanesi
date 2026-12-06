/// <reference lib="webworker" />
import { meshChunk, type BlockTable } from './mesher';

let table: BlockTable | null = null;

type Msg =
  | { type: 'init'; table: BlockTable }
  | { type: 'mesh'; key: string; version: number; blocks: Uint8Array; paint: Uint8Array };

self.onmessage = (e: MessageEvent<Msg>) => {
  const m = e.data;
  if (m.type === 'init') { table = m.table; return; }
  if (m.type === 'mesh' && table) {
    const r = meshChunk(m.blocks, m.paint, table);
    const transfer = [r.solid.verts.buffer, r.solid.paint.buffer, r.solid.index.buffer, r.transparent.verts.buffer, r.transparent.paint.buffer, r.transparent.index.buffer, m.blocks.buffer, m.paint.buffer];
    (self as unknown as Worker).postMessage({ type: 'mesh', key: m.key, version: m.version, mesh: r, blocks: m.blocks, paint: m.paint }, transfer as Transferable[]);
  }
};
