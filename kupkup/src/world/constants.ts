/** World dimensions and shared constants. Pure data, no rendering deps. */
export const CHUNK_SIZE = 16;
export const WORLD_HEIGHT = 96;
export const SEA_LEVEL = 30;
export const CHUNK_VOLUME = CHUNK_SIZE * CHUNK_SIZE * WORLD_HEIGHT;

/** Index of a local block inside a chunk array. Layout: y-major columns (x, z, y). */
export function localIndex(lx: number, y: number, lz: number): number {
  return (lx * CHUNK_SIZE + lz) * WORLD_HEIGHT + y;
}

export function chunkKey(cx: number, cz: number): string {
  return cx + ',' + cz;
}

export function parseChunkKey(key: string): [number, number] {
  const i = key.indexOf(',');
  return [Number(key.slice(0, i)), Number(key.slice(i + 1))];
}

export function toChunk(v: number): number {
  return Math.floor(v / CHUNK_SIZE);
}

export function toLocal(v: number): number {
  return ((v % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
}

/** 16-colour paint palette (index 0 = no paint). Shared by paint brush and UI. */
export const PAINT_PALETTE: readonly string[] = [
  '',
  '#ff4d4d', '#ff8c2e', '#ffd23f', '#a8e05f',
  '#3cc46a', '#2ec4b6', '#4cc9f0', '#3a86ff',
  '#6a4cff', '#b15cff', '#ff5fa2', '#ffb3c6',
  '#8d5a3b', '#f4f1e8', '#8a8f98', '#2b2d42',
];
export const PAINT_NAMES: readonly string[] = [
  'Yok', 'Kırmızı', 'Turuncu', 'Sarı', 'Fıstık', 'Yeşil', 'Turkuaz', 'Gök', 'Mavi',
  'Lacivert', 'Mor', 'Pembe', 'Toz Pembe', 'Kahve', 'Krem', 'Gri', 'Gece',
];
