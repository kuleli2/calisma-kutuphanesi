// Işık halkası, çizgi dalga ve tanecik dalga çizimleri.
import { sutun } from './hesap.js';
const P = Array.from({ length: 900 }, (_, i) => ({ a: i * 2.39996, r: ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1, z: 1 + i % 4 }));
const Q = Array.from({ length: 3200 }, (_, j) => ({ x: (j * .61803) % 1, r: (Math.abs(Math.sin(j * 78.233) * 43758.5453) % 1) * 2 - 1, z: j % 6 }));

export function hazirla(c) { // tuvali ekrandaki boyuna uydurur
  const o = Math.min(4, devicePixelRatio || 1), w = Math.round(c.clientWidth * o), h = Math.round(c.clientHeight * o);
  if (!w || !h) return null;
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const g = c.getContext('2d'); g.setTransform(o, 0, 0, o, 0, 0); g.clearRect(0, 0, w, h); return { g, w: w / o, h: h / o };
}
const daire = (g, k, x, y, r) => { const s = Math.min(k.width, k.height); g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); g.imageSmoothingQuality = 'high'; g.drawImage(k, (k.width - s) / 2, (k.height - s) / 2, s, s, x - r, y - r, 2 * r, 2 * r); g.restore(); };
export function halka(c, renk, t, am, kapak) {
  const k = hazirla(c); if (!k) return; const { g, w, h } = k, S = Math.min(w / 284, h / 270, 1.7), x = w / 2, y = h / 2, R = (64 + am * 23) * S;
  const y1 = g.createRadialGradient(x, y, 2, x, y, R * 1.9); y1.addColorStop(0, '#fff'); y1.addColorStop(.07, renk); y1.addColorStop(.3, renk + '40'); y1.addColorStop(1, renk + '00');
  g.globalCompositeOperation = 'source-over'; g.fillStyle = y1; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'lighter';
  for (const p of P) { const a = p.a + t / (5200 + p.z * 1700), d = R + ((p.r - .5) * (30 + am * 75) + Math.sin(a * 5 + t / 700) * (3.5 + am * 10)) * S;
    g.globalAlpha = .3 + p.r * .7; g.fillStyle = p.z > 3 ? '#fff' : renk; g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, (p.z * .3 + .3) * Math.sqrt(S), 0, 7); g.fill(); }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  if (kapak) daire(g, kapak, x, y, (43 + am * 4) * S);
}
// Albüm ışığı: çevresindeki her nokta bir şarkıdır, çalan şarkı parlar. Çok şarkıda ikinci ve üçüncü yörünge açılır.
export function yorunge(c, renk, n, calan, kapak) {
  const k = hazirla(c); if (!k) return; const { g, w, h } = k, x = w / 2, y = h / 2, B = Math.min(w, h) / 2, kat = Math.min(3, Math.ceil(n / 16) || 1);
  const y1 = g.createRadialGradient(x, y, 0, x, y, B * .74); y1.addColorStop(0, '#fff'); y1.addColorStop(.06, '#fff'); y1.addColorStop(.2, renk); y1.addColorStop(1, renk + '00');
  g.globalAlpha = n ? 1 : .5; g.fillStyle = y1; g.fillRect(0, 0, w, h); g.strokeStyle = renk; g.lineWidth = 1;
  for (let i = 0; i < kat; i++) { g.globalAlpha = n ? .38 : .2; g.beginPath(); g.arc(x, y, B * (.88 - i * .13), 0, 7); g.stroke(); }
  for (let i = 0; i < n; i++) { const q = i % kat, s = Math.ceil((n - q) / kat), a = -Math.PI / 2 + (Math.floor(i / kat) + q * .5) / s * 2 * Math.PI, R = B * (.88 - q * .13), px = x + Math.cos(a) * R, py = y + Math.sin(a) * R, r = B * .028 + .6;
    if (i === calan) { const p = g.createRadialGradient(px, py, 0, px, py, B * .12); p.addColorStop(0, '#fff'); p.addColorStop(.35, renk); p.addColorStop(1, renk + '00'); g.globalAlpha = 1; g.fillStyle = p; g.beginPath(); g.arc(px, py, B * .12, 0, 7); g.fill(); }
    g.globalAlpha = i === calan ? 1 : .8; g.fillStyle = i === calan ? '#fff' : renk; g.beginPath(); g.arc(px, py, i === calan ? r * 1.5 : r, 0, 7); g.fill(); }
  g.globalAlpha = 1; if (kapak) daire(g, kapak, x, y, B * (kat > 2 ? .52 : .62));
}
let onb = {}; const sut = (d, n) => onb.d === d && onb.n === n ? onb.s : (onb = { d, n, s: sutun(d, n) }).s;
export function cizgi(c, renk, d, oran) {
  const k = hazirla(c); if (!k) return; const { g, w, h } = k, n = Math.floor(w / 3.4), s = sut(d, n), im = oran * w; g.lineWidth = 1.4;
  for (const [r, a, b] of [['#8fa3b5', im, w], [renk, 0, im]]) { g.save(); g.beginPath(); g.rect(a, 0, b - a, h); g.clip(); g.strokeStyle = r; g.beginPath();
    for (let i = 0; i < n; i++) { const x = (i + .5) * w / n, y = Math.max(1, s[i] ** 1.25 * (h / 2 - 4)); g.moveTo(x, h / 2 - y); g.lineTo(x, h / 2 + y); } g.stroke(); g.restore(); }
  g.fillStyle = renk; g.fillRect(Math.min(w - 2, Math.max(0, im - 1)), 0, 2, h);
}
export function cubuk(c, renk, oran) {
  const k = hazirla(c); if (!k) return; const { g, w, h } = k, x = 7 + oran * (w - 14); g.fillStyle = '#5b616a'; g.fillRect(7, h / 2 - 1.5, w - 14, 3); g.fillStyle = renk; g.fillRect(7, h / 2 - 1.5, x - 7, 3); g.beginPath(); g.arc(x, h / 2, 6, 0, 7); g.fill();
}
export function tane(c, renk, d, oran, t, am) {
  const k = hazirla(c); if (!k) return; const { g, w, h } = k, s = sut(d, Math.floor(w / 4)), im = oran * w, H = Math.min(h / 2 - 8, 190);
  for (const q of Q) { const x = q.x * w, yk = Math.exp(-(((x - im) / 30) ** 2)), y = h / 2 + q.r * Math.max(.03, s[Math.min(s.length - 1, Math.floor(q.x * s.length))] ** 1.15) * H * (.88 + yk * am * .45) + Math.sin(t / 600 + q.z + q.x * 20) * (1.5 + am * 4);
    g.globalAlpha = x < im ? .95 : .4 + yk * .5; g.fillStyle = x < im ? (q.z ? renk : '#fff') : '#9aa3ab'; g.beginPath(); g.arc(x, y, q.z ? .7 : 1.1 + yk * .7, 0, 7); g.fill(); }
  g.globalAlpha = 1; g.fillStyle = '#fff'; g.fillRect(Math.min(w - 1.5, im), 6, 1.5, h - 12);
}
