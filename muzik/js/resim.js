// Resim görünümü: tanecikler şarkı ilerledikçe yerine oturur, sonunda fotoğraf tamamlanır.
import { hazirla } from './cizim.js';
import { karma } from './hesap.js';

// Uygulamayla gelen gerçek fotoğraflar ve tablolar (kaynakları resim/KAYNAKLAR.md içinde).
// Sıcak olanlar rastgele de gelir; diğerleri yalnız galeriden seçilir.
export const SICAK = [
  ['ordekler', 'Ördek yavruları'], ['gulenkopek', 'Gülen köpek'], ['balon', 'Göl üstünde balon'], ['yavrukopek', 'Yavru köpek'], ['aycicegi', 'Ayçiçeği'],
  ['kedi', 'Pencerede kedi'], ['ikikardes', 'İki Kız Kardeş, Renoir'], ['gokkusagi', 'Gökkuşağı'], ['kuzu', 'Kuzu ve annesi'], ['lale', 'Laleler'],
  ['yavrukedi', 'Yavru kedi'], ['kiraz', 'Kiraz çiçekleri'], ['piyano', 'Piyano Çalan Kadın, Renoir'], ['somine', 'Şömine ateşi'], ['gunbatimi', 'Gün batımında kuzular'],
  ['sonbahar', 'Sonbahar ağacı'], ['shiba', 'Mutlu Shiba'], ['gelincik', 'Gelincik Tarlası, Monet'], ['yilbasikedisi', 'Yılbaşı kedisi'], ['lavanta', 'Lavanta tarlası'],
  ['at', 'At'], ['biarritz', 'Biarritz Kıyısı, Sorolla'], ['kitap', 'Kitap ve kuru çiçekler'], ['sahilkoyu', 'Sahil Köyü, Hassam'], ['basaklar', 'Buğday Yığınları, Monet'],
  ['gundogumu', 'Gün doğumu'], ['yunus', 'Yunus'], ['cicek', 'Çiçekler'], ['nilufer', 'Nilüfer Havuzu, Monet'], ['yatakodasi', 'Yatak Odası, Van Gogh'],
  ['pazar', 'Pazar Öğleden Sonrası, Seurat'], ['kasikci', 'Pembe kaşıkçı kuşu'],
];
export const HAZIR = [...SICAK, ...[
  ['kartal', 'Kartal'], ['buyukdalga', 'Büyük Dalga, Hokusai'], ['kutupisigi', 'Kutup ışığı'], ['yagmur', 'Yağmurlu Paris, Caillebotte'], ['bulutsu', 'Karina Bulutsusu'],
  ['simsek', 'Şimşek'], ['dolunay', 'Dolunay ve köprü'], ['saturn', 'Satürn'], ['otoportre', 'Otoportre, Van Gogh'], ['himalaya', 'Himalayalar'],
  ['samanyolu', 'Samanyolu'], ['gecekiyi', 'Uzaydan gece kıyısı'],
]];
export async function hazirAl(ad) { const y = await fetch(`resim/${ad}.webp`); if (!y.ok) throw new Error('resim'); return y.blob(); }
// İnternet yokken ve görsel daha önce açılmamışken çizilen üç manzara.
const M = [[['#1c3560', 'M0 0h100v100H0z'], ['#f3e3b0', 'M60 26a12 12 0 1 0 24 0a12 12 0 1 0-24 0z'], ['#3c5f95', 'M0 62l26-24 20 17 24-21 30 25v41H0z'], ['#d8553c', 'M0 66h66q16 0 20 16H0z'], ['#f8ebc0', 'M6 70h11v6H6zM22 70h11v6H22zM38 70h11v6H38zM54 70h11l5 6H54z'], ['#27446f', 'M0 82h100v18H0z'], ['#9db4d6', 'M0 87h100v1.500H0z']],
  [['#f2b98a', 'M0 0h100v100H0z'], ['#e8613c', 'M30 46a20 20 0 1 0 40 0a20 20 0 1 0-40 0z'], ['#1f7f89', 'M0 48h100v52H0z'], ['#17616b', 'M0 66q25-9 50 0t50 0v34H0z'], ['#f6e6cb', 'M0 86q25-9 50 0t50 0v14H0z'], ['#ffffff', 'M30 54V28l17 26z'], ['#6b3322', 'M20 56h30l-6 7H26z']],
  [['#f0c55b', 'M0 0h100v100H0z'], ['#fbeec2', 'M54 24a9 9 0 1 0 18 0a9 9 0 1 0-18 0z'], ['#b84e30', 'M0 58q50-18 100 0v42H0z'], ['#f3dfae', 'M47 52h6l25 48H22z'], ['#5d3626', 'M14 22q9 18 0 44-9-26 0-44zM29 32q6 13 0 31-6-18 0-31zM86 18q10 20 0 50-10-30 0-50z']]];
export function manzara(id) {
  const c = document.createElement('canvas'); c.width = c.height = 800; const g = c.getContext('2d'); g.scale(8, 8);
  for (const [r, y] of M[karma(id) % M.length]) { g.fillStyle = r; g.fill(new Path2D(y)); } return c;
}
// Fotoğraf küçültülüp yeniden yazılır; böylece içindeki konum ve cihaz bilgisi de silinir.
export async function kucult(f) {
  const b = await createImageBitmap(f), o = Math.min(1, 1600 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(b.width * o)); c.height = Math.max(1, Math.round(b.height * o));
  const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.drawImage(b, 0, 0, c.width, c.height); b.close();
  return new Promise((a, r) => c.toBlob(x => x ? a(x) : r(new Error('resim')), 'image/jpeg', .9));
}
const rast = i => Math.abs(Math.sin(i * 78.233 + 1) * 43758.5453) % 1, W = 1300;
let K = null; // hazırlanmış resim: noktalar ve yerine oturanların biriktiği katman
function kur(kaynak, w, h, o) {
  const s = Math.min((w - 4) / kaynak.width, (h - 24) / kaynak.height), rw = kaynak.width * s, rh = kaynak.height * s, x0 = (w - rw) / 2, y0 = (h - rh) / 2, a = Math.max(1.7, Math.sqrt(rw * rh / 26000)), nx = Math.max(1, Math.floor(rw / a)), ny = Math.max(1, Math.floor(rh / a));
  const k = document.createElement('canvas'); k.width = nx; k.height = ny; const g = k.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(kaynak, 0, 0, nx, ny); const d = g.getImageData(0, 0, nx, ny).data, n = [];
  for (let i = 0; i < nx * ny; i++) { const [r, y, b] = d.subarray(i * 4), l = (r * .3 + y * .59 + b * .11) / 255; if (l < .035) continue;
    n.push({ x: x0 + (i % nx + .5 + (rast(i) - .5) * .5) * rw / nx, y: y0 + (Math.floor(i / nx) + .5 + (rast(i + .37) - .5) * .5) * rh / ny, r: a * (.4 + l * .22), c: `rgb(${[r, y, b].map(v => Math.min(255, Math.round(v * 1.2 + 14)))})`, s: rast(i * 1.7 + .11) }); }
  n.sort((p, q) => p.s - q.s); const kat = document.createElement('canvas'); kat.width = Math.round(w * o); kat.height = Math.round(h * o); const kg = kat.getContext('2d'); kg.setTransform(o, 0, 0, o, 0, 0);
  return { kaynak, w, h, o, n, kat, kg, tamam: 0, yer: [x0, y0, rw, rh] };
}
const nokta = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
export function resim(c, renk, kaynak, p, t, am, eski) { // eski: yerini yenisine bırakan resim, başta kısa süre solar
  const q = hazirla(c); if (!q || !kaynak) return; const { g, w, h } = q, o = c.width / w;
  if (!K || K.kaynak !== kaynak || K.w !== w || K.h !== h || K.o !== o) K = kur(kaynak, w, h, o);
  const { n, kg } = K, N = n.length, bas = Math.min(1, p / .92) * (N + W), otur = Math.max(0, Math.min(N, Math.floor(bas - W)));
  if (otur < K.tamam) { kg.clearRect(0, 0, w, h); K.tamam = 0; }
  for (; K.tamam < otur; K.tamam++) { const m = n[K.tamam]; kg.fillStyle = m.c; nokta(kg, m.x, m.y, m.r); }
  g.drawImage(K.kat, 0, 0, w, h);
  for (let i = otur; i < Math.min(N, otur + W + 160); i++) { const m = n[i], f = Math.max(0, Math.min(1, (bas - i) / W)), e = f * f * (3 - 2 * f), a = i * 2.39996 + t / 5200, R = Math.min(w, h) * (.3 + rast(i + .7) * .24 + am * .05), sx = w / 2 + Math.cos(a) * R, sy = h / 2 + Math.sin(a) * R;
    g.globalAlpha = .35 + e * .65; g.fillStyle = f > .75 ? m.c : f > 0 ? renk : '#9aa3ab'; nokta(g, sx + (m.x - sx) * e, sy + (m.y - sy) * e, m.r * (1 + (1 - e) * am * .9)); }
  if (eski && p < .07) { const s = Math.min((w - 4) / eski.width, (h - 24) / eski.height), ew = eski.width * s, eh = eski.height * s; g.globalAlpha = 1 - p / .07; g.drawImage(eski, (w - ew) / 2, (h - eh) / 2, ew, eh); }
  const son = Math.max(0, Math.min(1, (p - .55) / .42)) ** 2.2; if (son) { g.globalAlpha = son; g.imageSmoothingQuality = 'high'; g.drawImage(kaynak, ...K.yer); } g.globalAlpha = 1;
}
