// Deneme fotoğraflarına odak bilgisi ekler (yalnız geliştirme ve sınama için).
export function exifYaz(jpeg, { f35, en, boy, tarih }) {
  const t = new Uint8Array(26 + 2 + 4 * 12 + 4 + 20), d = new DataView(t.buffer), al = [[0x9003, 2, 20, 80], [0xA002, 4, 1, en], [0xA003, 4, 1, boy], [0xA405, 3, 1, f35]];
  d.setUint16(0, 0x4949); d.setUint16(2, 42, true); d.setUint32(4, 8, true); d.setUint16(8, 1, true); d.setUint16(10, 0x8769, true); d.setUint16(12, 4, true); d.setUint32(14, 1, true); d.setUint32(18, 26, true);
  d.setUint16(26, 4, true); al.forEach(([k, tip, n, v], i) => { const o = 28 + i * 12; d.setUint16(o, k, true); d.setUint16(o + 2, tip, true); d.setUint32(o + 4, n, true); tip === 3 ? d.setUint16(o + 8, v, true) : d.setUint32(o + 8, v, true); });
  t.set([...tarih.padEnd(20, '\0')].map(c => c.charCodeAt(0)), 80);
  const s = new Uint8Array(jpeg.length + t.length + 10); s.set([0xFF, 0xD8, 0xFF, 0xE1, (t.length + 8) >> 8, (t.length + 8) & 255, 0x45, 0x78, 0x69, 0x66, 0, 0]); s.set(t, 12); s.set(jpeg.subarray(2), 12 + t.length); return s;
}
