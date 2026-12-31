// Ölçüm matematiği. Uzunluklar metre, görüntü noktaları piksel.
// Düzlem eksenleri: x sağa, y aşağı, z duvarın içine doğru.

export const capraz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const nokta = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const boy = a => Math.hypot(...a);
export const uzaklik = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export function ters3(m) {
  const [a, b, c, d, e, f, g, h, i] = m, A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, D = a * A + b * B + c * C;
  if (!D || !Number.isFinite(D)) return null;
  return [A, c * h - b * i, b * f - c * e, B, a * i - c * g, c * d - a * f, C, b * g - a * h, a * e - b * d].map(x => x / D);
}
export const carp3 = (m, n) => [0, 3, 6].flatMap(r => [0, 1, 2].map(c => m[r] * n[c] + m[r + 1] * n[c + 3] + m[r + 2] * n[c + 6]));
export const uygula = (H, p) => { const w = H[6] * p[0] + H[7] * p[1] + H[8]; return [(H[0] * p[0] + H[1] * p[1] + H[2]) / w, (H[3] * p[0] + H[4] * p[1] + H[5]) / w]; };

// Birim kareyi (0,0)(1,0)(1,1)(0,1) dörtgene taşıyan dönüşüm (Heckbert).
export function kareden(q) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
  const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, d = dx1 * dy2 - dx2 * dy1;
  if (Math.abs(d) < 1e-12) return null;
  const g = (sx * dy2 - dx2 * sy) / d, h = (dx1 * sy - sx * dy1) / d;
  return [x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h, 1];
}

export const alan = p => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; };
export const cevre = (p, kapali = true) => { let s = 0; for (let i = 0; i < p.length - (kapali ? 0 : 1); i++) s += uzaklik(p[i], p[(i + 1) % p.length]); return s; };
export const orta = p => [p.reduce((s, a) => s + a[0], 0) / p.length, p.reduce((s, a) => s + a[1], 0) / p.length];
export function icinde(n, p) { let i = false; for (let a = 0, b = p.length - 1; a < p.length; b = a++) if ((p[a][1] > n[1]) !== (p[b][1] > n[1]) && n[0] < (p[b][0] - p[a][0]) * (n[1] - p[a][1]) / (p[b][1] - p[a][1]) + p[a][0]) i = !i; return i; }
export function disbukey(q) { let s = 0; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length], c = q[(i + 2) % q.length], z = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]); if (Math.abs(z) < 1e-9) return false; if (s && Math.sign(z) !== s) return false; s = Math.sign(z); } return true; }

// Dört köşeyi sol üstten başlayıp saat yönünde sıralar.
export function sirala(q) {
  const o = orta(q), s = [...q].sort((a, b) => Math.atan2(a[1] - o[1], a[0] - o[0]) - Math.atan2(b[1] - o[1], b[0] - o[0]));
  let en = 0; s.forEach((p, i) => { if (p[0] + p[1] < s[en][0] + s[en][1]) en = i; });
  return [...s.slice(en), ...s.slice(0, en)];
}

// Köşelerin oranından gerçek en/boy oranı. f bilinmiyorsa dikliğe bakıp f'yi de bulur.
export function oran(q, f, [cx, cy]) {
  const H = kareden(q.map(p => [p[0] - cx, p[1] - cy])); if (!H) return null;
  const [a, b, , c, d, , g, h] = H;
  const n1 = Math.hypot(a / f, c / f, g), n2 = Math.hypot(b / f, d / f, h);
  return n1 / n2;
}
export function odakBul(q, [cx, cy], kosegen) {
  const H = kareden(q.map(p => [p[0] - cx, p[1] - cy])); if (!H) return null;
  const [a, b, , c, d, , g, h] = H, gh = g * h * kosegen * kosegen;
  if (Math.abs(gh) < .004) return null; // iki yönde de belirgin perspektif yoksa odak buradan okunamaz
  const k = -(a * b + c * d) / (g * h); return k > 0 ? Math.sqrt(k) : null;
}

// Dönme vektöründen matris (Rodrigues)
const don = ([x, y, z]) => { const t = Math.hypot(x, y, z); if (t < 1e-12) return [1, -z, y, z, 1, -x, -y, x, 1]; const s = Math.sin(t) / t, c = (1 - Math.cos(t)) / (t * t); return [1 - c * (y * y + z * z), c * x * y - s * z, c * x * z + s * y, c * x * y + s * z, 1 - c * (x * x + z * z), c * y * z - s * x, c * x * z - s * y, c * y * z + s * x, 1 - c * (x * x + y * y)]; };

// Simetrik pozitif matrisin tersi (Gauss–Jordan, satır değiştirmeli)
export function tersN(A) {
  const n = A.length, M = A.map((r, i) => [...r, ...r.map((_, j) => +(i === j))]);
  for (let i = 0; i < n; i++) {
    let k = i; for (let j = i + 1; j < n; j++) if (Math.abs(M[j][i]) > Math.abs(M[k][i])) k = j; if (!(Math.abs(M[k][i]) > 1e-300)) return null;
    [M[i], M[k]] = [M[k], M[i]]; const d = M[i][i]; for (let j = i; j < 2 * n; j++) M[i][j] /= d;
    for (let r = 0; r < n; r++) if (r !== i && M[r][i]) { const c = M[r][i]; for (let j = i; j < 2 * n; j++) M[r][j] -= c * M[i][j]; }
  }
  return M.map(r => r.slice(n));
}

export const MERCEK = .006, EGIKLIK = 3 * Math.PI / 180;
const NOKTA = 1.5;                                  // işaretin varsayılan şaşması, piksel
const olcuPayi = (u, p) => p ?? Math.max(.001, u * .002);

// Kameranın bir durumu: x = [dönme 3, konum 3, ln f oynaması, mercek, ln en, ln boy]
export function durum(foto, R0, x) {
  const cx = foto.w / 2, cy = foto.h / 2, R2 = cx * cx + cy * cy, f = foto.f * Math.exp(x[6]), k1 = x[7], R = carp3(don(x), R0), t = [x[3], x[4], x[5]];
  const duzelt = p => { const X = p[0] - cx, Y = p[1] - cy, s = 1 + k1 * (X * X + Y * Y) / R2; return [cx + X * s, cy + Y * s]; };
  const boz = p => { const X = p[0] - cx, Y = p[1] - cy, u = k1 * (X * X + Y * Y) / R2; let s = 1; if (k1) for (let i = 0; i < 5; i++) s = 1 / (1 + u * s * s); return [cx + X * s, cy + Y * s]; };
  const bellek = new Map(), duzlem = z => {
    let c = bellek.get(z); if (c) return c; const q = [0, 1, 2].map(i => t[i] + z * R[3 * i + 2]);
    const G = [f * R[0] + cx * R[6], f * R[1] + cx * R[7], f * q[0] + cx * q[2], f * R[3] + cy * R[6], f * R[4] + cy * R[7], f * q[1] + cy * q[2], R[6], R[7], q[2]];
    c = { G, T: ters3(G) }; bellek.set(z, c); return c;
  };
  const n = [R[2], R[5], R[8]];
  return {
    f, R, t, en: Math.exp(x[8]), boy: Math.exp(x[9]), duzlem,
    duzleme: (p, z = 0) => uygula(duzlem(z).T, duzelt(p)),
    goruntuye: (p, z = 0) => boz(uygula(duzlem(z).G, p)),
    derin: (p, z = 0) => R[6] * p[0] + R[7] * p[1] + R[8] * z + t[2],          // kameradan ileri uzaklık
    kamera: Math.abs(nokta(n, t)), aci: Math.acos(Math.min(1, Math.abs(n[2]))) * 180 / Math.PI,
  };
}

/* Fotoğrafı çözer.
   foto: {w, h, f, fGuven}   f: piksel cinsinden odak, fGuven: göreli belirsizliği
         {k1, k1Guven}       telefon tanıtılmışsa ölçülen mercek bükülmesi ve belirsizliği
   ref:  {tur:'dortgen', p:[4 köşe], en, boy, s, pay}   en ya da boy boş (null) olabilir
         {tur:'cizgi', p:[2 nokta], uz, s, pay}         karşıdan çekilmiş fotoğraf, tek ölçü
   ekler: elle ölçülmüş başka uzunluklar [{p:[2 nokta], uz, z, s, pay}]
   Bütün bilgiler belirsizlikleriyle tartılıp birlikte uydurulur; kalan belirsizlik ölçülere taşınır. */
export function coz(foto, ref, ekler = []) {
  const cx = foto.w / 2, cy = foto.h / 2, f = foto.f, d4 = ref.tur === 'dortgen', aday = [], mercek = foto.k1 || 0, mercekGuven = foto.k1Guven || MERCEK;
  let acik; // serbest bırakılan bilinmeyenler
  if (d4) {
    const B = kareden(ref.p); if (!B) return null; let en = ref.en, by = ref.boy;
    if (!en && !by) return null;
    if (!en || !by) { const r = oran(ref.p, f, [cx, cy]); if (!r) return null; if (!en) en = by * r; else by = en / r; }
    const A = carp3([1 / f, 0, -cx / f, 0, 1 / f, -cy / f, 0, 0, 1], carp3(B, [1 / en, 0, 0, 0, 1 / by, 0, 0, 0, 1]));
    let a1 = [A[0], A[3], A[6]], a2 = [A[1], A[4], A[7]], t = [A[2], A[5], A[8]]; const l = (boy(a1) + boy(a2)) / 2 * Math.sign(t[2]); a1 = a1.map(v => v / l); a2 = a2.map(v => v / l); t = t.map(v => v / l);
    const dik = (u, v) => { const x = u.map(c => c / boy(u)), k = nokta(x, v), y0 = v.map((c, i) => c - k * x[i]), y = y0.map(c => c / boy(y0)), z = capraz(x, y); return [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]]; };
    const R = dik(a1, a2); aday.push([R, t, en, by]);
    // Küçük bir dörtgen, bakış doğrultusuna göre aynalanmış eğimle de hemen hemen aynı görünür: ikisi de denenir.
    const m = [0, 1, 2].map(i => t[i] + R[3 * i] * en / 2 + R[3 * i + 1] * by / 2), g = m.map(c => c / boy(m)), ay = v => { const k = 2 * nokta(v, g); return v.map((c, i) => c - k * g[i]); };
    const x = [R[0], R[3], R[6]], y = [R[1], R[4], R[7]], Rm = dik(ay(x), ay(y)); aday.push([Rm, [0, 1, 2].map(i => m[i] - Rm[3 * i] * en / 2 - Rm[3 * i + 1] * by / 2), en, by]);
    acik = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  } else { if (!(ref.uz > 0) || uzaklik(...ref.p) < 1) return null; aday.push([[1, 0, 0, 0, 1, 0, 0, 0, 1], [0, 0, f * ref.uz / uzaklik(...ref.p)], 1, 1]); acik = [0, 1, 5, 6, 7]; }
  const rs = ref.s ?? NOKTA, uz = d4 ? ekler : [{ p: ref.p, uz: ref.uz, s: [rs, rs], pay: ref.pay }, ...ekler];
  // Uzunlukların payı: hem şerit metre hem işaret şaşması
  const uzPay = (c, e) => { let v = olcuPayi(e.uz, e.pay) ** 2; const h = p => uzaklik(c.duzleme(p[0], e.z || 0), c.duzleme(p[1], e.z || 0)); for (const i of [0, 1]) for (const k of [0, 1]) { const s = e.s?.[i] ?? NOKTA, q = d => e.p.map((p, j) => j === i ? (k ? [p[0], p[1] + d] : [p[0] + d, p[1]]) : p); v += ((h(q(s)) - h(q(-s))) / 2) ** 2; } return Math.sqrt(v); };
  const uydur = ([R0, t0, en, by]) => {
    let x = [0, 0, 0, ...t0, 0, mercek, Math.log(en), Math.log(by)], pay = null;
    const artik = x => {
      const c = durum(foto, R0, x), r = [x[6] / foto.fGuven, (x[7] - mercek) / mercekGuven];
      if (d4) {
        [[0, 0], [c.en, 0], [c.en, c.boy], [0, c.boy]].forEach((q, i) => { const g = c.goruntuye(q); r.push((g[0] - ref.p[i][0]) / rs, (g[1] - ref.p[i][1]) / rs); if (c.derin(q) <= 0) r.push(1e3); });
        if (ref.en) r.push((c.en - ref.en) / olcuPayi(ref.en, ref.pay)); if (ref.boy) r.push((c.boy - ref.boy) / olcuPayi(ref.boy, ref.pay));
      } else r.push(x[0] / EGIKLIK, x[1] / EGIKLIK);
      uz.forEach((e, i) => r.push((uzaklik(c.duzleme(e.p[0], e.z || 0), c.duzleme(e.p[1], e.z || 0)) - e.uz) / pay[i])); return r;
    };
    const kare = r => r.reduce((s, v) => s + v * v, 0), jak = x => acik.map(i => { const h = i > 2 && i < 6 ? 1e-5 * Math.abs(x[5]) : 1e-5, a = [...x], b = [...x]; a[i] += h; b[i] -= h; const p = artik(a), q = artik(b); return p.map((v, j) => (v - q[j]) / (2 * h)); });
    const N = J => J.map(a => J.map(b => a.reduce((s, v, i) => s + v * b[i], 0)));
    let son = Infinity, JJ;
    for (let tur = 0, l = 1e-3; tur < 40; tur++) {
      pay = uz.map(e => uzPay(durum(foto, R0, x), e)); if (pay.some(v => !Number.isFinite(v))) return null;
      const r = artik(x); son = kare(r); if (!Number.isFinite(son)) return null; const J = jak(x), g = J.map(a => a.reduce((s, v, i) => s + v * r[i], 0)); JJ = N(J); let oldu = false, adim = 0;
      for (let k = 0; k < 12; k++) {
        const T = tersN(JJ.map((a, i) => a.map((v, j) => i === j ? v * (1 + l) : v))); if (!T) return null;
        const y = [...x]; acik.forEach((i, j) => { y[i] -= T[j].reduce((s, v, m) => s + v * g[m], 0); }); const e = kare(artik(y));
        if (e < son) { adim = son - e; x = y; son = e; l = Math.max(1e-9, l / 8); oldu = true; break; } l *= 6;
      }
      if (!oldu || adim < 1e-7) break;
    }
    const S = tersN(N(jak(x))); return S && { x, S, R0, hata: son };
  };
  const s = aday.map(uydur).filter(Boolean).sort((a, b) => a.hata - b.hata); if (!s.length) return null;
  const yap = s => {
    const c = durum(foto, s.R0, s.x), turev = acik.map(i => { const h = i > 2 && i < 6 ? 1e-5 * Math.abs(s.x[5]) : 1e-5; return [1, -1].map(k => { const y = [...s.x]; y[i] += k * h; return durum(foto, s.R0, y); }).concat(2 * h); });
    // Bir büyüklüğün (durum → sayı) modelden gelen varyansı
    c.yay = h => { const g = turev.map(([a, b, d]) => (h(a) - h(b)) / d); return g.reduce((t, a, i) => t + a * g.reduce((u, b, j) => u + b * s.S[i][j], 0), 0); };
    c.hata = s.hata; c.ref = ref; c.foto = foto; const m = ref.p[0], w = p => { const T = c.duzlem(0).T; return T[6] * p[0] + T[7] * p[1] + T[8]; }, im = Math.sign(w(m)); c.onunde = p => w(p) * im > 0; return c;
  };
  const c = yap(s[0]);
  if (s[1] && s[1].hata - s[0].hata < 9) { const b = yap(s[1]); if (Math.abs(Math.log(b.kamera / c.kamera)) > 1e-5 || Math.abs(b.R[2] - c.R[2]) > 1e-4) { c.oteki = b; c.otekiOlasilik = 1 / (1 + Math.exp((s[1].hata - s[0].hata) / 2)); } }
  return c;
}

// Girilen ölçüler köşelerle ve birbirleriyle uyuşuyor mu? (ki-kare, binde bir sınırı)
const KI = [10.8, 13.8, 16.3, 18.5, 20.5, 22.5, 24.3, 26.1, 27.9, 29.6];
export function denetle(foto, ref, ekler = [], c = coz(foto, ref, ekler)) {
  if (!c) return { tutuyor: false, ters: false };
  const sd = ekler.length + (ref.tur === 'dortgen' ? (ref.en && ref.boy ? 2 : 1) : 0), tutuyor = c.hata <= KI[Math.min(9, Math.max(0, sd - 1))];
  let ters = false; if (!tutuyor && ref.en && ref.boy) { const t = coz(foto, { ...ref, en: ref.boy, boy: ref.en }, ekler); ters = !!t && t.hata < c.hata / 4 && t.hata <= 2 * KI[Math.min(9, sd - 1)]; }
  return { tutuyor, ters };
}

// Ölçünün değeri ve hata payı (%95). c: coz() sonucu, olcu: {tur, p, z, s}
export function olc(c, olcu, deger = degerler[olcu.tur]) {
  const z = olcu.z || 0, h = (d, p = olcu.p, zz = z) => deger(p.map(a => d.duzleme(a, zz))), v = h(c); let t = Math.max(0, c.yay(h));
  if (z) { const d = Math.max(.005, Math.abs(z) * .05); t += ((h(c, olcu.p, z + d) - h(c, olcu.p, z - d)) / 2) ** 2; }
  olcu.p.forEach((q, i) => { const s = olcu.s?.[i] ?? NOKTA; for (const e of [0, 1]) { const o = d => olcu.p.map((p, j) => j === i ? (e ? [p[0], p[1] + d] : [p[0] + d, p[1]]) : p); t += ((h(c, o(s)) - h(c, o(-s))) / 2) ** 2; } });
  if (c.oteki) { const d = h(c.oteki) - v, p = c.otekiOlasilik; t += p * d * d; }
  return { v, pay: Number.isFinite(t) ? 1.96 * Math.sqrt(t) : Infinity };
}
export const degerler = { uzunluk: p => cevre(p, false), alan, dikdortgen: alan, say: p => p.length };

// Disbükey olmayan bir alanı disbükey bir parçayla kırpar (Sutherland–Hodgman). Alan hesabı için doğrudur.
export function kirp(konu, parca) {
  let s = 0; for (let i = 0; i < parca.length; i++) { const a = parca[i], b = parca[(i + 1) % parca.length]; s += a[0] * b[1] - b[0] * a[1]; }
  const y = Math.sign(s); let c = konu;
  for (let i = 0; i < parca.length && c.length; i++) {
    const a = parca[i], b = parca[(i + 1) % parca.length], d = q => y * ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0])), g = c; c = [];
    for (let j = 0; j < g.length; j++) { const p = g[j], q = g[(j + 1) % g.length], dp = d(p), dq = d(q); if (dp >= 0) c.push(p); if ((dp > 0 && dq < 0) || (dp < 0 && dq > 0)) { const t = dp / (dp - dq); c.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]); } }
  }
  return c;
}

// Uzaktan yükseklik: yerden göz hizası ya da bilinen uzaklıkla. Açılar radyan, yukarı artı.
export function yukseklik({ taban, tepe, goz, mesafe, aciPay = .5 * Math.PI / 180, gozPay = .03 }) {
  const h = (tb, tp, g, m) => { const d = m ?? g / Math.tan(-tb); return [d * (Math.tan(tp) - Math.tan(tb)), d]; };
  const s = h(taban, tepe, goz, mesafe); if (!(s[1] > 0) || !Number.isFinite(s[0])) return null;
  const v = [0, 0], ek = (a, b) => [0, 1].forEach(i => { v[i] += ((a[i] - b[i]) / 2) ** 2; });
  ek(h(taban + aciPay, tepe, goz, mesafe), h(taban - aciPay, tepe, goz, mesafe));
  ek(h(taban, tepe + aciPay, goz, mesafe), h(taban, tepe - aciPay, goz, mesafe));
  if (mesafe == null) ek(h(taban, tepe, goz + gozPay), h(taban, tepe, goz - gozPay)); else ek(h(taban, tepe, goz, mesafe * 1.005), h(taban, tepe, goz, mesafe * .995));
  return { yukseklik: s[0], mesafe: s[1], pay: 1.96 * Math.sqrt(v[0]), mesafePay: 1.96 * Math.sqrt(v[1]) };
}
// Telefonun arka kamerasının baktığı yönün ufka göre açısı (deviceorientation beta, gamma derece).
export const bakis = (b, g) => Math.asin(Math.max(-1, Math.min(1, -Math.cos(b * Math.PI / 180) * Math.cos(g * Math.PI / 180))));
