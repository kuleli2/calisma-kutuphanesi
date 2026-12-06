/**
 * Chunk mesher (runs inside a Web Worker). Pure TypeScript, no Three.js.
 * - Only visible faces are emitted (face culling).
 * - Coplanar faces with identical texture/paint/AO are merged (greedy meshing);
 *   the shader repeats the atlas tile across merged quads.
 * - Per-vertex ambient occlusion and directional face shading.
 */
import { CHUNK_SIZE as S, WORLD_HEIGHT as H } from '../world/constants';

export const PAD = S + 2;
export const PADDED_VOLUME = PAD * PAD * H;

/** Static per-block info sent to the worker once. */
export interface BlockTable {
  /** [top, bottom, side] tile index per block id. */
  tiles: Int16Array; // length = count*3
  /** 0 none, 1 cube, 2 cross */
  render: Uint8Array;
  /** 0 opaque, 1 cutout, 2 transparent */
  pass: Uint8Array;
  cullSame: Uint8Array;
  emissive: Uint8Array;
  occluder: Uint8Array;
  water: number;
  /** paint palette as rgb triplets (index 0 unused) */
  palette: Uint8Array;
}

export interface MeshArrays {
  /** x,y,z,u,v,tile,light per vertex */
  verts: Float32Array;
  paint: Uint8Array;
  index: Uint32Array;
}

export interface ChunkMesh {
  solid: MeshArrays;
  transparent: MeshArrays;
}

export const FLOATS_PER_VERT = 7;

class Builder {
  verts = new Float32Array(4096 * FLOATS_PER_VERT);
  paint = new Uint8Array(4096 * 4);
  index = new Uint32Array(4096 * 1.5);
  nv = 0;
  ni = 0;
  private grow() {
    const v = new Float32Array(this.verts.length * 2); v.set(this.verts); this.verts = v;
    const p = new Uint8Array(this.paint.length * 2); p.set(this.paint); this.paint = p;
    const i = new Uint32Array(this.index.length * 2); i.set(this.index); this.index = i;
  }
  vert(x: number, y: number, z: number, u: number, v: number, tile: number, light: number, pr: number, pg: number, pb: number, pa: number) {
    if ((this.nv + 1) * FLOATS_PER_VERT > this.verts.length || this.ni + 6 > this.index.length) this.grow();
    const o = this.nv * FLOATS_PER_VERT;
    const a = this.verts;
    a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = u; a[o + 4] = v; a[o + 5] = tile; a[o + 6] = light;
    const po = this.nv * 4;
    this.paint[po] = pr; this.paint[po + 1] = pg; this.paint[po + 2] = pb; this.paint[po + 3] = pa;
    return this.nv++;
  }
  quad(a: number, b: number, c: number, d: number, flip: boolean) {
    if (this.ni + 6 > this.index.length) this.grow();
    const I = this.index;
    if (flip) { I[this.ni++] = b; I[this.ni++] = c; I[this.ni++] = d; I[this.ni++] = b; I[this.ni++] = d; I[this.ni++] = a; }
    else { I[this.ni++] = a; I[this.ni++] = b; I[this.ni++] = c; I[this.ni++] = a; I[this.ni++] = c; I[this.ni++] = d; }
  }
  finish(): MeshArrays {
    return {
      verts: this.verts.slice(0, this.nv * FLOATS_PER_VERT),
      paint: this.paint.slice(0, this.nv * 4),
      index: this.index.slice(0, this.ni),
    };
  }
}

const FACE_SHADE = [0.8, 0.8, 1.0, 0.55, 0.7, 0.7]; // +x,-x,+y,-y,+z,-z
const AO_LEVEL = [0.5, 0.68, 0.84, 1.0];

/**
 * blocks/paint: padded arrays (PAD×PAD×H), index ((x+1)*PAD + (z+1))*H + y for x,z in [-1,16].
 */
export function meshChunk(blocks: Uint8Array, paint: Uint8Array, T: BlockTable): ChunkMesh {
  const solid = new Builder();
  const trans = new Builder();
  const idx = (x: number, y: number, z: number) => ((x + 1) * PAD + (z + 1)) * H + y;
  const get = (x: number, y: number, z: number) => (y < 0 ? 255 : y >= H ? 0 : blocks[idx(x, y, z)]);
  const occ = (x: number, y: number, z: number) => {
    if (y < 0) return 1;
    if (y >= H) return 0;
    return T.occluder[blocks[idx(x, y, z)]];
  };

  const dims = [S, H, S];
  const pos = [0, 0, 0];
  const nb = [0, 0, 0];
  const maxMask = H * S;
  const mask = new Float64Array(maxMask);

  for (let a = 0; a < 3; a++) {
    const b = (a + 1) % 3, c = (a + 2) % 3;
    const db = dims[b], dc = dims[c];
    for (let dir = -1; dir <= 1; dir += 2) {
      const faceIdx = a * 2 + (dir > 0 ? 0 : 1);
      const tileSlot = a === 1 ? (dir > 0 ? 0 : 1) : 2;
      for (let s = 0; s < dims[a]; s++) {
        // Build mask for this slice
        let n = 0;
        for (let j = 0; j < dc; j++) {
          for (let i = 0; i < db; i++, n++) {
            pos[a] = s; pos[b] = i; pos[c] = j;
            const id = get(pos[0], pos[1], pos[2]);
            mask[n] = 0;
            if (id === 0 || id === 255 || T.render[id] !== 1) continue;
            nb[0] = pos[0]; nb[1] = pos[1]; nb[2] = pos[2];
            nb[a] += dir;
            const nid = get(nb[0], nb[1], nb[2]);
            if (nid === 255) continue;
            if (nid !== 0) {
              if (T.occluder[nid]) continue;
              if (nid === id && T.cullSame[id]) continue;
              if (T.pass[id] === 2 && T.render[nid] === 1 && T.pass[nid] === 2 && id !== T.water && nid !== T.water) continue;
              if (id === T.water && T.render[nid] === 1 && nid !== T.water && T.pass[nid] === 2) continue;
            }
            const tile = T.tiles[id * 3 + tileSlot];
            const p = paint[idx(pos[0], pos[1], pos[2])] & 31;
            const emis = T.emissive[id];
            let ao = 255; // 4 corners × 2 bits, all fully lit
            if (!emis) {
              ao = 0;
              const L = [nb[0], nb[1], nb[2]];
              const corner = (sb: number, sc: number) => {
                const p1 = [L[0], L[1], L[2]]; p1[b] += sb;
                const p2 = [L[0], L[1], L[2]]; p2[c] += sc;
                const p3 = [L[0], L[1], L[2]]; p3[b] += sb; p3[c] += sc;
                const s1 = occ(p1[0], p1[1], p1[2]), s2 = occ(p2[0], p2[1], p2[2]);
                if (s1 && s2) return 0;
                return 3 - (s1 + s2 + occ(p3[0], p3[1], p3[2]));
              };
              ao = corner(-1, -1) | (corner(1, -1) << 2) | (corner(1, 1) << 4) | (corner(-1, 1) << 6);
            }
            const tr = T.pass[id] === 2 ? 1 : 0;
            const waterTop = id === T.water && a === 1 && dir > 0 && nid !== T.water ? 1 : 0;
            mask[n] = 1 + tile + 512 * (p + 32 * (ao + 256 * (emis + 2 * (tr + 2 * waterTop))));
          }
        }
        // Greedy merge
        n = 0;
        for (let j = 0; j < dc; j++) {
          for (let i = 0; i < db;) {
            const key = mask[n];
            if (!key) { i++; n++; continue; }
            let w = 1;
            while (i + w < db && mask[n + w] === key) w++;
            let h = 1;
            outer: while (j + h < dc) {
              for (let k = 0; k < w; k++) if (mask[n + k + h * db] !== key) break outer;
              h++;
            }
            for (let hh = 0; hh < h; hh++) for (let k = 0; k < w; k++) mask[n + k + hh * db] = 0;
            emitQuad(key, a, b, c, dir, s, i, j, w, h, faceIdx);
            i += w; n += w;
          }
        }
      }
    }
  }

  function emitQuad(key: number, a: number, b: number, c: number, dir: number, s: number, i: number, j: number, w: number, h: number, faceIdx: number) {
    let k = key - 1;
    const tile = k % 512; k = Math.floor(k / 512);
    const p = k % 32; k = Math.floor(k / 32);
    const ao = k % 256; k = Math.floor(k / 256);
    const emis = k % 2; k = Math.floor(k / 2);
    const tr = k % 2; k = Math.floor(k / 2);
    const waterTop = k % 2;
    const bld = tr ? trans : solid;
    const pr = p ? T.palette[p * 3] : 255, pg = p ? T.palette[p * 3 + 1] : 255, pb = p ? T.palette[p * 3 + 2] : 255, pa = p ? 255 : 0;
    const plane = s + (dir > 0 ? 1 : 0) - (waterTop ? 0.12 : 0);
    const corners: [number, number][] = [[i, j], [i + w, j], [i + w, j + h], [i, j + h]];
    const ids: number[] = [];
    const aos: number[] = [];
    const shade = FACE_SHADE[faceIdx];
    for (let q = 0; q < 4; q++) {
      const v = [0, 0, 0];
      v[a] = plane; v[b] = corners[q][0]; v[c] = corners[q][1];
      const aoV = (ao >> (q * 2)) & 3;
      aos.push(aoV);
      const light = (emis ? 10 : 0) + (emis ? 1 : shade * AO_LEVEL[aoV]);
      let u: number, vv: number;
      if (a === 1) { u = v[0]; vv = v[2]; } else if (a === 0) { u = v[2] * -dir; vv = v[1]; } else { u = v[0] * dir; vv = v[1]; }
      ids.push(bld.vert(v[0], v[1], v[2], u, vv, tile, light, pr, pg, pb, pa));
    }
    const flip = aos[0] + aos[2] < aos[1] + aos[3];
    if (dir > 0) bld.quad(ids[0], ids[1], ids[2], ids[3], flip);
    else bld.quad(ids[3], ids[2], ids[1], ids[0], !flip);
  }

  // Cross-shaped plants (flowers, grass)
  for (let x = 0; x < S; x++) for (let z = 0; z < S; z++) for (let y = 0; y < H; y++) {
    const id = blocks[idx(x, y, z)];
    if (!id || T.render[id] !== 2) continue;
    const tile = T.tiles[id * 3 + 2];
    const pi = paint[idx(x, y, z)] & 31;
    const pr = pi ? T.palette[pi * 3] : 255, pg = pi ? T.palette[pi * 3 + 1] : 255, pb = pi ? T.palette[pi * 3 + 2] : 255, pa = pi ? 255 : 0;
    const l = 0.9;
    for (const [x1, z1, x2, z2] of [[0.15, 0.15, 0.85, 0.85], [0.15, 0.85, 0.85, 0.15]]) {
      const v0 = solid.vert(x + x1, y, z + z1, 0.001, 0.001, tile, l, pr, pg, pb, pa);
      const v1 = solid.vert(x + x2, y, z + z2, 0.999, 0.001, tile, l, pr, pg, pb, pa);
      const v2 = solid.vert(x + x2, y + 0.95, z + z2, 0.999, 0.95, tile, l, pr, pg, pb, pa);
      const v3 = solid.vert(x + x1, y + 0.95, z + z1, 0.001, 0.95, tile, l, pr, pg, pb, pa);
      solid.quad(v0, v1, v2, v3, false);
      solid.quad(v3, v2, v1, v0, false);
    }
  }
  return { solid: solid.finish(), transparent: trans.finish() };
}
