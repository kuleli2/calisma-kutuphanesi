import { describe, expect, it } from 'vitest';
import { World } from '../src/world/world';
import { TerrainGenerator } from '../src/world/generator';
import { B } from '../src/world/blocks';
import { CHUNK_VOLUME, SEA_LEVEL } from '../src/world/constants';
import { raycast } from '../src/world/raycast';
import { stepBody, type Body } from '../src/world/physics';

function hashBytes(a: Uint8Array): number {
  let h = 2166136261;
  for (let i = 0; i < a.length; i++) h = Math.imul(h ^ a[i], 16777619);
  return h >>> 0;
}

describe('world generation', () => {
  it('is deterministic for the same seed', () => {
    const a = new TerrainGenerator('elma123');
    const b = new TerrainGenerator('elma123');
    for (const [cx, cz] of [[0, 0], [3, -2], [-7, 11], [40, 40]]) {
      expect(hashBytes(a.generateChunk(cx, cz))).toBe(hashBytes(b.generateChunk(cx, cz)));
    }
  });

  it('does not depend on generation order', () => {
    const a = new World('sira');
    const b = new World('sira');
    a.getChunk(0, 0); a.getChunk(1, 0);
    b.getChunk(1, 0); b.getChunk(0, 0);
    expect(hashBytes(a.getChunk(0, 0).blocks)).toBe(hashBytes(b.getChunk(0, 0).blocks));
    expect(hashBytes(a.getChunk(1, 0).blocks)).toBe(hashBytes(b.getChunk(1, 0).blocks));
  });

  it('produces different worlds for different seeds', () => {
    const a = new TerrainGenerator('bir').generateChunk(0, 0);
    const b = new TerrainGenerator('iki').generateChunk(0, 0);
    expect(hashBytes(a)).not.toBe(hashBytes(b));
  });

  it('fills chunks with a bedrock floor and sensible terrain', () => {
    const w = new World('test');
    const c = w.getChunk(0, 0);
    expect(c.blocks.length).toBe(CHUNK_VOLUME);
    for (let x = 0; x < 16; x++) for (let z = 0; z < 16; z++) expect(w.getBlock(x, 0, z)).toBe(B.Bedrock);
    const top = w.surfaceY(5, 5);
    expect(top).toBeGreaterThan(5);
  });

  it('finds a dry spawn point', () => {
    const g = new TerrainGenerator('spawn');
    const s = g.findSpawn();
    expect(s.y).toBeGreaterThan(SEA_LEVEL);
  });

  it('generates every biome somewhere', () => {
    const g = new TerrainGenerator('biyom');
    const seen = new Set<string>();
    for (let x = -3000; x <= 3000; x += 60) for (let z = -3000; z <= 3000; z += 60) seen.add(g.column(x, z).biome);
    for (const b of ['meadow', 'forest', 'desert', 'snowy', 'ocean']) expect(seen.has(b)).toBe(true);
  });
});

describe('raycast & physics', () => {
  it('hits the block in front of the ray', () => {
    const w = new World('ray');
    w.setBlock(10, 60, 0, B.Stone);
    const hit = raycast(w, 5.5, 60.5, 0.5, 1, 0, 0, 10);
    expect(hit && [hit.x, hit.y, hit.z, hit.nx]).toEqual([10, 60, 0, -1]);
  });

  it('lands on the ground and steps up one block', () => {
    const w = new World('fizik');
    const x = 3, z = 3;
    for (let dx = -2; dx <= 6; dx++) for (let dz = -2; dz <= 2; dz++) {
      for (let y = 50; y < 60; y++) w.setBlock(x + dx, y, z + dz, B.Air);
      w.setBlock(x + dx, 49, z + dz, B.Stone);
    }
    for (let dx = 2; dx <= 6; dx++) w.setBlock(x + dx, 50, z, B.Stone); // a one-block step up onto a ledge
    const b: Body = { x: x + 0.5, y: 55, z: z + 0.5, vx: 0, vy: 0, vz: 0, width: 0.6, height: 1.8, stepHeight: 1.01, onGround: false, inWater: false, flying: false };
    for (let i = 0; i < 120; i++) stepBody(w, b, { wishX: 0, wishZ: 0, jump: false, down: false, jumpVelocity: 8, flySpeed: 8 }, 1 / 60);
    expect(b.onGround).toBe(true);
    expect(b.y).toBeCloseTo(50, 3);
    for (let i = 0; i < 60; i++) stepBody(w, b, { wishX: 4, wishZ: 0, jump: false, down: false, jumpVelocity: 8, flySpeed: 8 }, 1 / 60);
    expect(b.y).toBeCloseTo(51, 2);
    expect(b.x).toBeGreaterThan(x + 2.5);
  });

  it('bouncy mushroom launches the player up', () => {
    const w = new World('mantar');
    for (let y = 50; y < 70; y++) w.setBlock(0, y, 0, B.Air);
    w.setBlock(0, 49, 0, B.Mushroom);
    const b: Body = { x: 0.5, y: 50.5, z: 0.5, vx: 0, vy: 0, vz: 0, width: 0.6, height: 1.8, stepHeight: 1, onGround: false, inWater: false, flying: false };
    let bounced = false, maxY = 0;
    for (let i = 0; i < 120; i++) {
      const ev = stepBody(w, b, { wishX: 0, wishZ: 0, jump: false, down: false, jumpVelocity: 8, flySpeed: 8 }, 1 / 60);
      bounced ||= ev.bounced;
      maxY = Math.max(maxY, b.y);
    }
    expect(bounced).toBe(true);
    expect(maxY).toBeGreaterThan(57);
  });
});
