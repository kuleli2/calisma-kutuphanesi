/**
 * Streams chunks around a focus point: generates terrain (time-budgeted), sends
 * padded block data to mesh workers and turns results into Three.js meshes.
 */
import * as THREE from 'three';
import { CHUNK_SIZE as S, WORLD_HEIGHT as H, chunkKey, toChunk, toLocal } from '../world/constants';
import type { World } from '../world/world';
import { PAD, PADDED_VOLUME, FLOATS_PER_VERT, type ChunkMesh, type MeshArrays } from './mesher';
import { buildBlockTable, type BlockMaterials } from './blockMaterial';

interface ChunkView {
  key: string;
  cx: number;
  cz: number;
  group: THREE.Group;
  builtVersion: number;
  pendingVersion: number;
  dirty: boolean;
}

let sharedWorkers: Worker[] | null = null;

function getWorkers(): Worker[] {
  if (sharedWorkers) return sharedWorkers;
  const n = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1));
  const table = buildBlockTable();
  sharedWorkers = [];
  for (let i = 0; i < n; i++) {
    const w = new Worker(new URL('./mesh.worker.ts', import.meta.url), { type: 'module' });
    w.postMessage({ type: 'init', table });
    sharedWorkers.push(w);
  }
  return sharedWorkers;
}

export class ChunkRenderer {
  readonly root = new THREE.Group();
  private views = new Map<string, ChunkView>();
  private inFlight = new Map<string, number>();
  private workers: Worker[];
  private nextWorker = 0;
  private unsub: () => void;
  private handler: (e: MessageEvent) => void;
  private id = Math.random().toString(36).slice(2);
  viewDistance = 4;
  /** Chunks generated per frame are limited by this budget (ms). */
  genBudgetMs = 5;

  constructor(readonly world: World, private mats: BlockMaterials) {
    this.workers = getWorkers();
    this.handler = (e: MessageEvent) => this.onWorker(e.data);
    for (const w of this.workers) w.addEventListener('message', this.handler);
    this.unsub = world.onChange((c) => this.markDirty(c.x, c.z));
  }

  dispose() {
    this.unsub();
    for (const w of this.workers) w.removeEventListener('message', this.handler);
    for (const v of this.views.values()) this.disposeView(v);
    this.views.clear();
    this.root.removeFromParent();
  }

  private markDirty(x: number, z: number) {
    const cx = toChunk(x), cz = toChunk(z);
    const lx = toLocal(x), lz = toLocal(z);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      if (dx === -1 && lx !== 0) continue;
      if (dx === 1 && lx !== S - 1) continue;
      if (dz === -1 && lz !== 0) continue;
      if (dz === 1 && lz !== S - 1) continue;
      const v = this.views.get(chunkKey(cx + dx, cz + dz));
      if (v) v.dirty = true;
    }
  }

  get loadedCount() { return this.views.size; }
  get pendingCount() { return this.inFlight.size; }

  /** Call every frame with the camera / player position. */
  update(fx: number, fz: number) {
    const pcx = toChunk(fx), pcz = toChunk(fz);
    const r = this.viewDistance;
    const t0 = performance.now();
    const wanted: [number, number, number][] = [];
    for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
      const d2 = dx * dx + dz * dz;
      if (d2 > (r + 0.5) * (r + 0.5)) continue;
      wanted.push([pcx + dx, pcz + dz, d2]);
    }
    wanted.sort((a, b) => a[2] - b[2]);

    for (const [cx, cz] of wanted) {
      // Ensure the chunk and its neighbours exist (neighbours are needed for culling + AO).
      let ready = true;
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
        if (!this.world.hasChunk(cx + dx, cz + dz)) {
          if (performance.now() - t0 > this.genBudgetMs) { ready = false; continue; }
          this.world.getChunk(cx + dx, cz + dz);
        }
      }
      if (!ready) continue;
      const key = chunkKey(cx, cz);
      let v = this.views.get(key);
      if (!v) {
        v = { key, cx, cz, group: new THREE.Group(), builtVersion: -1, pendingVersion: -1, dirty: true };
        v.group.position.set(cx * S, 0, cz * S);
        this.root.add(v.group);
        this.views.set(key, v);
      }
      if (v.dirty && !this.inFlight.has(key) && this.inFlight.size < this.workers.length * 2) this.requestMesh(v);
    }

    // Unload far chunks
    const far = (r + 2) * (r + 2);
    for (const [key, v] of this.views) {
      const dx = v.cx - pcx, dz = v.cz - pcz;
      if (dx * dx + dz * dz > far) {
        this.disposeView(v);
        this.views.delete(key);
      }
    }
    const veryFar = (r + 4) * (r + 4);
    for (const c of this.world.chunks.values()) {
      const dx = c.cx - pcx, dz = c.cz - pcz;
      if (dx * dx + dz * dz > veryFar) this.world.unloadChunk(c.cx, c.cz);
    }
  }

  /** Rebuild every loaded chunk (after loading a save into this world, etc.). */
  invalidateAll() {
    for (const v of this.views.values()) v.dirty = true;
  }

  isReadyAround(x: number, z: number): boolean {
    const v = this.views.get(chunkKey(toChunk(x), toChunk(z)));
    return !!v && v.builtVersion >= 0;
  }

  private requestMesh(v: ChunkView) {
    const blocks = new Uint8Array(PADDED_VOLUME);
    const paint = new Uint8Array(PADDED_VOLUME);
    let version = 0;
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const c = this.world.getChunk(v.cx + dx, v.cz + dz);
      if (dx === 0 && dz === 0) version = c.version;
      const x0 = dx < 0 ? S - 1 : 0, x1 = dx < 0 ? S - 1 : dx > 0 ? 0 : S - 1;
      const z0 = dz < 0 ? S - 1 : 0, z1 = dz < 0 ? S - 1 : dz > 0 ? 0 : S - 1;
      for (let lx = x0; lx <= x1; lx++) for (let lz = z0; lz <= z1; lz++) {
        const px = lx + dx * S, pz = lz + dz * S; // in [-1, 16]
        const src = (lx * S + lz) * H;
        const dst = ((px + 1) * PAD + (pz + 1)) * H;
        blocks.set(c.blocks.subarray(src, src + H), dst);
        paint.set(c.paint.subarray(src, src + H), dst);
      }
    }
    v.dirty = false;
    v.pendingVersion = version;
    this.inFlight.set(v.key, version);
    const w = this.workers[this.nextWorker++ % this.workers.length];
    w.postMessage({ type: 'mesh', key: this.id + '|' + v.key, version, blocks, paint }, [blocks.buffer, paint.buffer]);
  }

  private onWorker(msg: { type: string; key: string; version: number; mesh: ChunkMesh }) {
    if (msg.type !== 'mesh') return;
    const bar = msg.key.indexOf('|');
    if (msg.key.slice(0, bar) !== this.id) return;
    const key = msg.key.slice(bar + 1);
    this.inFlight.delete(key);
    const v = this.views.get(key);
    if (!v) return;
    this.clearGroup(v);
    const solid = this.makeMesh(msg.mesh.solid, this.mats.solid);
    if (solid) v.group.add(solid);
    const tr = this.makeMesh(msg.mesh.transparent, this.mats.transparent);
    if (tr) { tr.renderOrder = 1; v.group.add(tr); }
    v.builtVersion = msg.version;
  }

  private makeMesh(m: MeshArrays, mat: THREE.Material): THREE.Mesh | null {
    if (!m.index.length) return null;
    const g = new THREE.BufferGeometry();
    const ib = new THREE.InterleavedBuffer(m.verts, FLOATS_PER_VERT);
    g.setAttribute('position', new THREE.InterleavedBufferAttribute(ib, 3, 0));
    g.setAttribute('uv', new THREE.InterleavedBufferAttribute(ib, 2, 3));
    g.setAttribute('aTile', new THREE.InterleavedBufferAttribute(ib, 1, 5));
    g.setAttribute('aLight', new THREE.InterleavedBufferAttribute(ib, 1, 6));
    g.setAttribute('aPaint', new THREE.BufferAttribute(m.paint, 4, true));
    g.setIndex(new THREE.BufferAttribute(m.index, 1));
    g.computeBoundingBox();
    g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, mat);
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    return mesh;
  }

  private clearGroup(v: ChunkView) {
    for (const c of [...v.group.children]) {
      (c as THREE.Mesh).geometry.dispose();
      v.group.remove(c);
    }
  }

  private disposeView(v: ChunkView) {
    this.clearGroup(v);
    v.group.removeFromParent();
    this.inFlight.delete(v.key);
  }
}
