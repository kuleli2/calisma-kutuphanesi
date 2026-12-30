// Seviye işleri: rakibin gücünü ayarlama, hamle kalitesini ölçme, puan güncelleme.
import { nereye, nereden } from './kurallar.js';
import { dusun } from './motor.js';

// Güç basamakları: d derinlik, s her hamledeki bulanıklık (yüzde piyon), b gözden kaçırma olasılığı, bs kaçırınca bulanıklık.
export const GUC = [
  { d: 1, s: 150, b: .40, bs: 500 },
  { d: 1, s: 90, b: .22, bs: 380 },
  { d: 2, s: 80, b: .20, bs: 330 },
  { d: 2, s: 55, b: .12, bs: 280 },
  { d: 2, s: 30, b: .05, bs: 220 },
  { d: 3, s: 24, b: .035, bs: 170 },
  { d: 4, s: 18, b: .02, bs: 120 },
  { d: 5, s: 12, b: .01, bs: 90 },
  { d: 7, s: 8, b: 0, bs: 0 },
];
const gauss = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
const ara = (a, b, t) => a + (b - a) * t;

// Basamak kesirli olabilir: 2.4 gibi. Derinlik olasılıkla seçilir, bulanıklık ara değer alır.
export function basamakla(k, x, { sure = 1200, tarz = null, rast = Math.random } = {}) {
  const i = Math.max(0, Math.min(GUC.length - 1, Math.floor(x))), j = Math.min(GUC.length - 1, i + 1), t = Math.max(0, Math.min(1, x - i)), A = GUC[i], B = GUC[j];
  const d = rast() < t ? B.d : A.d, s = ara(A.s, B.s, t), dalgin = rast() < ara(A.b, B.b, t), bs = ara(A.bs || B.bs, B.bs || A.bs, t);
  const r = d > 4 ? dusun(k, { sure, derinlik: d, tarz: { ...tarz, pay: Math.round(s * 3) + (dalgin ? bs : 0), dalgin: 0 }, rast: () => 0 }) : dusun(k, { sure, derinlik: d, tarz, hepsi: true });
  if (!r) return null;
  const son = k.gecmis.at(-1), hedef = son && son.al ? nereye(son.h) : -1, sig = dalgin ? bs : s; let en = -1e9, h = r.hamle;
  for (const m of r.liste) {
    if (m.p <= -29999 && r.liste[0].p > -29000) continue;
    let p = m.p + sig * gauss(rast); if (nereye(m.h) === hedef) p += sig * .8; // geri alış herkesin gözüne çarpar
    if (p > en) { en = p; h = m.h; }
  }
  return { hamle: h, puan: r.puan };
}

// Kazanma olasılığı (0-100), yüzde piyon cinsinden puandan
export const kazanma = p => 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * Math.max(-2000, Math.min(2000, p)))) - 1);
export const kayipYuzde = (once, sonra) => Math.max(0, kazanma(once) - kazanma(sonra));

// Ölçülen güçler (araclar/olcum.mjs ile; Stockfish'in puan sınırlı sürümüne karşı). Basamak → yaklaşık puan.
export const BASAMAK_PUAN = [200, 440, 775, 1030, 1230, 1530, 1630, 1700, 1760];
const cizgi = (X, Y, x) => { if (x <= X[0]) return Y[0]; for (let i = 1; i < X.length; i++) if (x <= X[i]) return Y[i - 1] + (Y[i] - Y[i - 1]) * (x - X[i - 1]) / (X[i] - X[i - 1]); return Y.at(-1); };
export const basamak = puan => cizgi(BASAMAK_PUAN, BASAMAK_PUAN.map((_, i) => i), puan);
// Hamle başına ortalama kayıp (kazanma yüzdesi) → yaklaşık puan. araclar/olcum.mjs çıktısından düzleştirildi.
// 1900 üstünde kayıplar birbirine çok yakın, tek oyundan ayırt edilemiyor; tablo orada bilerek biter.
export const KALITE = [[3, 1900], [3.8, 1500], [4.5, 1300], [5.8, 1100], [6.9, 900], [7.8, 650], [9.2, 350], [12, 200]];
export const TAVAN = 1900;
export const kalitePuani = ort => Math.round(cizgi(KALITE.map(x => x[0]), KALITE.map(x => x[1]), ort) / 10) * 10;
// Oyun sürerken: az hamleden fazla sonuç çıkarmamak için bilinen puanla karıştırılır
export function anlik(kayiplar, puan) { const n = kayiplar.length; if (!n) return puan; const o = kayiplar.reduce((a, b) => a + Math.min(b, 40), 0) / n, k = kalitePuani(o); return Math.round(((k >= TAVAN ? Math.max(k, puan) : k) * n + puan * 10) / (n + 10) / 10) * 10; }
// Oyun sonucu puanı: chess.com'un kullandığı Glicko. sapma, puana ne kadar güvenildiğidir; oynadıkça daralır, adımlar küçülür.
// oyunlar: [{ puan, sapma, sonuc }]
const Q = Math.LN10 / 400, g = s => 1 / Math.sqrt(1 + 3 * Q * Q * s * s / Math.PI ** 2);
export const SAPMA = { ilk: 220, en: 50, rakip: 50 };
export function glicko(puan, sapma, oyunlar) {
  let v = 0, d = 0; for (const o of oyunlar) { const G = g(o.sapma ?? SAPMA.rakip), E = 1 / (1 + 10 ** (-G * (puan - o.puan) / 400)); v += G * G * E * (1 - E); d += G * (o.sonuc - E); }
  const x = 1 / (sapma * sapma) + Q * Q * v; return { puan: Math.max(100, Math.round(puan + Q / x * d)), sapma: Math.max(SAPMA.en, Math.sqrt(1 / x)) };
}
// Turnuva performansı: rakiplerin ortalaması + alınan puan oranının karşılığı (FIDE'deki gibi en çok 800)
export function performans(rakipler, puan) { const n = rakipler.length, o = puan / n, f = o >= 1 ? 800 : o <= 0 ? -800 : Math.max(-800, Math.min(800, 400 * Math.log10(o / (1 - o)))); return Math.round(rakipler.reduce((a, b) => a + b, 0) / n + f); }
// Tişört hedefleri
export const HEDEF = [600, 800, 1000, 1200, 1400, 1600, 1800, 2000, 2200, 2400, 2600, 2800, 3000];
export const hedefBul = puan => HEDEF.find(h => h >= puan + 60) || 3200;
