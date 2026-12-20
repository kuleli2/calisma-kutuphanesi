// Işık efektleri: arka plan gökyüzü (altın: yıldızlar, gotik: sis + kül + pencere) ve
// hatırlatma anında ekrana uçarak gelen Lux ışığı. Hareket azaltma açıksa durağan çizer.

const reduce = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function seeded(seed) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}

function fit(c) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = c.clientWidth || window.innerWidth, h = c.clientHeight || window.innerHeight;
  if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
  const g = c.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { g, w, h };
}

const rnd = seeded(7);
const STARS = Array.from({ length: 90 }, () => ({ x: rnd(), y: rnd(), r: 0.4 + rnd() * 1.3, sp: 0.5 + rnd() * 1.5, ph: rnd() * 6.28 }));
const EMBERS = Array.from({ length: 46 }, () => ({ x: rnd(), y: rnd(), r: 0.5 + rnd() * 1.4, sp: 0.4 + rnd() * 1.2, ph: rnd() * 6.28 }));

function paintSky(g, w, h, goth, now, dim) {
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = goth ? '#060508' : '#07080D';
  g.fillRect(0, 0, w, h);
  if (goth) {
    const cx = w / 2, top = h * 0.08, bw = Math.min(110, w * 0.28), bot = h * 0.66;
    g.strokeStyle = `rgba(170,150,230,${0.08 * dim})`; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(cx - bw, bot); g.lineTo(cx - bw, top + bw * 1.7); g.quadraticCurveTo(cx - bw, top + bw * 0.45, cx, top); g.quadraticCurveTo(cx + bw, top + bw * 0.45, cx + bw, top + bw * 1.7); g.lineTo(cx + bw, bot); g.stroke();
    g.beginPath(); g.moveTo(cx, top); g.lineTo(cx, bot); g.moveTo(cx - bw, top + bw * 2.4); g.lineTo(cx + bw, top + bw * 2.4); g.stroke();
    g.beginPath(); g.arc(cx, top + bw * 1.25, bw * 0.38, 0, 6.283); g.stroke();
    for (let i = 0; i < 3; i++) {
      const fx = cx + w * 0.44 * Math.sin(now * 0.00011 + i * 2.1), fy = h * (0.2 + i * 0.3) + 30 * Math.sin(now * 0.00017 + i);
      const fg = g.createRadialGradient(fx, fy, 0, fx, fy, 280);
      fg.addColorStop(0, `rgba(92,70,150,${0.16 * dim})`); fg.addColorStop(1, 'rgba(92,70,150,0)');
      g.fillStyle = fg; g.fillRect(0, 0, w, h);
    }
    for (const e of EMBERS) {
      const y = ((e.y * h - now * 0.018 * e.sp) % h + h) % h;
      const x = e.x * w + Math.sin(now * 0.001 * e.sp + e.ph) * 8;
      const a = (0.25 + 0.45 * Math.abs(Math.sin(now * 0.002 * e.sp + e.ph))) * dim;
      g.fillStyle = `rgba(205,195,255,${a.toFixed(3)})`;
      g.beginPath(); g.arc(x, y, e.r, 0, 6.283); g.fill();
    }
  } else {
    for (const s of STARS) {
      const a = (0.2 + 0.8 * Math.abs(Math.sin(now * 0.001 * s.sp + s.ph))) * dim;
      g.fillStyle = `rgba(245,233,200,${a.toFixed(3)})`;
      g.beginPath(); g.arc(s.x * w, s.y * h, s.r, 0, 6.283); g.fill();
    }
  }
  const vg = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.5, w / 2, h / 2, Math.max(w, h) * 0.7);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.6)');
  g.fillStyle = vg; g.fillRect(0, 0, w, h);
}

// ---- Arka plan gökyüzü: yavaş, ~24 kare/sn, sekme gizliyken durur ----
export function startSky(canvas, getTheme) {
  let raf = 0, last = 0;
  const draw = (now) => {
    raf = requestAnimationFrame(draw);
    if (now - last < 42) return;
    last = now;
    const { g, w, h } = fit(canvas);
    paintSky(g, w, h, getTheme() === 'gotik', now, 0.55);
  };
  const start = () => {
    cancelAnimationFrame(raf);
    if (reduce()) { const { g, w, h } = fit(canvas); paintSky(g, w, h, getTheme() === 'gotik', 4000, 0.55); return; }
    raf = requestAnimationFrame(draw);
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancelAnimationFrame(raf); else start(); });
  window.addEventListener('resize', start);
  start();
  return { refresh: start };
}

// ---- Hatırlatma anı: ışık ekrana süzülür, patlar, kart belirir ----
export function playArrival(canvas, theme, onCard) {
  const goth = theme === 'gotik';
  const glow = goth ? [120, 255, 220] : [255, 214, 140];
  let parts = [], burst = false, prevHead = null, raf = 0, cardShown = false;
  const t0 = performance.now(); let lastT = t0;

  const bez = (u, w, h) => {
    const ax = w / 390, ay = h / 844;
    const p = [[-40, 110], [470, 150], [-90, 470], [195, 300]];
    const v = 1 - u;
    const x = v * v * v * p[0][0] + 3 * v * v * u * p[1][0] + 3 * v * u * u * p[2][0] + u * u * u * p[3][0];
    const y = v * v * v * p[0][1] + 3 * v * v * u * p[1][1] + 3 * v * u * u * p[2][1] + u * u * u * p[3][1];
    return [(x + Math.sin(u * 22) * 5 * (1 - u)) * ax, (y + Math.cos(u * 18) * 5 * (1 - u)) * ay];
  };

  const frame = (now) => {
    const { g, w, h } = fit(canvas);
    const t = (now - t0) / 1000;
    const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
    paintSky(g, w, h, goth, now, 1);
    g.globalCompositeOperation = 'lighter';
    const home = [w / 2, h * (300 / 844)];
    let head = null, hr = 30;
    if (t < 2.0) {
      const k = t / 2.0; const u = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      head = bez(u, w, h);
      const prev = prevHead || head;
      for (let i = 0; i < 14; i++) {
        const f = Math.random();
        parts.push({ x: prev[0] + (head[0] - prev[0]) * f + (Math.random() - 0.5) * 3, y: prev[1] + (head[1] - prev[1]) * f + (Math.random() - 0.5) * 3, vx: (Math.random() - 0.5) * 0.5, vy: (Math.random() - 0.5) * 0.5 + (goth ? -0.3 : 0.06), life: 0, max: 0.6 + Math.random() * 1.1, r: 0.5 + Math.random() * 1.8 });
      }
      prevHead = head;
    } else {
      if (!burst) {
        burst = true;
        for (let i = 0; i < 110; i++) { const an = Math.random() * 6.283, sp = 0.8 + Math.random() * 3.6; parts.push({ x: home[0], y: home[1], vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, life: 0, max: 0.6 + Math.random() * 1.0, r: 0.8 + Math.random() * 2 }); }
      }
      if (!cardShown) { cardShown = true; onCard && onCard(); }
      head = home; hr = 18 + 4 * Math.sin(now * 0.004);
      // ara sıra çevresinden küçük kıvılcım
      if (Math.random() < 0.35) { const an = Math.random() * 6.283; parts.push({ x: home[0], y: home[1], vx: Math.cos(an) * 0.6, vy: Math.sin(an) * 0.6 - 0.2, life: 0, max: 0.8 + Math.random(), r: 0.6 + Math.random() }); }
    }
    const step = dt * 60, keep = [];
    for (const p of parts) {
      p.life += dt; if (p.life >= p.max) continue;
      p.x += p.vx * step; p.y += p.vy * step; p.vx *= Math.pow(0.975, step); p.vy *= Math.pow(0.975, step);
      if (goth) p.vy -= 0.004 * step;
      const k = 1 - p.life / p.max;
      let col;
      if (goth) { const m = p.life / p.max; col = [Math.round(120 + 40 * m), Math.round(255 - 140 * m), Math.round(220 + 35 * m)]; } else col = [232, 194, 122];
      g.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${(k * 0.85).toFixed(3)})`;
      g.beginPath(); g.arc(p.x, p.y, p.r * (0.4 + k * 0.6), 0, 6.283); g.fill();
      keep.push(p);
    }
    parts = keep;
    if (head) {
      const fl = goth ? 0.85 + 0.3 * Math.abs(Math.sin(now * 0.013) * Math.sin(now * 0.007)) : 1;
      const R = hr * fl;
      const hg = g.createRadialGradient(head[0], head[1], 0, head[0], head[1], R * 2.4);
      hg.addColorStop(0, `rgba(${glow.join(',')},0.55)`); hg.addColorStop(0.35, `rgba(${glow.join(',')},0.18)`); hg.addColorStop(1, `rgba(${glow.join(',')},0)`);
      g.fillStyle = hg; g.beginPath(); g.arc(head[0], head[1], R * 2.4, 0, 6.283); g.fill();
      g.fillStyle = goth ? 'rgba(239,255,251,1)' : 'rgba(255,247,224,1)';
      g.beginPath(); g.arc(head[0], head[1], 4.2, 0, 6.283); g.fill();
    }
    g.globalCompositeOperation = 'source-over';
    raf = requestAnimationFrame(frame);
  };

  if (reduce()) {
    const { g, w, h } = fit(canvas);
    paintSky(g, w, h, goth, 4000, 1);
    onCard && onCard();
    return () => {};
  }
  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}
