// Fotoğraf sahnesi: yakınlaştırma, nokta koyma, büyüteç.
const TUT = 30; // parmakla noktayı yakalama uzaklığı (css piksel)
export function sahne(tuval, { ciz, noktalar, basla, tasi, bitir, dokun, aktif }) {
  const x = tuval.getContext('2d'); let g = { s: 1, x: 0, y: 0 }, W = 0, H = 0, dpr = 1, resim = null, rw = 1, rh = 1, istek = 0, suruk = null, buyutec = null; const p = new Map();
  const pay = { ust: 0, alt: 0 };
  const ekrana = q => [q[0] * g.s + g.x, q[1] * g.s + g.y], resme = q => [(q[0] - g.x) / g.s, (q[1] - g.y) / g.s];
  const enAz = () => Math.min(W / rw, (H - pay.ust - pay.alt) / rh);
  const sinirla = () => { const m = enAz(); g.s = Math.max(m * .8, Math.min(Math.max(8, m * 4), g.s)); const u = 80; g.x = Math.min(W - u, Math.max(u - rw * g.s, g.x)); g.y = Math.min(H - u, Math.max(u - rh * g.s, g.y)); };
  const sigdir = () => { g.s = enAz(); g.x = (W - rw * g.s) / 2; g.y = pay.ust + (H - pay.ust - pay.alt - rh * g.s) / 2; yenile(); };
  const odakla = n => { const X = n.map(q => q[0]), Y = n.map(q => q[1]), a = Math.min(...X), b = Math.max(...X), c = Math.min(...Y), d = Math.max(...Y); g.s = Math.max(enAz(), Math.min(6, .5 * W / (b - a || 1), .5 * H / (d - c || 1))); g.x = W / 2 - (a + b) / 2 * g.s; g.y = H / 2 - (c + d) / 2 * g.s; sinirla(); yenile(); };
  function boyut() { const r = tuval.getBoundingClientRect(), ilk = !W, m = ilk ? null : resme([W / 2, H / 2]); W = r.width; H = r.height; dpr = Math.min(3, devicePixelRatio || 1); tuval.width = Math.round(W * dpr); tuval.height = Math.round(H * dpr); if (!resim) return; if (ilk) sigdir(); else { g.x = W / 2 - m[0] * g.s; g.y = H / 2 - m[1] * g.s; sinirla(); yenile(); } }
  const yenile = () => { istek ||= requestAnimationFrame(boya); };
  function boya() {
    istek = 0; x.setTransform(dpr, 0, 0, dpr, 0, 0); x.fillStyle = '#1b1f21'; x.fillRect(0, 0, W, H); if (!resim) return; x.imageSmoothingEnabled = g.s < 3; x.drawImage(resim, g.x, g.y, rw * g.s, rh * g.s); ciz(x, ekrana, g.s);
    if (buyutec) { // parmağın altını gösterir
      const R = 66, m = ekrana(buyutec), sol = m[0] > W / 2, cx = sol ? R + 12 : W - R - 12, cy = pay.ust + R + 12, k = Math.max(2, Math.min(8, g.s * 3)); x.save(); x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fillStyle = '#1b1f21'; x.fill(); x.clip(); x.imageSmoothingEnabled = k < 4; const r = R / k; x.drawImage(resim, cx - buyutec[0] * k, cy - buyutec[1] * k, rw * k, rh * k); x.save(); ciz(x, q => [cx + (q[0] - buyutec[0]) * k, cy + (q[1] - buyutec[1]) * k], k, true); x.restore();
      for (const [w, c] of [[3, 'rgba(0,0,0,.55)'], [1.2, '#fff']]) { x.lineWidth = w; x.strokeStyle = c; x.beginPath(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { x.moveTo(cx + a * 5, cy + b * 5); x.lineTo(cx + a * 26, cy + b * 26); } x.stroke(); } x.restore(); x.beginPath(); x.arc(cx, cy, R, 0, 7); x.lineWidth = 3; x.strokeStyle = '#fff'; x.stroke(); }
  }
  const konum = o => { const r = tuval.getBoundingClientRect(); return [o.clientX - r.left, o.clientY - r.top]; };
  tuval.addEventListener('pointerdown', o => {
    o.preventDefault(); tuval.setPointerCapture(o.pointerId); const q = konum(o); p.set(o.pointerId, q);
    if (p.size === 2) { if (suruk?.tur === 'nokta') bitir(suruk.no, true, suruk.yeni); suruk = null; buyutec = null; yenile(); return; } if (p.size > 2) return;
    const n = noktalar(); let en = TUT, no = -1; n.forEach((a, i) => { const b = ekrana(a), d = Math.hypot(b[0] - q[0], b[1] - q[1]); if (d < en) { en = d; no = i; } });
    if (o.button === 1 || !(no >= 0 || aktif())) { suruk = { tur: 'kaydir', ilk: q, son: q, t: o.timeStamp }; return; }
    let yer = no >= 0 ? n[no] : resme(q), yeni = false; if (no < 0) { no = basla(yer); yeni = true; if (no == null) { suruk = null; return; } }
    suruk = { tur: 'nokta', no, yeni, yer: [...yer], son: q, t: o.timeStamp, oynadi: false, ilk: q }; buyutec = suruk.yer; yenile();
  });
  tuval.addEventListener('pointermove', o => {
    if (!p.has(o.pointerId)) return; const q = konum(o), once = p.get(o.pointerId);
    if (p.size === 2) { const [a, b] = [...p.entries()].map(([k, v]) => k === o.pointerId ? [once, q] : [v, v]), u = Math.hypot(a[0][0] - b[0][0], a[0][1] - b[0][1]), v = Math.hypot(a[1][0] - b[1][0], a[1][1] - b[1][1]), m0 = [(a[0][0] + b[0][0]) / 2, (a[0][1] + b[0][1]) / 2], m1 = [(a[1][0] + b[1][0]) / 2, (a[1][1] + b[1][1]) / 2], r = resme(m0); if (u > 5) g.s *= v / u; const mn = enAz(); g.s = Math.max(mn * .8, Math.min(Math.max(8, mn * 4), g.s)); g.x = m1[0] - r[0] * g.s; g.y = m1[1] - r[1] * g.s; sinirla(); p.set(o.pointerId, q); yenile(); return; }
    p.set(o.pointerId, q); if (!suruk) return; const dx = q[0] - suruk.son[0], dy = q[1] - suruk.son[1];
    if (suruk.tur === 'kaydir') { g.x += dx; g.y += dy; suruk.son = q; sinirla(); yenile(); return; }
    // Yavaş parmak ince, hızlı parmak kaba hareket ettirir.
    if (!suruk.oynadi && Math.hypot(q[0] - suruk.ilk[0], q[1] - suruk.ilk[1]) < 4) return; const dt = Math.max(4, o.timeStamp - suruk.t), hiz = Math.hypot(dx, dy) / dt, k = Math.max(.22, Math.min(1, hiz * 2.2)); suruk.oynadi = true; suruk.t = o.timeStamp; suruk.son = q;
    suruk.yer[0] = Math.max(-rw, Math.min(2 * rw, suruk.yer[0] + dx * k / g.s)); suruk.yer[1] = Math.max(-rh, Math.min(2 * rh, suruk.yer[1] + dy * k / g.s)); buyutec = suruk.yer; tasi(suruk.no, [...suruk.yer]); yenile();
  });
  const birak = o => { if (!p.has(o.pointerId)) return; const q = p.get(o.pointerId); p.delete(o.pointerId); const s = suruk; if (p.size) return; suruk = null; buyutec = null; if (s?.tur === 'nokta') bitir(s.no, o.type === 'pointercancel', s.yeni, s.oynadi); else if (s?.tur === 'kaydir' && o.type === 'pointerup' && Math.hypot(q[0] - s.ilk[0], q[1] - s.ilk[1]) < 7 && o.timeStamp - s.t < 500) dokun(resme(q), q); yenile(); };
  tuval.addEventListener('pointerup', birak); tuval.addEventListener('pointercancel', birak);
  tuval.addEventListener('wheel', o => { o.preventDefault(); const q = konum(o), r = resme(q); g.s *= Math.exp(-o.deltaY * .0015); sinirla(); g.x = q[0] - r[0] * g.s; g.y = q[1] - r[1] * g.s; sinirla(); yenile(); }, { passive: false });
  const goz = new ResizeObserver(boyut); goz.observe(tuval);
  return { yenile, sigdir, odakla, resimKoy: (r, w, h) => { resim = r; rw = w; rh = h; if (!W) boyut(); else sigdir(); }, payKoy: (u, a) => { const d = pay.ust !== u || pay.alt !== a; pay.ust = u; pay.alt = a; return d; }, olcek: () => g.s, ekrana, kapat: () => { goz.disconnect(); cancelAnimationFrame(istek); } };
}
