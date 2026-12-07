// Generates Kelime Kutusu PWA icons (PNG) purely in code — no image files, no dependencies.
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
const inRect = (u, v, x0, y0, x1, y1) => u >= x0 && u <= x1 && v >= y0 && v <= y1;

/** Sandık ikonu: mor arka plan, kahverengi sandık, altın şerit ve kilit, uçuşan kartlar. */
function sample(u, v, maskable) {
  const r = 0.22;
  if (!maskable) {
    const cx = Math.min(Math.max(u, r), 1 - r), cy = Math.min(Math.max(v, r), 1 - r);
    if ((u - cx) ** 2 + (v - cy) ** 2 > r * r) return null;
  }
  const s = maskable ? 0.72 : 0.86;
  const x = (u - 0.5) / s + 0.5, y = (v - 0.5) / s + 0.5;
  // uçuşan kartlar
  if (inRect(x, y, 0.2, 0.08, 0.38, 0.3)) return inRect(x, y, 0.22, 0.1, 0.36, 0.28) ? hex('#ffffff') : hex('#2f80ed');
  if (inRect(x, y, 0.6, 0.06, 0.78, 0.28)) return inRect(x, y, 0.62, 0.08, 0.76, 0.26) ? hex('#ffffff') : hex('#eb5757');
  if (inRect(x, y, 0.41, 0.14, 0.57, 0.33)) return inRect(x, y, 0.43, 0.16, 0.55, 0.31) ? hex('#ffd84d') : hex('#27ae60');
  // kapak (yarım elips)
  const lidC = 0.46;
  if (y < lidC && y > 0.34 && ((x - 0.5) / 0.36) ** 2 + ((y - lidC) / 0.13) ** 2 < 1) {
    return Math.abs(x - 0.5) < 0.05 ? hex('#f2c94c') : hex('#a0522d');
  }
  // gövde
  if (inRect(x, y, 0.14, 0.46, 0.86, 0.86)) {
    if (inRect(x, y, 0.44, 0.52, 0.56, 0.66)) return hex('#f2c94c'); // kilit
    if (Math.abs(x - 0.5) < 0.05) return hex('#e0b03c');
    if (inRect(x, y, 0.14, 0.46, 0.86, 0.5)) return hex('#6b3410');
    return hex('#8b4513');
  }
  return v < 0.5 ? hex('#8e7cf0') : hex('#7b68ee');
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
    buf[i] = a ? r / a : 0; buf[i + 1] = a ? g / a : 0; buf[i + 2] = a ? b / a : 0; buf[i + 3] = (a / (SS * SS)) * 255;
  }
  return png(size, buf);
}

writeFileSync(join(out, 'icon-192.png'), render(192, false));
writeFileSync(join(out, 'icon-512.png'), render(512, false));
writeFileSync(join(out, 'maskable-192.png'), render(192, true));
writeFileSync(join(out, 'maskable-512.png'), render(512, true));
writeFileSync(join(out, 'apple-touch-icon.png'), render(180, true));
console.log('Kelime Kutusu ikonları üretildi →', out);
