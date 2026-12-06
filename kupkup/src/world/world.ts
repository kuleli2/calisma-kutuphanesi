/**
 * World state: chunks, player edits, special-block registries and floating balloons.
 * Pure logic — no Three.js. Renderers subscribe to change events.
 */
import { B, blockDef, isSolid } from './blocks';
import { CHUNK_SIZE, CHUNK_VOLUME, WORLD_HEIGHT, chunkKey, localIndex, toChunk, toLocal } from './constants';
import { TerrainGenerator } from './generator';

export interface Chunk {
  cx: number;
  cz: number;
  blocks: Uint8Array;
  paint: Uint8Array;
  /** Increments on every change; renderers compare it to know when to rebuild. */
  version: number;
}

export interface Floater {
  id: number;
  x: number;
  z: number;
  y: number;
  startY: number;
  targetY: number;
  blockId: number;
  paint: number;
  /** Id of the action that created it (the log entry is updated when it lands). */
  actionId?: string;
}

export type BlockChange = { x: number; y: number; z: number; id: number; prev: number };
type ChangeListener = (c: BlockChange) => void;

export const FLOAT_SPEED = 1.6; // blocks per second

export function posKey(x: number, y: number, z: number): string {
  return x + ',' + y + ',' + z;
}

export class World {
  readonly seed: string;
  readonly gen: TerrainGenerator;
  readonly chunks = new Map<string, Chunk>();
  /** Player edits by chunk: local index → packed (blockId | paint << 8). Source of truth for saves. */
  readonly edits = new Map<string, Map<number, number>>();
  /** Portal positions per portal block id. */
  readonly portals = new Map<number, Set<string>>();
  readonly floaters: Floater[] = [];
  private listeners = new Set<ChangeListener>();
  private nextFloaterId = 1;

  constructor(seed: string) {
    this.seed = seed;
    this.gen = new TerrainGenerator(seed);
  }

  onChange(cb: ChangeListener): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  hasChunk(cx: number, cz: number): boolean {
    return this.chunks.has(chunkKey(cx, cz));
  }

  getChunk(cx: number, cz: number): Chunk {
    const key = chunkKey(cx, cz);
    let c = this.chunks.get(key);
    if (!c) {
      const blocks = this.gen.generateChunk(cx, cz);
      const paint = new Uint8Array(CHUNK_VOLUME);
      const e = this.edits.get(key);
      if (e) for (const [i, packed] of e) { blocks[i] = packed & 0xff; paint[i] = packed >> 8; }
      c = { cx, cz, blocks, paint, version: 1 };
      this.chunks.set(key, c);
    }
    return c;
  }

  unloadChunk(cx: number, cz: number) {
    this.chunks.delete(chunkKey(cx, cz));
  }

  getBlock(x: number, y: number, z: number): number {
    if (y < 0) return B.Bedrock;
    if (y >= WORLD_HEIGHT) return B.Air;
    const c = this.getChunk(toChunk(x), toChunk(z));
    return c.blocks[localIndex(toLocal(x), y, toLocal(z))];
  }

  getPaint(x: number, y: number, z: number): number {
    if (y < 0 || y >= WORLD_HEIGHT) return 0;
    const c = this.getChunk(toChunk(x), toChunk(z));
    return c.paint[localIndex(toLocal(x), y, toLocal(z))];
  }

  /** Low level write. Records the edit and notifies listeners. Use applyAction() for gameplay changes. */
  setBlock(x: number, y: number, z: number, id: number, paint = 0) {
    if (y < 0 || y >= WORLD_HEIGHT) return;
    const cx = toChunk(x), cz = toChunk(z);
    const c = this.getChunk(cx, cz);
    const i = localIndex(toLocal(x), y, toLocal(z));
    const prev = c.blocks[i];
    if (prev === id && c.paint[i] === paint) return;
    c.blocks[i] = id;
    c.paint[i] = paint;
    c.version++;
    const key = chunkKey(cx, cz);
    let e = this.edits.get(key);
    if (!e) { e = new Map(); this.edits.set(key, e); }
    e.set(i, id | (paint << 8));
    if (blockDef(prev).portal) this.portals.get(prev)?.delete(posKey(x, y, z));
    if (blockDef(id).portal) {
      let set = this.portals.get(id);
      if (!set) { set = new Set(); this.portals.set(id, set); }
      set.add(posKey(x, y, z));
    }
    for (const l of this.listeners) l({ x, y, z, id, prev });
  }

  /** Rebuild portal registry from saved edits (after loading). */
  rebuildIndexes() {
    this.portals.clear();
    for (const [key, e] of this.edits) {
      const comma = key.indexOf(',');
      const cx = Number(key.slice(0, comma)), cz = Number(key.slice(comma + 1));
      for (const [i, packed] of e) {
        const id = packed & 0xff;
        if (!blockDef(id).portal) continue;
        const y = i % WORLD_HEIGHT;
        const lz = Math.floor(i / WORLD_HEIGHT) % CHUNK_SIZE;
        const lx = Math.floor(i / WORLD_HEIGHT / CHUNK_SIZE);
        let set = this.portals.get(id);
        if (!set) { set = new Set(); this.portals.set(id, set); }
        set.add(posKey(cx * CHUNK_SIZE + lx, y, cz * CHUNK_SIZE + lz));
      }
    }
  }

  isSolidAt(x: number, y: number, z: number): boolean {
    return isSolid(this.getBlock(x, y, z));
  }

  /** Highest non-air block in a column (or -1). */
  surfaceY(x: number, z: number): number {
    for (let y = WORLD_HEIGHT - 1; y >= 0; y--) {
      const id = this.getBlock(x, y, z);
      if (id !== B.Air && isSolid(id)) return y;
    }
    return -1;
  }

  // ---------- Floating balloons ----------

  /** Where a balloon placed at (x,y,z) comes to rest: just under the first obstacle above it. */
  balloonTarget(x: number, y: number, z: number): number {
    let t = y;
    while (t + 1 < WORLD_HEIGHT && this.getBlock(x, t + 1, z) === B.Air && !this.floaterAt(x, t + 1, z)) t++;
    return t;
  }

  floaterAt(x: number, y: number, z: number): Floater | undefined {
    return this.floaters.find((f) => f.x === x && f.z === z && Math.floor(f.y) <= y && f.targetY >= y && f.y > y - 1);
  }

  addFloater(x: number, y: number, z: number, targetY: number, blockId: number, paint: number): Floater {
    const f: Floater = { id: this.nextFloaterId++, x, z, y, startY: y, targetY, blockId, paint };
    this.floaters.push(f);
    return f;
  }

  removeFloaterAt(x: number, targetY: number, z: number): boolean {
    const i = this.floaters.findIndex((f) => f.x === x && f.z === z && f.targetY === targetY);
    if (i < 0) return false;
    this.floaters.splice(i, 1);
    return true;
  }

  /** Lands every balloon immediately (used before saving / time machine). */
  settleFloaters() {
    for (const f of this.floaters.splice(0)) this.setBlock(f.x, f.targetY, f.z, f.blockId, f.paint);
  }

  /**
   * Moves balloons up. `onMove` lets physics carry riders along.
   * Returns floaters that landed this tick.
   */
  tickFloaters(dt: number, onMove?: (f: Floater, dy: number) => void): Floater[] {
    const landed: Floater[] = [];
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i];
      // Something was built in the way: stop earlier.
      const nextCell = Math.floor(f.y) + 1;
      if (nextCell <= f.targetY && this.getBlock(f.x, nextCell, f.z) !== B.Air) f.targetY = Math.floor(f.y);
      const ny = Math.min(f.targetY, f.y + FLOAT_SPEED * dt);
      const dy = ny - f.y;
      f.y = ny;
      if (dy > 0 && onMove) onMove(f, dy);
      if (f.y >= f.targetY) {
        this.floaters.splice(i, 1);
        this.setBlock(f.x, f.targetY, f.z, f.blockId, f.paint);
        landed.push(f);
      }
    }
    return landed;
  }
}
