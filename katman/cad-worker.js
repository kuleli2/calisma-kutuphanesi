// DWG / DXF dosyasını okur ve çizilebilir düz geometriye çevirir. Ağ erişimi yoktur.
import { LibreDwg } from './vendor/libredwg-web.js';

const MAX_POINTS = 6_000_000;
const TAU = Math.PI * 2;
let engine;

self.onmessage = async ({ data }) => {
  try {
    engine ??= await LibreDwg.create(new URL('./vendor', import.meta.url).href);
    const raw = engine.dwg_read_data(data.buffer, data.dxf ? 1 : 0);
    if (!raw) throw new Error('okunamadı');
    const db = engine.convert(raw);
    try { engine.dwg_free(raw); } catch { /* bellek işçi kapanınca zaten boşalır */ }
    const out = flatten(db);
    self.postMessage({ ok: true, out }, out.transfer);
  } catch (e) {
    self.postMessage({ ok: false, error: String(e?.message || e) });
  }
};

/* ---------- matris: [a,b,c,d,e,f] ---------- */
const I = [1, 0, 0, 1, 0, 0];
const mul = (m, n) => [
  m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5],
];
const flipped = (e) => (e.extrusionDirection?.z ?? 1) < -0.5;
const FLIP = [-1, 0, 0, 1, 0, 0];

/* ---------- renk ---------- */
const FIXED = [0, 0xff0000, 0xffff00, 0x00ff00, 0x00ffff, 0x0000ff, 0xff00ff, -1, 0x808080, 0xc0c0c0];
function aci(i) {
  if (i < 10) return FIXED[i];
  if (i >= 250) return [0x333333, 0x505050, 0x696969, 0x828282, 0xbebebe, 0xffffff][i - 250] ?? -1;
  const v = [255, 204, 153, 127, 76][(i % 10) >> 1], pale = i % 2;
  const h = (Math.floor(i / 10) - 1) / 4, k = Math.floor(h) % 6, f = h - Math.floor(h);
  const rgb = [[1, f, 0], [1 - f, 1, 0], [0, 1, f], [0, 1 - f, 1], [f, 0, 1], [1, 0, 1 - f]][k];
  const [r, g, b] = rgb.map((c) => Math.round(v * (pale ? 0.5 + c / 2 : c)));
  return (r << 16) | (g << 8) | b;
}
// -1: ön plan rengi (zemine göre siyah ya da beyaz)
const layerColor = (l) => {
  if (!l) return -1;
  if (l.colorIndex > 0 && l.colorIndex < 256) return aci(l.colorIndex);
  return l.color != null && l.color !== 0xffffff ? l.color : -1;
};

/* ---------- eğriler ---------- */
function arcPts(cx, cy, r, a0, a1, ccw = true) {
  let s = a1 - a0;
  if (ccw) { while (s <= 1e-9) s += TAU; while (s > TAU + 1e-9) s -= TAU; }
  else { while (s >= -1e-9) s -= TAU; while (s < -TAU - 1e-9) s += TAU; }
  const n = Math.max(3, Math.ceil(Math.abs(s) / TAU * 96)), o = [];
  for (let i = 0; i <= n; i++) { const a = a0 + s * i / n; o.push(cx + r * Math.cos(a), cy + r * Math.sin(a)); }
  return o;
}
function ellPts(c, mx, my, ratio, a0, a1, ccw = true) {
  let s = a1 - a0;
  if (ccw) { while (s <= 1e-9) s += TAU; while (s > TAU + 1e-9) s -= TAU; }
  else { while (s >= -1e-9) s -= TAU; while (s < -TAU - 1e-9) s += TAU; }
  const n = Math.max(4, Math.ceil(Math.abs(s) / TAU * 64)), o = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + s * i / n, x = Math.cos(a), y = Math.sin(a) * ratio;
    o.push(c.x + mx * x - my * y, c.y + my * x + mx * y);
  }
  return o;
}
function bulgePts(v, closed) {
  const o = [], n = v.length;
  if (!n) return o;
  o.push(v[0].x, v[0].y);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p = v[i], q = v[(i + 1) % n], b = p.bulge || 0;
    const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy);
    if (Math.abs(b) > 1e-6 && d > 0) {
      const k = (1 - b * b) / (4 * b), cx = (p.x + q.x) / 2 - dy * k, cy = (p.y + q.y) / 2 + dx * k;
      const a0 = Math.atan2(p.y - cy, p.x - cx), th = 4 * Math.atan(b), r = Math.hypot(p.x - cx, p.y - cy);
      const m = Math.max(2, Math.ceil(Math.abs(th) / TAU * 96));
      for (let j = 1; j < m; j++) o.push(cx + r * Math.cos(a0 + th * j / m), cy + r * Math.sin(a0 + th * j / m));
    }
    o.push(q.x, q.y);
  }
  return o;
}
function splinePts(deg, knots, cp, fit, closed) {
  const o = [];
  if (cp?.length > deg && knots?.length >= cp.length + deg + 1) {
    const lo = knots[deg], hi = knots[cp.length], n = Math.min(400, Math.max(12, cp.length * 8));
    for (let i = 0; i <= n; i++) {
      const u = i === n ? hi : lo + (hi - lo) * i / n;
      let k = deg;
      while (k < cp.length - 1 && u >= knots[k + 1]) k++;
      const d = [];
      for (let j = 0; j <= deg; j++) { const p = cp[j + k - deg], w = p.weight || 1; d.push([p.x * w, p.y * w, w]); }
      for (let r = 1; r <= deg; r++) for (let j = deg; j >= r; j--) {
        const i0 = j + k - deg, den = knots[i0 + deg - r + 1] - knots[i0], a = den ? (u - knots[i0]) / den : 0;
        for (let c = 0; c < 3; c++) d[j][c] = (1 - a) * d[j - 1][c] + a * d[j][c];
      }
      o.push(d[deg][0] / d[deg][2], d[deg][1] / d[deg][2]);
    }
    return o;
  }
  const f = fit?.length ? fit : cp || [], n = f.length;
  if (n < 3) { f.forEach((p) => o.push(p.x, p.y)); return o; }
  const at = (i) => closed ? f[(i + n) % n] : f[Math.max(0, Math.min(n - 1, i))];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let j = 0; j < 12; j++) {
      const t = j / 12, t2 = t * t, t3 = t2 * t;
      for (const x of ['x', 'y']) o.push(0.5 * (2 * b[x] + (c[x] - a[x]) * t + (2 * a[x] - 5 * b[x] + 4 * c[x] - d[x]) * t2 + (3 * b[x] - a[x] - 3 * c[x] + d[x]) * t3));
    }
  }
  const e = at(closed ? 0 : n - 1); o.push(e.x, e.y);
  return o;
}

/* ---------- yazı ---------- */
const unesc = (s) => s
  .replace(/\\U\+([0-9A-Fa-f]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
  .replace(/%%d/gi, '°').replace(/%%p/gi, '±').replace(/%%c/gi, 'Ø').replace(/%%[uok]/gi, '').replace(/%%%/g, '%')
  .replace(/%%(\d{3})/g, (_, d) => String.fromCharCode(+d));
function mtextLines(s) {
  return unesc(String(s || ''))
    .replace(/\\\\/g, '\u0001').replace(/\\\{/g, '\u0002').replace(/\\\}/g, '\u0003')
    .replace(/\\S([^;]*?)[\^#/]([^;]*);/g, (_, a, b) => b.trim() ? `${a}/${b}` : a)
    .replace(/\\[PXN]|\^J|\r?\n/g, '\n').replace(/\\~/g, '\u00a0')
    .replace(/\\[ACcFfHhKkQTWp][^;\\{}]*;/g, '').replace(/\\[LlOoKk]/g, '').replace(/[{}]/g, '').replace(/\^I/g, '    ')
    .replace(/\u0001/g, '\\').replace(/\u0002/g, '{').replace(/\u0003/g, '}').split('\n');
}
function wrap(lines, h, width) {
  if (!(width > h)) return lines;
  const max = Math.max(2, Math.floor(width / (h * 0.86))), out = [];
  for (const l of lines) {
    if (l.length <= max) { out.push(l); continue; }
    let cur = '';
    for (const w of l.split(' ')) { if (cur && (cur + ' ' + w).length > max) { out.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; }
    out.push(cur);
  }
  return out;
}

/* ---------- düzleştirme ---------- */
function flatten(db) {
  const T = db.tables, layers = [], layerIx = new Map();
  for (const l of T.LAYER.entries) {
    layerIx.set(l.name.toUpperCase(), layers.length);
    layers.push({ name: l.name, color: layerColor(l), on: !l.off && !l.frozen, ltype: l.lineType });
  }
  const layerOf = (n) => {
    const k = String(n ?? '0').toUpperCase();
    if (!layerIx.has(k)) { layerIx.set(k, layers.length); layers.push({ name: n || '0', color: -1, on: true }); }
    return layerIx.get(k);
  };
  const lts = new Map(T.LTYPE.entries.map((l) => [l.name.toUpperCase(), (l.pattern || []).map((p) => p.elementLength ?? p.length ?? 0)]));
  const ltscale = db.header.LTSCALE || 1;
  const styles = new Map(T.STYLE.entries.map((s) => [s.name.toUpperCase(), s]));
  const blocks = new Map(T.BLOCK_RECORD.entries.map((b) => [b.name.toUpperCase(), b]));
  const zero = layerOf('0');
  let total = 0, truncated = false;
  const skipped = {};

  function space(entities) {
    const groups = new Map(), texts = [], hatches = [], views = [];
    const group = (layer, color, dash, fill) => {
      const key = `${layer}|${color}|${dash.join(',')}|${fill ? 1 : 0}`;
      let g = groups.get(key);
      if (!g) groups.set(key, g = { layer, color, dash, fill, pts: [], start: [0] });
      return g;
    };
    const path = (st, m, p, fill = false) => {
      if (p.length < 2) return;
      if (total > MAX_POINTS) { truncated = true; return; }
      const g = group(st.layer, st.color, fill ? [] : st.dash, fill);
      for (let i = 0; i < p.length; i += 2) {
        const x = m[0] * p[i] + m[2] * p[i + 1] + m[4], y = m[1] * p[i] + m[3] * p[i + 1] + m[5];
        if (!Number.isFinite(x) || !Number.isFinite(y)) { g.pts.length = g.start.at(-1) * 2; return; }
        g.pts.push(x, y);
      }
      total += p.length / 2;
      g.start.push(g.pts.length / 2);
    };
    const text = (st, m, s, x, y, h, rot, ha, va, wf = 1) => {
      s = s.replace(/\s+$/, '');
      if (!s || !(h > 0)) return;
      const c = Math.cos(rot), n = Math.sin(rot), t = mul(m, [c, n, -n, c, x, y]);
      if (t.every(Number.isFinite)) texts.push({ layer: st.layer, color: st.color, s, h, ha, va, wf, m: t });
    };
    const mtext = (st, m, s, p, h, rot, att, width, ls = 1) => {
      const lines = wrap(mtextLines(s), h, width), step = h * 5 / 3 * (ls || 1), a = (att || 1) - 1;
      const ha = a % 3, row = Math.floor(a / 3), full = h + step * (lines.length - 1);
      const y0 = row === 0 ? -h : row === 1 ? full / 2 - h : full - h;
      const c = Math.cos(rot), n = Math.sin(rot);
      lines.forEach((l, i) => { const dy = y0 - step * i; text(st, m, l, p.x - n * dy, p.y + c * dy, h, rot, ha, 0); });
    };
    const rings = (h) => (h.boundaryPaths || []).map((b) => {
      if (b.vertices) return bulgePts(b.vertices, true);
      const o = [];
      for (const e of b.edges || []) {
        let p;
        if (e.type === 1) p = [e.start.x, e.start.y, e.end.x, e.end.y];
        else if (e.type === 2) p = e.isCCW === false || e.isCCW === 0 ? arcPts(e.center.x, e.center.y, e.radius, -e.startAngle, -e.endAngle, false) : arcPts(e.center.x, e.center.y, e.radius, e.startAngle, e.endAngle);
        else if (e.type === 3) {
          const cc = !(e.isCCW === false || e.isCCW === 0);
          p = ellPts(e.center, e.end.x, e.end.y, e.lengthOfMinorAxis, cc ? e.startAngle : -e.startAngle, cc ? e.endAngle : -e.endAngle, cc);
        } else if (e.type === 4) p = splinePts(e.degree, e.knots, e.controlPoints, e.fitDatum, false);
        if (!p?.length) continue;
        // kenar ters yönde kayıtlıysa çevir
        if (o.length) {
          const x = o.at(-2), y = o.at(-1);
          if (Math.hypot(p.at(-2) - x, p.at(-1) - y) + 1e-9 < Math.hypot(p[0] - x, p[1] - y)) {
            const r = []; for (let i = p.length - 2; i >= 0; i -= 2) r.push(p[i], p[i + 1]); p = r;
          }
        }
        for (const v of p) o.push(v);
      }
      return o;
    }).filter((r) => r.length >= 6);

    const style = (e, inh) => {
      let layer = layerOf(e.layer);
      if (layer === zero && inh) layer = inh.layer;
      let color;
      if (e.color != null && e.colorIndex !== 0) color = e.color;
      else if (e.colorIndex === 0) color = inh ? inh.color : -1;
      else if (e.colorIndex > 0 && e.colorIndex < 256) color = aci(e.colorIndex);
      else color = layers[layer].color;
      let lt = (e.lineType || 'BYLAYER').toUpperCase(), dash;
      if (lt === 'BYBLOCK') dash = inh?.dash || [];
      else {
        if (lt === 'BYLAYER') lt = (layers[layer].ltype || '').toUpperCase();
        dash = (lts.get(lt) || []).map((d) => d * ltscale * (e.lineTypeScale || 1));
      }
      return { layer, color, dash };
    };
    const txt = (st, m, t) => {
      if (!t?.text) return;
      if (flipped(t)) m = mul(m, FLIP);
      const aligned = (t.halign || t.valign) && t.halign !== 3 && t.halign !== 5 && (t.endPoint?.x || t.endPoint?.y);
      const p = aligned ? t.endPoint : t.startPoint;
      const ha = [0, 1, 2, 0, 1, 0][t.halign] || 0, va = t.halign === 4 ? 2 : aligned ? t.valign || 0 : 0;
      text(st, m, unesc(t.text), p.x, p.y, t.textHeight, t.rotation || 0, ha, va, t.xScale || styles.get((t.styleName || '').toUpperCase())?.widthFactor || 1);
    };

    const draw = (list, m, inh, depth) => {
      for (const e of list) {
        if (e.isVisible === false) continue;
        const st = style(e, inh);
        const o = flipped(e) ? mul(m, FLIP) : m;
        switch (e.type) {
          case 'LINE': path(st, m, [e.startPoint.x, e.startPoint.y, e.endPoint.x, e.endPoint.y]); break;
          case 'CIRCLE': path(st, o, arcPts(e.center.x, e.center.y, e.radius, 0, TAU)); break;
          case 'ARC': path(st, o, arcPts(e.center.x, e.center.y, e.radius, e.startAngle, e.endAngle)); break;
          case 'ELLIPSE': path(st, m, ellPts(e.center, e.majorAxisEndPoint.x, e.majorAxisEndPoint.y, e.axisRatio * (flipped(e) ? -1 : 1), e.startAngle, e.endAngle)); break;
          case 'LWPOLYLINE': {
            const closed = !!(e.flag & 512) || !!(e.flag & 1), p = bulgePts(e.vertices, closed), w = e.constantWidth || 0;
            if (w > 0 && p.length >= 4) path(st, o, band(p, w), true); else path(st, o, p);
            break;
          }
          case 'POLYLINE2D': case 'POLYLINE3D': {
            const v = e.vertices.filter((x) => !(x.flag & 16));
            path(st, e.type === 'POLYLINE2D' ? o : m, bulgePts(v, !!(e.flag & 1))); break;
          }
          case 'SPLINE': path(st, m, splinePts(e.degree, e.knots, e.controlPoints, e.fitPoints, !!(e.flag & 1))); break;
          case 'POINT': path(st, m, [e.position.x, e.position.y, e.position.x, e.position.y]); break;
          case 'SOLID': case 'TRACE': {
            const [a, b, c, d] = [e.corner1, e.corner2, e.corner3, e.corner4 || e.corner3];
            path(st, o, [a.x, a.y, b.x, b.y, d.x, d.y, c.x, c.y], true); break;
          }
          case '3DFACE': {
            const c = [e.corner1, e.corner2, e.corner3, e.corner4 || e.corner3, e.corner1];
            path(st, m, c.flatMap((p) => [p.x, p.y])); break;
          }
          case 'TEXT': txt(st, m, e); break;
          case 'ATTRIB': case 'ATTDEF':
            if (e.flags & 1 || (e.type === 'ATTDEF' && inh) || (e.type === 'ATTRIB' && !inh?.attr)) break;
            if (e.mtext?.text) mtext(st, m, e.mtext.text, e.mtext.insertionPoint, e.text.textHeight, e.text.rotation || 0, e.mtext.attachmentPoint, 0);
            else txt(st, m, e.type === 'ATTDEF' ? { ...e.text, text: e.tag } : e.text);
            break;
          case 'MTEXT': {
            const d = e.direction, rot = d && (d.x || d.y) ? Math.atan2(d.y, d.x) : e.rotation || 0;
            mtext(st, m, e.text, e.insertionPoint, e.textHeight, rot, e.attachmentPoint, e.rectWidth, e.lineSpacing); break;
          }
          case 'TOLERANCE': mtext(st, m, e.text, e.insertionPoint, 2.5, 0, 1, 0); break;
          case 'LEADER': path(st, m, e.isSpline ? splinePts(3, [], [], e.vertices, false) : e.vertices.flatMap((p) => [p.x, p.y])); break;
          case 'MULTILEADER': {
            for (const s of e.leaderSections || []) for (const l of s.leaderLines || []) {
              const p = (l.vertices || []).flatMap((v) => [v.x, v.y]), q = s.lastLeaderLinePoint;
              if (q) p.push(q.x, q.y);
              path(st, m, p);
            }
            if (e.textContent && e.textAnchor) mtext(st, m, e.textContent, e.textAnchor, e.textHeight, e.textRotation || 0, e.textAttachmentPoint, e.textWidth);
            break;
          }
          case 'MLINE': {
            const n = e.numberOfLines || 0;
            for (let k = 0; k < n; k++) {
              const p = e.vertices.flatMap((v) => { const q = v.lines[k]?.segmentParams?.[0] || 0; return [v.vertex.x + v.miterDirection.x * q, v.vertex.y + v.miterDirection.y * q]; });
              if (e.flags & 2) p.push(p[0], p[1]);
              path(st, m, p);
            }
            break;
          }
          case 'HATCH': {
            const r = rings(e);
            if (!r.length) break;
            if (e.definitionLines?.length > 0 && !e.solidFill) hatches.push({ layer: st.layer, color: st.color, rings: r.map((a) => apply(o, a)), m: o,
              lines: e.definitionLines.slice(0, 40).map((l) => [l.angle, l.base.x, l.base.y, l.offset.x, l.offset.y, l.dashLengths || []]) });
            else hatches.push({ layer: st.layer, color: st.color, rings: r.map((a) => apply(o, a)) });
            total += r.reduce((a, b) => a + b.length / 2, 0);
            break;
          }
          case 'INSERT': case 'ACAD_TABLE': case 'DIMENSION': {
            const b = blocks.get((e.name || '').toUpperCase());
            if (depth < 12 && b?.entities?.length) {
              if (e.type === 'DIMENSION') draw(b.entities, m, st, depth + 1);
              else {
                const p = e.insertionPoint || e.startPoint, d = e.directionVector;
                const rot = e.type === 'ACAD_TABLE' ? Math.atan2(d?.y || 0, d?.x || 1) : e.rotation || 0, c = Math.cos(rot), n = Math.sin(rot);
                const sx = e.xScale || 1, sy = e.yScale || 1, bp = b.basePoint || { x: 0, y: 0 };
                const R = e.type === 'INSERT' ? Math.min(400, e.rowCount || 1) : 1, C = e.type === 'INSERT' ? Math.min(400, e.columnCount || 1) : 1;
                for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) {
                  if (truncated) break;
                  const dx = j * (e.columnSpacing || 0), dy = i * (e.rowSpacing || 0);
                  const k = mul(o, [c, n, -n, c, p.x + c * dx - n * dy, p.y + n * dx + c * dy]);
                  draw(b.entities, mul(k, [sx, 0, 0, sy, -bp.x * sx, -bp.y * sy]), st, depth + 1);
                }
              }
            }
            if (e.attribs?.length) draw(e.attribs, m, { ...st, attr: true }, depth + 1);
            break;
          }
          case 'VIEWPORT': {
            const p = e.viewportCenter || e.center;
            if (e.viewportId > 1 && p && e.viewHeight > 0 && e.width > 0) {
              const dc = e.displayCenter, t = e.targetPoint || { x: 0, y: 0 }, a = e.twistAngle ?? e.viewTwistAngle ?? 0;
              views.push({ x: p.x, y: p.y, w: e.width, h: e.height, s: e.height / e.viewHeight, cx: dc.x, cy: dc.y, tx: t.x, ty: t.y, a, plan: Math.abs(e.viewDirection?.z ?? 1) > 0.99 * Math.hypot(e.viewDirection?.x || 0, e.viewDirection?.y || 0, e.viewDirection?.z ?? 1) });
            }
            break;
          }
          case 'RAY': case 'XLINE': break; // sonsuz yardımcı çizgi, görünümü bozmasın
          default: skipped[e.type || '?'] = (skipped[e.type || '?'] || 0) + 1;
        }
      }
    };
    draw(entities, I, null, 0);

    // Tek tek kopuk noktalar sığdırmayı bozmasın diye uçlar yüzdelikle kırpılır.
    const xs = [], ys = [], arr = [...groups.values()].filter((g) => g.start.length > 1);
    const add = (x, y) => { xs.push(x); ys.push(y); };
    let n = 0; for (const g of arr) n += g.start.length;
    const skip = Math.max(1, Math.floor(n / 40000)); let c = 0;
    for (const g of arr) if (layers[g.layer].on) for (let i = 0; i + 1 < g.start.length; i++) if (c++ % skip === 0) {
      let a = Infinity, b = Infinity, A = -Infinity, B = -Infinity;
      for (let j = g.start[i]; j < g.start[i + 1]; j++) { const x = g.pts[2 * j], y = g.pts[2 * j + 1]; if (x < a) a = x; if (x > A) A = x; if (y < b) b = y; if (y > B) B = y; }
      add(a, b); add(A, B);
    }
    texts.forEach((t) => layers[t.layer].on && add(t.m[4], t.m[5]));
    hatches.forEach((h) => layers[h.layer].on && h.rings.forEach((r) => add(r[0], r[1])));
    views.forEach((v) => { add(v.x - v.w / 2, v.y - v.h / 2); add(v.x + v.w / 2, v.y + v.h / 2); });
    return { groups: arr.map((g) => ({ layer: g.layer, color: g.color, dash: g.dash, fill: g.fill, pts: Float64Array.from(g.pts), start: Uint32Array.from(g.start) })), texts, hatches, views, box: bounds(xs, ys) };
  }

  const recs = T.BLOCK_RECORD.entries, byHandle = new Map(recs.map((b) => [b.handle, b]));
  const spaces = [];
  const model = recs.find((b) => /^\*MODEL_SPACE$/i.test(b.name));
  spaces.push({ name: 'Model', ...space(model?.entities?.length ? model.entities : db.entities.filter((e) => e.type !== 'ATTRIB' && e.type !== 'VIEWPORT')) });
  for (const l of [...(db.objects.LAYOUT || [])].sort((a, b) => a.tabOrder - b.tabOrder)) {
    const b = byHandle.get(l.paperSpaceTableId);
    if (!b || b === model) continue;
    const s = space(b.entities || []);
    if (s.groups.length || s.texts.length || s.views.length) spaces.push({ name: l.layoutName, ...s });
  }
  const used = new Set();
  for (const s of spaces) { s.groups.forEach((g) => used.add(g.layer)); s.texts.forEach((t) => used.add(t.layer)); s.hatches.forEach((t) => used.add(t.layer)); }
  const units = { 1: 'inç', 2: 'ft', 4: 'mm', 5: 'cm', 6: 'm', 7: 'km', 14: 'dm' }[db.header.INSUNITS] || 'birim';
  return { layers: layers.map((l, i) => ({ name: l.name, color: l.color, on: l.on, used: used.has(i) })), spaces, units, truncated, skipped, points: total,
    transfer: spaces.flatMap((s) => s.groups.flatMap((g) => [g.pts.buffer, g.start.buffer])) };
}
const apply = (m, a) => { const o = new Array(a.length); for (let i = 0; i < a.length; i += 2) { o[i] = m[0] * a[i] + m[2] * a[i + 1] + m[4]; o[i + 1] = m[1] * a[i] + m[3] * a[i + 1] + m[5]; } return o; };
function band(p, w) {
  const L = [], R = [], n = p.length / 2, h = w / 2;
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = p[2 * b] - p[2 * a], dy = p[2 * b + 1] - p[2 * a + 1], d = Math.hypot(dx, dy) || 1;
    L.push(p[2 * i] - dy / d * h, p[2 * i + 1] + dx / d * h); R.push([p[2 * i] + dy / d * h, p[2 * i + 1] - dx / d * h]);
  }
  for (const r of R.reverse()) L.push(r[0], r[1]);
  return L;
}
function bounds(xs, ys) {
  if (!xs.length) return [0, 0, 1, 1];
  const f = (a) => {
    a.sort((p, q) => p - q);
    let lo = a[0], hi = a.at(-1);
    if (a.length > 200) {
      const p = a[Math.floor(a.length * 0.01)], q = a[Math.floor(a.length * 0.99)], s = (q - p) || 1;
      if (p - lo > s * 3) lo = p; if (hi - q > s * 3) hi = q;
    }
    return [lo, hi];
  };
  const [a, c] = f(xs), [b, d] = f(ys);
  return [a, b, c, d];
}
