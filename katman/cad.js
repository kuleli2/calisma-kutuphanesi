// Çizim görüntüleyici: kaydırma, yakınlaştırma, katmanlar, paftalar, ölçme.
import { el, icon, num } from './ui.js';

export async function openCad(file, host, bar, signal, note) {
  const buffer = await file.arrayBuffer();
  const worker = new Worker(new URL('./cad-worker.js', import.meta.url), { type: 'module' });
  signal.addEventListener('abort', () => worker.terminate());
  const head = new TextDecoder('latin1').decode(new Uint8Array(buffer, 0, Math.min(6, buffer.byteLength)));
  const res = await new Promise((ok, no) => {
    worker.onmessage = (e) => ok(e.data);
    worker.onerror = (e) => { console.error(e.message); no(new Error('Bu çizim okunamadı. Dosya bozuk ya da desteklenmeyen bir sürüm olabilir.')); };
    worker.postMessage({ buffer, dxf: !/^AC10/.test(head) }, [buffer]);
  });
  worker.terminate();
  if (!res.ok) throw new Error('Bu çizim okunamadı. Dosya bozuk ya da desteklenmeyen bir sürüm olabilir.');
  const D = res.out;
  if (!D.spaces.some((s) => s.groups.length || s.texts.length || s.hatches.length || s.views.length)) throw new Error('Çizimde gösterilebilecek bir nesne bulunamadı.');

  let dark = true, cur = 0, view, measuring = false, pts = [], hover = null;
  const cv = el('canvas', { class: 'cad' }), ctx = cv.getContext('2d', { alpha: false });
  const readout = el('output', { class: 'readout', hidden: true });
  const panel = el('div', { class: 'panel', hidden: true });
  host.append(cv, readout, panel);
  host.classList.add('fixed');
  const paper = (c) => { const r = c >> 16, g = (c >> 8) & 255, b = c & 255, l = 0.3 * r + 0.59 * g + 0.11 * b; const k = l > 140 ? 125 / l : 1; return [r, g, b].map((v) => Math.round(v * k)).reduce((a, v) => a * 256 + v, 0); };
  const css = (c) => !dark && c > 0 && c !== 0xffffff ? '#' + paper(c).toString(16).padStart(6, '0') : c === -1 ? (dark ? '#fff' : '#000') : (!dark && c === 0xffffff) || (dark && c === 0) ? (dark ? '#fff' : '#000') : '#' + c.toString(16).padStart(6, '0');
  const bg = () => dark ? '#1c2024' : '#ffffff';

  /* her parça için sınır kutusu, görünmeyeni atlamak için */
  for (const s of D.spaces) {
    for (const g of s.groups) {
      const n = g.start.length - 1, b = g.box = new Float64Array(n * 4);
      for (let i = 0; i < n; i++) {
        let a = Infinity, c = Infinity, A = -Infinity, C = -Infinity;
        for (let j = g.start[i]; j < g.start[i + 1]; j++) { const x = g.pts[2 * j], y = g.pts[2 * j + 1]; if (x < a) a = x; if (x > A) A = x; if (y < c) c = y; if (y > C) C = y; }
        b[4 * i] = a; b[4 * i + 1] = c; b[4 * i + 2] = A; b[4 * i + 3] = C;
      }
    }
    for (const h of s.hatches) {
      let a = Infinity, c = Infinity, A = -Infinity, C = -Infinity;
      for (const r of h.rings) for (let j = 0; j < r.length; j += 2) { a = Math.min(a, r[j]); A = Math.max(A, r[j]); c = Math.min(c, r[j + 1]); C = Math.max(C, r[j + 1]); }
      h.box = [a, c, A, C];
    }
  }

  const size = () => [cv.clientWidth || 1, cv.clientHeight || 1];
  let dpr = 1;
  function fit() {
    const [w, h] = size(), b = D.spaces[cur].box, bw = b[2] - b[0] || 1, bh = b[3] - b[1] || 1;
    const k = Math.min(w / bw, h / bh) * 0.94;
    view = { k, x: w / 2 - (b[0] + b[2]) / 2 * k, y: h / 2 + (b[1] + b[3]) / 2 * k };
  }
  const toWorld = (px, py) => [(px - view.x) / view.k, (view.y - py) / view.k];

  // m: dünya -> cihaz pikseli
  function paint(c, s, m, clip, deadline) {
    const k = Math.hypot(m[0], m[1]);
    const seen = (a, b, d, e) => {
      if (m[1] || m[2]) return true;
      const x0 = m[0] * a + m[4], x1 = m[0] * d + m[4], y0 = m[3] * e + m[5], y1 = m[3] * b + m[5];
      return x1 >= clip[0] && x0 <= clip[2] && y1 >= clip[1] && y0 <= clip[3];
    };
    const trace = (r) => { for (let j = 0; j < r.length; j += 2) { const x = m[0] * r[j] + m[2] * r[j + 1] + m[4], y = m[1] * r[j] + m[3] * r[j + 1] + m[5]; j ? c.lineTo(x, y) : c.moveTo(x, y); } c.closePath(); };
    for (const h of s.hatches) {
      if (!D.layers[h.layer].on || !seen(...h.box)) continue;
      c.beginPath(); h.rings.forEach(trace);
      if (!h.lines) { c.fillStyle = css(h.color); c.fill('evenodd'); continue; }
      c.save(); c.clip('evenodd'); c.strokeStyle = css(h.color); c.lineWidth = dpr * 0.7;
      const H = Math.hypot(h.m[0], h.m[1]);
      for (const [ang, bx, by, ox, oy, dash] of h.lines) {
        const dx = Math.cos(ang), dy = Math.sin(ang), gap = Math.abs(-dy * ox + dx * oy);
        if (!(gap * H * k > 2.5 * dpr)) { c.globalAlpha = 0.18; c.fillStyle = css(h.color); c.beginPath(); h.rings.forEach(trace); c.fill('evenodd'); c.globalAlpha = 1; continue; }
        // kutunun köşelerini tarama eksenine çevir
        const im = inv(h.m), P = [[h.box[0], h.box[1]], [h.box[2], h.box[1]], [h.box[0], h.box[3]], [h.box[2], h.box[3]]].map(([x, y]) => [im[0] * x + im[2] * y + im[4] - bx, im[1] * x + im[3] * y + im[5] - by]);
        const sg = Math.sign(-dy * ox + dx * oy), v = P.map(([x, y]) => (-dy * x + dx * y) / gap * sg), u = P.map(([x, y]) => dx * x + dy * y);
        const n0 = Math.floor(Math.min(...v)), n1 = Math.ceil(Math.max(...v)), along = dx * ox + dy * oy;
        if (n1 - n0 > 3000) continue;
        const pat = dash.map((d) => Math.max(Math.abs(d) * H * k, d === 0 ? dpr : 0)); 
        c.setLineDash(pat.length && pat.reduce((a, b) => a + b, 0) > 4 ? (pat.length % 2 ? [...pat, 0] : pat) : []);
        const per = dash.reduce((a, d) => a + Math.abs(d), 0) || 1;
        c.beginPath();
        for (let i = n0; i <= n1; i++) {
          const sx = bx + ox * i, sy = by + oy * i, from = Math.floor((Math.min(...u) - along * i) / per) * per, to = Math.max(...u) - along * i;
          for (const [q, f] of [[from, 'moveTo'], [to, 'lineTo']]) {
            const x = sx + dx * q, y = sy + dy * q, X = h.m[0] * x + h.m[2] * y + h.m[4], Y = h.m[1] * x + h.m[3] * y + h.m[5];
            c[f](m[0] * X + m[2] * Y + m[4], m[1] * X + m[3] * Y + m[5]);
          }
        }
        c.stroke();
      }
      c.restore(); c.setLineDash([]);
    }
    c.lineWidth = dpr; c.lineJoin = 'round'; c.lineCap = 'round';
    for (const g of s.groups) {
      if (!D.layers[g.layer].on) continue;
      const col = css(g.color); c.strokeStyle = c.fillStyle = col;
      const dash = g.dash.map((d) => Math.max(Math.abs(d) * k, dpr)), sum = dash.reduce((a, b) => a + b, 0);
      c.setLineDash(!g.fill && dash.length > 1 && sum > 6 * dpr ? dash : []);
      const { pts: p, start, box } = g; let n = 0;
      c.beginPath();
      for (let i = 0; i + 1 < start.length; i++) {
        const a = box[4 * i], b = box[4 * i + 1], d = box[4 * i + 2], e = box[4 * i + 3];
        if (!seen(a, b, d, e)) continue;
        const j0 = start[i], j1 = start[i + 1];
        const x0 = m[0] * p[2 * j0] + m[2] * p[2 * j0 + 1] + m[4], y0 = m[1] * p[2 * j0] + m[3] * p[2 * j0 + 1] + m[5];
        c.moveTo(x0, y0);
        if ((d - a + e - b) * k < 0.8) { c.lineTo(x0 + 0.8, y0); n++; }
        else {
          let lx = x0, ly = y0;
          for (let j = j0 + 1; j < j1; j++) {
            const x = m[0] * p[2 * j] + m[2] * p[2 * j + 1] + m[4], y = m[1] * p[2 * j] + m[3] * p[2 * j + 1] + m[5];
            if (j < j1 - 1 && Math.abs(x - lx) + Math.abs(y - ly) < 0.7) continue;
            c.lineTo(x, y); lx = x; ly = y; n++;
          }
          if (g.fill) c.closePath();
        }
        if (n > 4000) { g.fill ? (c.fill(), c.stroke()) : c.stroke(); c.beginPath(); n = 0; if (deadline && performance.now() > deadline) break; }
      }
      g.fill ? (c.fill(), c.stroke()) : c.stroke();
    }
    c.setLineDash([]); c.textBaseline = 'alphabetic';
    for (const t of s.texts) {
      if (!D.layers[t.layer].on) continue;
      const q = [m[0] * t.m[0] + m[2] * t.m[1], m[1] * t.m[0] + m[3] * t.m[1], m[0] * t.m[2] + m[2] * t.m[3], m[1] * t.m[2] + m[3] * t.m[3], m[0] * t.m[4] + m[2] * t.m[5] + m[4], m[1] * t.m[4] + m[3] * t.m[5] + m[5]];
      const hp = Math.hypot(q[2], q[3]) * t.h, r = hp * t.s.length + hp;
      if (hp < 1.8 * dpr || q[4] + r < clip[0] || q[4] - r > clip[2] || q[5] + r < clip[1] || q[5] - r > clip[3]) continue;
      // 100 birimlik yazıdan ölçeklenir; büyük harf yüksekliği yazı boyunun ~0.716'sıdır
      const f = t.h / 71.6;
      c.setTransform(q[0] * f * t.wf, q[1] * f * t.wf, -q[2] * f, -q[3] * f, q[4], q[5]);
      c.font = '100px Arial, "Liberation Sans", sans-serif'; c.fillStyle = css(t.color);
      c.textAlign = ['left', 'center', 'right'][t.ha];
      c.fillText(t.s, 0, [0, -21, 36, 72][t.va] || 0);
      c.setTransform(1, 0, 0, 1, 0, 0);
    }
  }
  const inv = (m) => { const d = m[0] * m[3] - m[1] * m[2] || 1; return [m[3] / d, -m[1] / d, -m[2] / d, m[0] / d, (m[2] * m[5] - m[3] * m[4]) / d, (m[1] * m[4] - m[0] * m[5]) / d]; };

  const buf = document.createElement('canvas'), bx = buf.getContext('2d', { alpha: false });
  let bufView = null;
  function render() {
    const [w, h] = size();
    dpr = Math.min(devicePixelRatio || 1, 2.5);
    buf.width = cv.width = Math.round(w * dpr); buf.height = cv.height = Math.round(h * dpr);
    bx.fillStyle = bg(); bx.fillRect(0, 0, buf.width, buf.height);
    const s = D.spaces[cur], m = [view.k * dpr, 0, 0, -view.k * dpr, view.x * dpr, view.y * dpr], full = [0, 0, buf.width, buf.height];
    for (const v of s.views) {
      if (!v.plan) continue;
      const c = Math.cos(v.a), n = Math.sin(v.a);
      // model -> pafta
      const t = [c * v.s, n * v.s, -n * v.s, c * v.s, v.x - v.cx * v.s - (c * v.tx - n * v.ty) * v.s, v.y - v.cy * v.s - (n * v.tx + c * v.ty) * v.s];
      const M = [m[0] * t[0], m[3] * t[1], m[0] * t[2], m[3] * t[3], m[0] * t[4] + m[4], m[3] * t[5] + m[5]];
      const r = [m[0] * (v.x - v.w / 2) + m[4], m[3] * (v.y + v.h / 2) + m[5], v.w * m[0], v.h * m[0]];
      bx.save(); bx.beginPath(); bx.rect(...r); bx.clip();
      paint(bx, D.spaces[0], M, [Math.max(0, r[0]), Math.max(0, r[1]), Math.min(full[2], r[0] + r[2]), Math.min(full[3], r[1] + r[3])]);
      bx.restore();
    }
    paint(bx, s, m, full);
    bufView = { ...view }; blit();
  }
  function blit() {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = bg(); ctx.fillRect(0, 0, cv.width, cv.height);
    const r = view.k / bufView.k;
    ctx.drawImage(buf, (view.x - bufView.x * r) * dpr, (view.y - bufView.y * r) * dpr, buf.width * r, buf.height * r);
    if (measuring) overlay();
  }
  let timer, raf;
  const move = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(blit); clearTimeout(timer); timer = setTimeout(render, 130); };

  /* ölçme */
  function snap(px, py) {
    const s = D.spaces[cur], [wx, wy] = toWorld(px, py), R = 16 / view.k; let best = R, out = [wx, wy], hit = false;
    for (const g of s.groups) {
      if (!D.layers[g.layer].on) continue;
      for (let i = 0; i + 1 < g.start.length; i++) {
        const b = 4 * i;
        if (wx < g.box[b] - R || wx > g.box[b + 2] + R || wy < g.box[b + 1] - R || wy > g.box[b + 3] + R) continue;
        for (let j = g.start[i]; j < g.start[i + 1]; j++) { const d = Math.hypot(g.pts[2 * j] - wx, g.pts[2 * j + 1] - wy); if (d < best) { best = d; out = [g.pts[2 * j], g.pts[2 * j + 1]]; hit = true; } }
      }
    }
    return { p: out, hit };
  }
  function overlay() {
    const P = pts.map(([x, y]) => [(x * view.k + view.x) * dpr, (view.y - y * view.k) * dpr]);
    if (!P.length) return;
    ctx.strokeStyle = ctx.fillStyle = '#ff5a3c'; ctx.lineWidth = 2 * dpr; ctx.beginPath();
    P.forEach((p, i) => i ? ctx.lineTo(...p) : ctx.moveTo(...p)); ctx.stroke();
    P.forEach((p) => { ctx.beginPath(); ctx.arc(p[0], p[1], 5 * dpr, 0, 7); ctx.fill(); });
  }
  function report() {
    readout.hidden = !measuring;
    if (!measuring) return;
    if (pts.length < 2) { readout.textContent = pts.length ? 'Sonraki noktaya dokun' : 'İlk noktaya dokun'; return; }
    let L = 0, A = 0;
    for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    const [o] = pts; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; A += (p[0] - o[0]) * (q[1] - o[1]) - (q[0] - o[0]) * (p[1] - o[1]); });
    const a = pts.at(-2), b = pts.at(-1);
    readout.textContent = pts.length === 2 ? `${num(L)} ${D.units}  (ΔX ${num(Math.abs(b[0] - a[0]))}, ΔY ${num(Math.abs(b[1] - a[1]))})` : `Toplam ${num(L)} ${D.units}, kapalı alan ${num(Math.abs(A / 2))} ${D.units}²`;
  }

  /* dokunma ve fare */
  const P = new Map(); let gesture = null, moved = 0;
  const pos = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const zoomAt = (x, y, f) => { const k = view.k * f; if (!(k > 1e-9 && k < 1e9)) return; view = { k, x: x - (x - view.x) * f, y: y - (y - view.y) * f }; move(); };
  cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); P.set(e.pointerId, pos(e)); if (P.size === 1) moved = 0; gesture = null; panel.hidden = true; });
  cv.addEventListener('pointermove', (e) => {
    if (!P.has(e.pointerId)) return;
    const o = P.get(e.pointerId), n = pos(e); 
    if (P.size === 1) { moved += Math.hypot(n[0] - o[0], n[1] - o[1]); P.set(e.pointerId, n); if (moved > 6) { view.x += n[0] - o[0]; view.y += n[1] - o[1]; move(); } return; }
    P.set(e.pointerId, n); moved = 99;
    const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (gesture) { view.x += c[0] - gesture.c[0]; view.y += c[1] - gesture.c[1]; zoomAt(c[0], c[1], d / (gesture.d || 1)); }
    gesture = { d, c };
  });
  const up = (e) => {
    if (!P.delete(e.pointerId)) return; gesture = null;
    if (e.type === 'pointerup' && measuring && moved <= 6 && !P.size) { pts.push(snap(...pos(e)).p); report(); blit(); }
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', (e) => { e.preventDefault(); zoomAt(...pos(e), Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015))); }, { passive: false });
  cv.addEventListener('dblclick', () => { if (!measuring) { fit(); render(); } });

  /* araç çubuğu */
  const btn = (name, ic, fn) => el('button', { type: 'button', title: name, 'aria-label': name, onclick: fn }, icon(ic));
  const mb = btn('Ölç', 'ruler', () => { measuring = !measuring; pts = []; mb.setAttribute('aria-pressed', measuring); undo.hidden = !measuring; report(); blit(); });
  const undo = btn('Son noktayı sil', 'undo', () => { pts.pop(); report(); blit(); }); undo.hidden = true;
  if (D.spaces.length > 1) {
    const sel = el('select', { 'aria-label': 'Pafta', onchange: () => { cur = +sel.value; pts = []; report(); fit(); render(); } }, ...D.spaces.map((s, i) => el('option', { value: i }, s.name)));
    bar.append(sel);
  }
  bar.append(btn('Tümünü sığdır', 'fit', () => { fit(); render(); }),
    btn('Katmanlar', 'layers', () => { panel.hidden = !panel.hidden; }), mb, undo,
    btn('Zemin rengi', 'contrast', () => { dark = !dark; render(); swatches(); }));
  const rows = D.layers.map((l, i) => ({ l, i })).filter((x) => x.l.used).sort((a, b) => a.l.name.localeCompare(b.l.name, 'tr', { numeric: true })).map(({ l }) => {
    const sw = el('i'), cb = el('input', { type: 'checkbox', onchange: () => { l.on = cb.checked; render(); } }); cb.checked = l.on;
    return { l, sw, cb, node: el('label', {}, cb, sw, el('span', {}, l.name)) };
  });
  const swatches = () => rows.forEach((r) => { r.sw.style.background = css(r.l.color); r.sw.parentNode.parentNode.style.setProperty('--cad', bg()); });
  const all = (v) => { rows.forEach((r) => { r.l.on = r.cb.checked = v; }); render(); };
  panel.append(el('div', { class: 'row' }, el('b', {}, `Katmanlar (${rows.length})`), el('button', { type: 'button', onclick: () => all(true) }, 'Hepsi'), el('button', { type: 'button', onclick: () => all(false) }, 'Hiçbiri')), el('div', { class: 'list' }, ...rows.map((r) => r.node)));
  swatches();

  if (D.truncated) note('Çizim çok büyük olduğu için bir kısmı gösterilmiyor.');
  const sk = Object.entries(D.skipped).filter(([k]) => k !== 'WIPEOUT');
  if (sk.length) note(`Gösterilemeyen nesneler var: ${sk.map(([k, v]) => `${v} ${k}`).join(', ')}.`);
  let first = true;
  const ro = new ResizeObserver(() => { if (!cv.clientWidth) return; if (first) { fit(); first = false; } render(); });
  ro.observe(cv); signal.addEventListener('abort', () => { ro.disconnect(); clearTimeout(timer); });
}
