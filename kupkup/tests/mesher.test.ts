import { describe, expect, it } from 'vitest';
import { meshChunk, PADDED_VOLUME, PAD, type BlockTable } from '../src/render/mesher';
import { WORLD_HEIGHT as H } from '../src/world/constants';

function table(): BlockTable {
  const n = 4;
  return {
    tiles: new Int16Array(n * 3), render: new Uint8Array([0, 1, 1, 2]), pass: new Uint8Array([0, 0, 2, 1]),
    cullSame: new Uint8Array([0, 0, 1, 0]), emissive: new Uint8Array(n), occluder: new Uint8Array([0, 1, 0, 0]),
    water: 2, palette: new Uint8Array(16 * 3),
  };
}
const idx = (x: number, y: number, z: number) => ((x + 1) * PAD + (z + 1)) * H + y;

describe('mesher', () => {
  it('emits a single block as 6 quads', () => {
    const b = new Uint8Array(PADDED_VOLUME);
    b[idx(5, 10, 5)] = 1;
    const m = meshChunk(b, new Uint8Array(PADDED_VOLUME), table());
    expect(m.solid.index.length).toBe(6 * 6);
  });

  it('greedy-merges a flat floor into very few quads and hides inner faces', () => {
    const b = new Uint8Array(PADDED_VOLUME);
    for (let x = -1; x <= 16; x++) for (let z = -1; z <= 16; z++) b[idx(x, 0, z)] = 1;
    const m = meshChunk(b, new Uint8Array(PADDED_VOLUME), table());
    // only the top face (bottom of y=0 faces the void below the world → hidden)
    expect(m.solid.index.length / 6).toBeLessThanOrEqual(2);
  });
});
