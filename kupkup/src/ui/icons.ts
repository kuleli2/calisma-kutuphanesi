/** Isometric block icons generated from the procedural textures. */
import { blockDef } from '../world/blocks';
import { TILE, tileData } from '../render/textures';

const cache = new Map<number, string>();
const tileCanvas = new Map<string, HTMLCanvasElement>();

function tileImg(name: string): HTMLCanvasElement {
  let c = tileCanvas.get(name);
  if (!c) {
    c = document.createElement('canvas');
    c.width = c.height = TILE;
    c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(tileData(name)), TILE, TILE), 0, 0);
    tileCanvas.set(name, c);
  }
  return c;
}

export function blockIcon(id: number, size = 64): string {
  const cached = cache.get(id * 1000 + size);
  if (cached) return cached;
  const d = blockDef(id);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  if (d.render === 'cross') {
    ctx.drawImage(tileImg(d.tiles[2]), size * 0.1, size * 0.1, size * 0.8, size * 0.8);
  } else {
    const s = size / 2 / TILE * 0.95; // scale of one texel
    const cx = size / 2, top = size * 0.02;
    const w = TILE * s;
    // top face
    ctx.setTransform(s, s * 0.5, -s, s * 0.5, cx, top);
    ctx.drawImage(tileImg(d.tiles[0]), 0, 0);
    // left face
    ctx.setTransform(s, s * 0.5, 0, s, cx - w, top + w * 0.5);
    ctx.drawImage(tileImg(d.tiles[2]), 0, 0);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(0, 0, TILE, TILE);
    // right face
    ctx.setTransform(s, -s * 0.5, 0, s, cx, top + w);
    ctx.drawImage(tileImg(d.tiles[2]), 0, 0);
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.fillRect(0, 0, TILE, TILE);
  }
  const url = c.toDataURL();
  cache.set(id * 1000 + size, url);
  return url;
}
