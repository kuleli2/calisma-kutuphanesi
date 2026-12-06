/**
 * Save format: seed + changed blocks per chunk + action log + player state.
 * Pure functions (no IndexedDB) so they are easy to test.
 */
import type { Action, ActionType } from '../world/actions';
import type { SizeMode } from '../world/players';
import { World } from '../world/world';

export const SAVE_FORMAT = 'kupkup';
export const SAVE_VERSION = 1;

export interface SavedPlayer {
  id: string;
  name: string;
  color: string;
  x: number; y: number; z: number;
  yaw: number; pitch: number;
  size: SizeMode;
  flying: boolean;
}

export interface SaveData {
  format: typeof SAVE_FORMAT;
  version: number;
  id: string;
  name: string;
  seed: string;
  created: number;
  updated: number;
  timeOfDay: number;
  player: SavedPlayer;
  hotbar: number[];
  /** chunkKey → flat [localIndex, packed, localIndex, packed, ...] */
  edits: Record<string, number[]>;
  /** Compact action log: [type, x, y, z, blockId, color, time, playerId] */
  log: [number, number, number, number, number, number, number, string][];
}

export interface WorldMeta {
  id: string;
  name: string;
  seed: string;
  created: number;
  updated: number;
  thumb?: string;
  blocksChanged: number;
}

const TYPES: ActionType[] = ['place', 'break', 'paint', 'set'];

export function serializeEdits(world: World): Record<string, number[]> {
  const out: Record<string, number[]> = {};
  for (const [key, e] of world.edits) {
    if (!e.size) continue;
    const arr: number[] = [];
    for (const [i, p] of e) arr.push(i, p);
    out[key] = arr;
  }
  return out;
}

export function applyEdits(world: World, edits: Record<string, number[]>) {
  world.edits.clear();
  for (const key of Object.keys(edits)) {
    const arr = edits[key];
    const m = new Map<number, number>();
    for (let i = 0; i + 1 < arr.length; i += 2) m.set(arr[i], arr[i + 1]);
    world.edits.set(key, m);
  }
  world.chunks.clear();
  world.rebuildIndexes();
}

export function compactLog(log: Action[]): SaveData['log'] {
  return log.map((a) => [TYPES.indexOf(a.type), a.pos[0], a.pos[1], a.pos[2], a.blockId, a.color ?? 0, a.time, a.playerId]);
}

export function expandLog(log: SaveData['log']): Action[] {
  return log.map((t, i) => ({
    id: 'l' + i,
    type: TYPES[t[0]] ?? 'place',
    pos: [t[1], t[2], t[3]],
    blockId: t[4],
    color: t[5],
    time: t[6],
    playerId: t[7],
  }));
}

export function countEdits(edits: Record<string, number[]>): number {
  let n = 0;
  for (const k in edits) n += edits[k].length / 2;
  return n;
}

export function validateSave(d: unknown): SaveData {
  const s = d as SaveData;
  if (!s || s.format !== SAVE_FORMAT || typeof s.seed !== 'string' || typeof s.edits !== 'object') {
    throw new Error('Bu dosya bir KüpKüp dünyası değil.');
  }
  if (s.version > SAVE_VERSION) throw new Error('Bu dünya daha yeni bir KüpKüp sürümüyle yapılmış.');
  if (!Array.isArray(s.log)) s.log = [];
  if (!Array.isArray(s.hotbar)) s.hotbar = [];
  return s;
}

// ---------- .kupkup file (gzip-compressed JSON) ----------

async function streamToBytes(stream: ReadableStream<Uint8Array>): Promise<Uint8Array> {
  const buf = await new Response(stream).arrayBuffer();
  return new Uint8Array(buf);
}

export async function compress(text: string): Promise<Uint8Array> {
  const bytes = new TextEncoder().encode(text);
  if (typeof CompressionStream === 'undefined') return bytes;
  const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'));
  return streamToBytes(stream as ReadableStream<Uint8Array>);
}

export async function decompress(bytes: Uint8Array): Promise<string> {
  const gz = bytes.length > 2 && bytes[0] === 0x1f && bytes[1] === 0x8b;
  if (!gz) return new TextDecoder().decode(bytes);
  if (typeof DecompressionStream === 'undefined') throw new Error('Bu tarayıcı sıkıştırılmış dosyaları açamıyor.');
  const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new TextDecoder().decode(await streamToBytes(stream as ReadableStream<Uint8Array>));
}

export async function exportWorldFile(data: SaveData): Promise<Uint8Array> {
  return compress(JSON.stringify(data));
}

export async function importWorldFile(bytes: Uint8Array): Promise<SaveData> {
  const text = await decompress(bytes);
  let json: unknown;
  try { json = JSON.parse(text); } catch { throw new Error('Dosya okunamadı.'); }
  return validateSave(json);
}

export function newWorldId(): string {
  return 'w_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}
