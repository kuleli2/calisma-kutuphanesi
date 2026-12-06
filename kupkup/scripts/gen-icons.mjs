// Generates KüpKüp's PWA icons (PNG) purely in code — no image files, no dependencies.
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'icons');
mkdirSync(out, { recursive: true });

const CRC = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(size, rgba) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
function inPoly(x, y, p) {
  let inside = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, yi] = p[i], [xj, yj] = p[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Colour of the icon at normalised coords (0..1). */
function sample(u, v, maskable) {
  // background with rounded corners (non-maskable) or full bleed (maskable)
  const r = 0.22;
  if (!maskable) {
    const cx = Math.min(Math.max(u, r), 1 - r), cy = Math.min(Math.max(v, r), 1 - r);
    if ((u - cx) ** 2 + (v - cy) ** 2 > r * r) return null;
  }
  const sky = v < 0.5 ? hex('#8fd3ff') : hex('#7cc8f7');
  // cube geometry (scaled down for maskable safe zone)
  const s = maskable ? 0.62 : 0.78;
  const ox = 0.5, oy = 0.5;
  const P = (x, y) => [ox + (x - 0.5) * s, oy + (y - 0.5) * s];
  const top = [P(0.5, 0.06), P(0.94, 0.28), P(0.5, 0.5), P(0.06, 0.28)];
  const left = [P(0.06, 0.28), P(0.5, 0.5), P(0.5, 0.96), P(0.06, 0.74)];
  const right = [P(0.5, 0.5), P(0.94, 0.28), P(0.94, 0.74), P(0.5, 0.96)];
  if (inPoly(u, v, top)) {
    // grass pixels
    const gx = Math.floor(u * 24), gy = Math.floor(v * 24);
    return (gx * 7 + gy * 13) % 5 === 0 ? hex('#8ad862') : hex('#6cc24a');
  }
  if (inPoly(u, v, left)) {
    // face: eyes + smile on the left side
    const [ax, ay] = P(0.06, 0.28);
    const lu = (u - ax) / (0.44 * s); // 0..1 across
    const lv = (v - ay - (u - ax) * 0.5) / (0.46 * s); // 0..1 down
    const eye = (cx, cy) => (lu - cx) ** 2 + ((lv - cy) * 1.2) ** 2 < 0.008;
    if (eye(0.3, 0.38) || eye(0.7, 0.38)) return hex('#2b2d42');
    if (lv > 0.6 && lv < 0.68 && lu > 0.32 && lu < 0.68) return hex('#2b2d42');
    if (((lu - 0.15) ** 2 + (lv - 0.55) ** 2 < 0.006) || ((lu - 0.85) ** 2 + (lv - 0.55) ** 2 < 0.006)) return hex('#ffb3c6');
    return hex('#ff8c5a');
  }
  if (inPoly(u, v, right)) return hex('#e8584b');
  return sky;
}

function render(size, maskable) {
  const buf = Buffer.alloc(size * size * 4);
  const SS = 4;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let r = 0, g = 0, b = 0, a = 0;
    for (let sy = 0; sy < SS; sy++) for (let sx = 0; sx < SS; sx++) {
      const c = sample((x + (sx + 0.5) / SS) / size, (y + (sy + 0.5) / SS) / size, maskable);
      if (c) { r += c[0]; g += c[1]; b += c[2]; a++; }
    }
    const i = (y * size + x) * 4;
    const n = SS * SS;
    buf[i] = a ? r / a : 0; buf[i + 1] = a ? g / a : 0; buf[i + 2] = a ? b / a : 0; buf[i + 3] = (a / n) * 255;
  }
  return png(size, buf);
}

writeFileSync(join(out, 'icon-192.png'), render(192, false));
writeFileSync(join(out, 'icon-512.png'), render(512, false));
writeFileSync(join(out, 'maskable-192.png'), render(192, true));
writeFileSync(join(out, 'maskable-512.png'), render(512, true));
writeFileSync(join(out, 'apple-touch-icon.png'), render(180, true));
console.log('KüpKüp ikonları üretildi →', out);
