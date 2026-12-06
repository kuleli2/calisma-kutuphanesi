/**
 * Deterministic terrain generator. Same seed ⇒ identical chunks on every device.
 * Only depends on simplex-noise and our own seeded PRNG (never Math.random).
 */
import { createNoise2D, type NoiseFunction2D } from 'simplex-noise';
import { B } from './blocks';
import { CHUNK_SIZE, CHUNK_VOLUME, SEA_LEVEL, WORLD_HEIGHT, localIndex } from './constants';
import { hash3, hashString, mulberry32 } from './rng';

export type Biome = 'meadow' | 'forest' | 'desert' | 'snowy' | 'beach' | 'ocean';

export const BIOME_NAMES: Record<Biome, string> = {
  meadow: 'Çayır',
  forest: 'Orman',
  desert: 'Çöl',
  snowy: 'Karlı Tepeler',
  beach: 'Deniz Kıyısı',
  ocean: 'Göl / Deniz',
};

export interface Column {
  height: number;
  biome: Biome;
}

function smoothstep(a: number, b: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

export class TerrainGenerator {
  readonly seed: string;
  readonly seedHash: number;
  private nCont: NoiseFunction2D;
  private nHill: NoiseFunction2D;
  private nDetail: NoiseFunction2D;
  private nTemp: NoiseFunction2D;
  private nMoist: NoiseFunction2D;

  constructor(seed: string) {
    this.seed = seed;
    this.seedHash = hashString(seed);
    const rnd = mulberry32(this.seedHash);
    this.nCont = createNoise2D(rnd);
    this.nHill = createNoise2D(rnd);
    this.nDetail = createNoise2D(rnd);
    this.nTemp = createNoise2D(rnd);
    this.nMoist = createNoise2D(rnd);
  }

  private fbm(n: NoiseFunction2D, x: number, z: number, oct: number): number {
    let sum = 0, amp = 1, freq = 1, norm = 0;
    for (let i = 0; i < oct; i++) {
      sum += n(x * freq, z * freq) * amp;
      norm += amp;
      amp *= 0.5;
      freq *= 2;
    }
    return sum / norm;
  }

  climate(x: number, z: number): { temp: number; moist: number } {
    return {
      temp: this.fbm(this.nTemp, x / 520, z / 520, 2),
      moist: this.fbm(this.nMoist, x / 430 + 100, z / 430 - 100, 2),
    };
  }

  column(x: number, z: number): Column {
    const { temp, moist } = this.climate(x, z);
    const cont = this.fbm(this.nCont, x / 380, z / 380, 3);
    const cold = smoothstep(-0.12, -0.45, temp);
    const dry = smoothstep(0.2, 0.45, temp) * smoothstep(0.05, -0.2, moist);
    const hillAmp = 7 + cold * 20 - dry * 4;
    const hills = (this.fbm(this.nHill, x / 95, z / 95, 3) + 0.25) * hillAmp;
    const detail = this.nDetail(x / 22, z / 22) * 1.6;
    let h = SEA_LEVEL + 3 + cont * 16 + (cont > -0.25 ? hills : hills * 0.4) + detail;
    h = Math.round(Math.max(4, Math.min(WORLD_HEIGHT - 12, h)));

    let biome: Biome;
    if (h < SEA_LEVEL) biome = cold > 0.5 ? 'snowy' : 'ocean';
    else if (cold > 0.5) biome = 'snowy';
    else if (dry > 0.5) biome = 'desert';
    else if (h <= SEA_LEVEL + 1) biome = 'beach';
    else if (moist > 0.12) biome = 'forest';
    else biome = 'meadow';
    return { height: h, biome };
  }

  /** Generate raw blocks for a chunk (before player edits are applied). */
  generateChunk(cx: number, cz: number): Uint8Array {
    const blocks = new Uint8Array(CHUNK_VOLUME);
    const x0 = cx * CHUNK_SIZE, z0 = cz * CHUNK_SIZE;
    const PAD = 3;
    const span = CHUNK_SIZE + PAD * 2;
    const cols: Column[] = new Array(span * span);
    for (let i = 0; i < span; i++) for (let j = 0; j < span; j++) cols[i * span + j] = this.column(x0 - PAD + i, z0 - PAD + j);
    const s = this.seedHash;

    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      for (let lz = 0; lz < CHUNK_SIZE; lz++) {
        const wx = x0 + lx, wz = z0 + lz;
        const { height: h, biome } = cols[(lx + PAD) * span + (lz + PAD)];
        const base = localIndex(lx, 0, lz);
        blocks[base] = B.Bedrock;
        const sandy = biome === 'desert' || biome === 'beach' || (biome === 'ocean' && h >= SEA_LEVEL - 5);
        for (let y = 1; y <= h; y++) {
          let id: number;
          const depth = h - y;
          if (depth > 3 + Math.floor(hash3(s, wx, 7, wz) * 2)) id = B.Stone;
          else if (sandy) id = depth > 2 && biome !== 'desert' ? B.Stone : B.Sand;
          else if (biome === 'ocean') id = depth === 0 ? B.Dirt : B.Dirt;
          else if (depth === 0) {
            if (biome === 'snowy') id = h > SEA_LEVEL + 22 ? B.Snow : h < SEA_LEVEL ? B.Dirt : B.SnowGrass;
            else id = h > SEA_LEVEL + 34 ? B.Stone : B.Grass;
          } else id = B.Dirt;
          blocks[base + y] = id;
        }
        for (let y = h + 1; y <= SEA_LEVEL; y++) {
          blocks[base + y] = biome === 'snowy' && y === SEA_LEVEL ? B.Ice : B.Water;
        }
        // Small decorations
        if (h >= SEA_LEVEL && h + 1 < WORLD_HEIGHT) {
          const r = hash3(s, wx, 1, wz);
          const top = blocks[base + h];
          if (top === B.Grass) {
            if (biome === 'meadow') {
              if (r < 0.035) blocks[base + h + 1] = r < 0.017 ? B.FlowerRed : B.FlowerYellow;
              else if (r < 0.12) blocks[base + h + 1] = B.TallGrass;
            } else if (biome === 'forest') {
              if (r < 0.06) blocks[base + h + 1] = B.TallGrass;
              else if (r < 0.07) blocks[base + h + 1] = B.FlowerRed;
            }
          } else if (top === B.Sand && biome === 'desert' && r < 0.006) {
            const ch = 1 + Math.floor(hash3(s, wx, 2, wz) * 3);
            for (let k = 1; k <= ch && h + k < WORLD_HEIGHT; k++) blocks[base + h + k] = B.Cactus;
          }
        }
      }
    }

    // Trees: scan padded area so trees crossing chunk borders are identical on both sides.
    for (let i = 0; i < span; i++) {
      for (let j = 0; j < span; j++) {
        const wx = x0 - PAD + i, wz = z0 - PAD + j;
        const { height: h, biome } = cols[i * span + j];
        if (h < SEA_LEVEL + 1 || h > WORLD_HEIGHT - 12) continue;
        const density = biome === 'forest' ? 0.045 : biome === 'meadow' ? 0.006 : biome === 'snowy' ? 0.012 : 0;
        if (density === 0 || hash3(s, wx, 3, wz) >= density) continue;
        if (biome === 'snowy' && h > SEA_LEVEL + 22) continue;
        // Avoid trees right next to each other: the column with the smallest hash wins in a 3x3.
        const myH = hash3(s, wx, 4, wz);
        let blocked = false;
        for (let dx = -1; dx <= 1 && !blocked; dx++) for (let dz = -1; dz <= 1; dz++) {
          if (!dx && !dz) continue;
          const ii = i + dx, jj = j + dz;
          if (ii < 0 || jj < 0 || ii >= span || jj >= span) continue;
          if (hash3(s, wx + dx, 3, wz + dz) < density && hash3(s, wx + dx, 4, wz + dz) < myH) { blocked = true; break; }
        }
        if (blocked) continue;
        const trunk = 4 + Math.floor(hash3(s, wx, 5, wz) * 3);
        this.placeTree(blocks, x0, z0, wx, h + 1, wz, trunk, biome === 'snowy');
      }
    }
    return blocks;
  }

  private placeTree(blocks: Uint8Array, x0: number, z0: number, wx: number, y0: number, wz: number, trunk: number, pine: boolean) {
    const set = (x: number, y: number, z: number, id: number, force: boolean) => {
      const lx = x - x0, lz = z - z0;
      if (lx < 0 || lz < 0 || lx >= CHUNK_SIZE || lz >= CHUNK_SIZE || y < 1 || y >= WORLD_HEIGHT) return;
      const i = localIndex(lx, y, lz);
      const cur = blocks[i];
      if (force ? cur !== B.Log : cur === B.Air || cur === B.TallGrass || cur === B.FlowerRed || cur === B.FlowerYellow) {
        blocks[i] = id;
      }
    };
    const top = y0 + trunk;
    if (pine) {
      for (let y = y0 + 2; y <= top + 1; y++) {
        const r = Math.max(0, Math.min(2, Math.floor((top + 1 - y) / 2)));
        for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
          if (r > 0 && Math.abs(dx) === r && Math.abs(dz) === r) continue;
          set(wx + dx, y, wz + dz, B.Leaves, false);
        }
      }
      set(wx, top + 2, wz, B.Leaves, false);
    } else {
      for (let y = top - 2; y <= top + 1; y++) {
        const r = y >= top ? 1 : 2;
        for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
          const corner = Math.abs(dx) === r && Math.abs(dz) === r;
          if (corner && (y === top + 1 || hash3(this.seedHash, wx + dx, y, wz + dz) < 0.5)) continue;
          set(wx + dx, y, wz + dz, B.Leaves, false);
        }
      }
    }
    for (let y = y0; y < top; y++) set(wx, y, wz, B.Log, true);
  }

  /** Find a dry spawn point near the origin. */
  findSpawn(): { x: number; y: number; z: number } {
    // Prefer open meadows (few trees), then any dry land.
    for (let r = 0; r < 600; r += 8) {
      const steps = Math.max(1, r);
      for (let k = 0; k < steps; k += 2) {
        const a = (k / steps) * Math.PI * 2;
        const x = Math.round(Math.cos(a) * r), z = Math.round(Math.sin(a) * r);
        const c = this.column(x, z);
        if (c.biome === 'meadow' && c.height < SEA_LEVEL + 16 && hash3(this.seedHash, x, 3, z) > 0.05) return { x: x + 0.5, y: c.height + 1, z: z + 0.5 };
      }
    }
    for (let r = 0; r < 400; r += 4) {
      const steps = Math.max(1, r);
      for (let k = 0; k < steps; k++) {
        const a = (k / steps) * Math.PI * 2;
        const x = Math.round(Math.cos(a) * r), z = Math.round(Math.sin(a) * r);
        const c = this.column(x, z);
        if (c.height > SEA_LEVEL + 1 && c.height < SEA_LEVEL + 20) return { x: x + 0.5, y: c.height + 1, z: z + 0.5 };
      }
    }
    return { x: 0.5, y: WORLD_HEIGHT - 10, z: 0.5 };
  }
}
