/**
 * Procedural 16×16 pixel-art textures with KüpKüp's own warm palette.
 * Produces raw RGBA data so it can also be used for icons and the logo.
 */
import { ALL_TILE_NAMES } from '../world/blocks';
import { mulberry32, hashString } from '../world/rng';

export const TILE = 16;
export const ATLAS_COLS = 8;

type RGB = [number, number, number];
const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

class Tile {
  data = new Uint8ClampedArray(TILE * TILE * 4);
  rnd: () => number;
  constructor(name: string) { this.rnd = mulberry32(hashString('tex:' + name)); }
  set(x: number, y: number, c: RGB, a = 255) {
    if (x < 0 || y < 0 || x >= TILE || y >= TILE) return;
    const i = (y * TILE + x) * 4;
    this.data[i] = c[0]; this.data[i + 1] = c[1]; this.data[i + 2] = c[2]; this.data[i + 3] = a;
  }
  get(x: number, y: number): RGB { const i = (y * TILE + x) * 4; return [this.data[i], this.data[i + 1], this.data[i + 2]]; }
  fill(c: RGB, a = 255) { for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) this.set(x, y, c, a); }
  /** Noisy fill picking from a palette with weights. */
  speckle(pal: string[], a = 255) {
    const cols = pal.map(hex);
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) this.set(x, y, cols[Math.floor(this.rnd() * cols.length)], a);
  }
  shade(x: number, y: number, f: number) {
    const c = this.get(x, y);
    this.set(x, y, [c[0] * f, c[1] * f, c[2] * f], this.data[(y * TILE + x) * 4 + 3]);
  }
  border(c: string, a = 255) {
    const col = hex(c);
    for (let i = 0; i < TILE; i++) { this.set(i, 0, col, a); this.set(i, 15, col, a); this.set(0, i, col, a); this.set(15, i, col, a); }
  }
}

function wool(t: Tile, base: string) {
  const c = hex(base);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
    const wave = ((x + y * 2) % 4 === 0 ? 0.88 : 1) * (0.94 + t.rnd() * 0.08);
    t.set(x, y, [c[0] * wave, c[1] * wave, c[2] * wave]);
  }
}

function portal(t: Tile, base: string) {
  const c = hex(base);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
    const dx = x - 7.5, dy = y - 7.5;
    const r = Math.sqrt(dx * dx + dy * dy);
    const ang = Math.atan2(dy, dx);
    const swirl = Math.sin(r * 1.1 - ang * 2) * 0.5 + 0.5;
    const f = 0.55 + swirl * 0.55;
    t.set(x, y, [Math.min(255, c[0] * f + 30), Math.min(255, c[1] * f + 30), Math.min(255, c[2] * f + 30)]);
  }
  t.border('#f6e7ff');
  for (let i = 1; i < 15; i++) { t.set(i, 1, [255, 255, 255], 255); }
}

function flower(t: Tile, petal: string, center: string) {
  t.fill([0, 0, 0], 0);
  const stem = hex('#3f9a3a');
  for (let y = 7; y < 16; y++) t.set(7, y, stem);
  t.set(6, 11, stem); t.set(5, 10, stem); t.set(8, 12, stem); t.set(9, 11, stem);
  const p = hex(petal), c = hex(center);
  for (const [dx, dy] of [[0, -2], [0, 2], [-2, 0], [2, 0], [-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1], [-1, 0], [1, 0]]) t.set(7 + dx, 5 + dy, p);
  t.set(7, 5, c);
}

const painters: Record<string, (t: Tile) => void> = {
  grass_top: (t) => t.speckle(['#6cc24a', '#7fd357', '#5eb63f', '#74c94f', '#8ad862']),
  grass_side: (t) => {
    t.speckle(['#9a6338', '#8b5a35', '#a56d40', '#7f512f']);
    const g = ['#6cc24a', '#7fd357', '#5eb63f'].map(hex);
    for (let x = 0; x < TILE; x++) {
      const d = 3 + Math.floor(t.rnd() * 3);
      for (let y = 0; y < d; y++) t.set(x, y, g[Math.floor(t.rnd() * 3)]);
    }
  },
  dirt: (t) => { t.speckle(['#9a6338', '#8b5a35', '#a56d40', '#7f512f', '#93603a']); for (let i = 0; i < 8; i++) t.set(Math.floor(t.rnd() * 16), Math.floor(t.rnd() * 16), hex('#b98a5b')); },
  stone: (t) => {
    t.speckle(['#8e8e96', '#9a9aa3', '#85858d', '#93939b']);
    for (let i = 0; i < 6; i++) { const x = Math.floor(t.rnd() * 14), y = Math.floor(t.rnd() * 16); t.set(x, y, hex('#74747c')); t.set(x + 1, y, hex('#74747c')); }
  },
  cobble: (t) => {
    t.speckle(['#7a7a80', '#85858c', '#6f6f76']);
    const dark = hex('#55555c'), light = hex('#a3a3aa');
    const rows = [0, 4, 9, 13];
    for (const y of rows) for (let x = 0; x < 16; x++) t.set(x, y, dark);
    for (let r = 0; r < rows.length; r++) {
      const off = (r * 5) % 7;
      for (let x = off; x < 16; x += 7) for (let y = rows[r] + 1; y < (rows[r + 1] ?? 16); y++) t.set(x, y, dark);
      for (let x = 0; x < 16; x++) if (t.rnd() < 0.3) t.set(x, rows[r] + 1, light);
    }
  },
  sand: (t) => t.speckle(['#f2d68a', '#f6de98', '#ead07f', '#f0d48a', '#e6c877']),
  log_side: (t) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const stripe = x % 4 === 0 ? 0.75 : x % 4 === 2 ? 0.9 : 1;
      const c = hex('#8a5a2b');
      t.set(x, y, [c[0] * stripe * (0.95 + t.rnd() * 0.1), c[1] * stripe, c[2] * stripe]);
    }
  },
  log_top: (t) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const r = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
      const ring = Math.floor(r) % 2 === 0;
      t.set(x, y, r > 6.6 ? hex('#7a4e24') : ring ? hex('#d9aa6a') : hex('#c4935a'));
    }
  },
  leaves: (t) => {
    const cols = ['#3f9e3a', '#4cae45', '#358a31', '#5bbd4f'].map(hex);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      if (t.rnd() < 0.13) t.set(x, y, [0, 0, 0], 0);
      else t.set(x, y, cols[Math.floor(t.rnd() * cols.length)]);
    }
  },
  planks: (t) => {
    const base = ['#c98d4c', '#d29a58', '#bf8443'].map(hex);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) t.set(x, y, base[Math.floor(t.rnd() * 3)]);
    const line = hex('#8f5c2c');
    for (const y of [3, 7, 11, 15]) for (let x = 0; x < 16; x++) t.set(x, y, line);
    for (let r = 0; r < 4; r++) { const x = (r * 6 + 3) % 16; for (let y = r * 4; y < r * 4 + 3; y++) t.set(x, y, line); }
  },
  glass: (t) => {
    t.fill(hex('#d6f3ff'), 50);
    t.border('#f4fdff', 230);
    for (let i = 3; i < 7; i++) t.set(i, 9 - i, hex('#ffffff'), 200);
    for (let i = 9; i < 12; i++) t.set(i, 18 - i, hex('#ffffff'), 170);
  },
  brick: (t) => {
    t.speckle(['#c0503c', '#b84a37', '#c95b45']);
    const mortar = hex('#e7d9c4');
    for (let y = 0; y < 16; y += 4) for (let x = 0; x < 16; x++) t.set(x, y, mortar);
    for (let r = 0; r < 4; r++) { const off = r % 2 ? 4 : 0; for (let x = off; x < 16; x += 8) for (let y = r * 4; y < r * 4 + 4; y++) t.set(x, y, mortar); }
  },
  snow: (t) => t.speckle(['#f7fbff', '#eef5fd', '#ffffff', '#e6f0fb']),
  snow_side: (t) => {
    t.speckle(['#9a6338', '#8b5a35', '#a56d40']);
    const s = ['#f7fbff', '#eef5fd', '#ffffff'].map(hex);
    for (let x = 0; x < TILE; x++) { const d = 4 + Math.floor(t.rnd() * 3); for (let y = 0; y < d; y++) t.set(x, y, s[Math.floor(t.rnd() * 3)]); }
  },
  ice: (t) => {
    t.speckle(['#a9dcff', '#b8e3ff', '#9fd3fb'], 200);
    for (let i = 0; i < 3; i++) { let x = Math.floor(t.rnd() * 16), y = 0; while (y < 16) { t.set(x, y, hex('#e8f7ff'), 220); y++; x += t.rnd() < 0.5 ? 1 : -1; } }
  },
  water: (t) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const w = Math.sin((x + y * 0.5) * 0.8) * 0.5 + 0.5;
      t.set(x, y, [50 + w * 20, 130 + w * 25, 225 + w * 20], 175);
    }
  },
  gold: (t) => {
    t.speckle(['#ffcf3a', '#ffd84f', '#f5c22a', '#ffe27a']);
    t.border('#d99a12');
    for (let i = 2; i < 6; i++) t.set(i, 2, hex('#fff6c2'));
    t.set(2, 3, hex('#fff6c2')); t.set(2, 4, hex('#fff6c2'));
  },
  flower_red: (t) => flower(t, '#ff4040', '#2b1a12'),
  flower_yellow: (t) => flower(t, '#fffbe8', '#ffc61a'),
  tall_grass: (t) => {
    t.fill([0, 0, 0], 0);
    const g = ['#69b84a', '#5aa73f', '#7cc95a'].map(hex);
    for (let k = 0; k < 7; k++) {
      let x = 2 + Math.floor(t.rnd() * 12);
      const h = 6 + Math.floor(t.rnd() * 9);
      for (let y = 15; y > 15 - h; y--) { t.set(x, y, g[k % 3]); if (t.rnd() < 0.25) x += t.rnd() < 0.5 ? 1 : -1; }
    }
  },
  cactus_side: (t) => {
    t.speckle(['#3f9a4a', '#46a852', '#378a41']);
    for (const x of [0, 15]) for (let y = 0; y < 16; y++) t.set(x, y, hex('#2a6e33'));
    for (let i = 0; i < 6; i++) t.set(2 + Math.floor(t.rnd() * 12), Math.floor(t.rnd() * 16), hex('#f4f1c8'));
  },
  cactus_top: (t) => { t.speckle(['#4caf55', '#56b95f']); t.border('#2a6e33'); t.set(7, 7, hex('#ff7aa8')); t.set(8, 8, hex('#ff7aa8')); t.set(7, 8, hex('#ffd1e1')); },
  balloon_side: (t) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const stripe = Math.floor((x + 1) / 4) % 2 === 0;
      t.set(x, y, stripe ? hex('#ff6fa8') : hex('#ffd1e3'));
    }
    for (let y = 2; y < 6; y++) t.set(3, y, hex('#ffffff'));
    t.border('#e0457f');
  },
  balloon_top: (t) => { t.fill(hex('#ff6fa8')); t.border('#e0457f'); t.set(4, 4, hex('#ffffff')); t.set(5, 4, hex('#ffffff')); t.set(4, 5, hex('#ffffff')); },
  mushroom_top: (t) => {
    t.fill(hex('#ff4f6d'));
    for (const [x, y] of [[3, 3], [10, 2], [6, 8], [12, 10], [2, 12], [9, 13]]) for (let dx = 0; dx < 2; dx++) for (let dy = 0; dy < 2; dy++) t.set(x + dx, y + dy, hex('#fff4e8'));
  },
  mushroom_side: (t) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) t.set(x, y, y < 7 ? hex('#ff4f6d') : hex('#f6e3c8'));
    for (const [x, y] of [[2, 2], [9, 1], [12, 4], [5, 4]]) { t.set(x, y, hex('#fff4e8')); t.set(x + 1, y, hex('#fff4e8')); }
    // little smiley face on the stem
    t.set(5, 10, hex('#3a2a22')); t.set(10, 10, hex('#3a2a22'));
    for (let x = 6; x <= 9; x++) t.set(x, 13, hex('#3a2a22'));
    t.set(5, 12, hex('#3a2a22')); t.set(10, 12, hex('#3a2a22'));
  },
  mushroom_bottom: (t) => t.speckle(['#f6e3c8', '#efd8ba']),
  portal_purple: (t) => portal(t, '#a45bff'),
  portal_orange: (t) => portal(t, '#ff9a2e'),
  portal_blue: (t) => portal(t, '#3db2ff'),
  portal_green: (t) => portal(t, '#4fe07a'),
  glow: (t) => {
    t.speckle(['#ffe9a8', '#fff1c4', '#ffdf85']);
    for (let i = 0; i < 10; i++) t.set(Math.floor(t.rnd() * 16), Math.floor(t.rnd() * 16), hex('#ffffff'));
    t.border('#f2c14e');
  },
  bedrock: (t) => t.speckle(['#3b3b44', '#2e2e36', '#4a4a54', '#25252c']),
};
for (const [k, c] of Object.entries({ wool_red: '#e8434a', wool_orange: '#f28b30', wool_yellow: '#f7d44a', wool_green: '#5cc25a', wool_blue: '#3f7fe0', wool_purple: '#9257d6', wool_pink: '#f27cb4', wool_white: '#f3f0ea' })) {
  painters[k] = (t) => wool(t, c);
}

export interface Atlas {
  width: number;
  height: number;
  data: Uint8ClampedArray;
  /** tile name → index */
  index: Map<string, number>;
}

let cached: Atlas | null = null;

export function buildAtlas(): Atlas {
  if (cached) return cached;
  const names = ALL_TILE_NAMES;
  const rows = Math.ceil(names.length / ATLAS_COLS);
  const width = ATLAS_COLS * TILE, height = rows * TILE;
  const data = new Uint8ClampedArray(width * height * 4);
  const index = new Map<string, number>();
  names.forEach((name, i) => {
    const t = new Tile(name);
    (painters[name] ?? ((tt: Tile) => tt.speckle(['#ff00ff', '#000000'])))(t);
    index.set(name, i);
    const ox = (i % ATLAS_COLS) * TILE, oy = Math.floor(i / ATLAS_COLS) * TILE;
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
      const si = (y * TILE + x) * 4, di = ((oy + y) * width + ox + x) * 4;
      data[di] = t.data[si]; data[di + 1] = t.data[si + 1]; data[di + 2] = t.data[si + 2]; data[di + 3] = t.data[si + 3];
    }
  });
  cached = { width, height, data, index };
  return cached;
}

export function tileData(name: string): Uint8ClampedArray {
  const a = buildAtlas();
  const i = a.index.get(name) ?? 0;
  const ox = (i % ATLAS_COLS) * TILE, oy = Math.floor(i / ATLAS_COLS) * TILE;
  const out = new Uint8ClampedArray(TILE * TILE * 4);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
    const si = ((oy + y) * a.width + ox + x) * 4, di = (y * TILE + x) * 4;
    out[di] = a.data[si]; out[di + 1] = a.data[si + 1]; out[di + 2] = a.data[si + 2]; out[di + 3] = a.data[si + 3];
  }
  return out;
}
