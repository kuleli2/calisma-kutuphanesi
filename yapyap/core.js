/* YapYap çekirdek: parça kataloğu, renkler, hazır modeller, doğrulama, envanter eşleştirme.
   Birimler: x,z = çivi (stud); y = plaka yüksekliği (tuğla = 3 plaka). */
(function (root) {
  'use strict';

  const COLORS = {
    white:     { tr: 'Beyaz',          hex: '#F2F3F2' },
    black:     { tr: 'Siyah',          hex: '#27292B' },
    red:       { tr: 'Kırmızı',        hex: '#C91A09' },
    darkred:   { tr: 'Bordo',          hex: '#720E0F' },
    orange:    { tr: 'Turuncu',        hex: '#FE8A18' },
    yellow:    { tr: 'Sarı',           hex: '#F5CD2F' },
    tan:       { tr: 'Bej',            hex: '#E4CD9E' },
    brown:     { tr: 'Kahverengi',     hex: '#6B3F26' },
    lime:      { tr: 'Fıstık yeşili',  hex: '#BBE90B' },
    green:     { tr: 'Yeşil',          hex: '#237841' },
    lightgreen:{ tr: 'Açık yeşil',     hex: '#4B9F4A' },
    azure:     { tr: 'Turkuaz',        hex: '#36AEBF' },
    lightblue: { tr: 'Açık mavi',      hex: '#9FC3E9' },
    blue:      { tr: 'Mavi',           hex: '#0055BF' },
    darkblue:  { tr: 'Lacivert',       hex: '#143A6B' },
    purple:    { tr: 'Mor',            hex: '#8E3F98' },
    pink:      { tr: 'Pembe',          hex: '#FC97AC' },
    lightgray: { tr: 'Açık gri',       hex: '#A0A5A9' },
    darkgray:  { tr: 'Koyu gri',       hex: '#6C6E68' },
    clear:     { tr: 'Şeffaf',         hex: '#DDEEFF', alpha: 0.55 }
  };

  const KIND = {
    brick: { h: 3, tr: 'tuğla' },
    plate: { h: 1, tr: 'plaka' },
    tile:  { h: 1, tr: 'karo (düz plaka)' },
    slope: { h: 3, tr: 'eğimli tuğla 45°' }
  };

  const SIZES = {
    brick: [[1,1],[1,2],[1,3],[1,4],[1,6],[1,8],[2,2],[2,3],[2,4],[2,6],[2,8]],
    plate: [[1,1],[1,2],[1,3],[1,4],[1,6],[1,8],[2,2],[2,3],[2,4],[2,6],[2,8],[4,4],[4,6],[4,8],[6,6],[6,8]],
    tile:  [[1,1],[1,2],[1,4],[2,2]],
    slope: [[2,1],[2,2],[2,4]]
  };

  const PARTS = {};
  const PART_IDS = [];
  for (const kind of Object.keys(SIZES)) {
    for (const [a, b] of SIZES[kind]) {
      const id = kind + '_' + a + 'x' + b;
      // slope_2xW: W genişlik (x), 2 derinlik (z). Diğerleri: AxB = A (x) × B (z).
      const w = kind === 'slope' ? b : a;
      const d = kind === 'slope' ? a : b;
      PARTS[id] = { id, kind, w, d, h: KIND[kind].h, name: a + '×' + b + ' ' + KIND[kind].tr };
      PART_IDS.push(id);
    }
  }

  const part = id => PARTS[id] || null;
  const key = (p, c) => p + '|' + c;
  const splitKey = k => { const i = k.indexOf('|'); return [k.slice(0, i), k.slice(i + 1)]; };

  // Döndürülmüş ayak izi
  function footprint(b) {
    const p = PARTS[b.p];
    return (b.r & 1) ? { fw: p.d, fd: p.w } : { fw: p.w, fd: p.d };
  }

  function cellsOf(b) {
    const p = PARTS[b.p], { fw, fd } = footprint(b), out = [];
    for (let x = 0; x < fw; x++) for (let z = 0; z < fd; z++) for (let y = 0; y < p.h; y++)
      out.push((b.x + x) + ',' + (b.y + y) + ',' + (b.z + z));
    return out;
  }

  function topBottom(b) {
    const p = PARTS[b.p], { fw, fd } = footprint(b), below = [], above = [];
    for (let x = 0; x < fw; x++) for (let z = 0; z < fd; z++) {
      below.push((b.x + x) + ',' + (b.y - 1) + ',' + (b.z + z));
      above.push((b.x + x) + ',' + (b.y + p.h) + ',' + (b.z + z));
    }
    return { below, above };
  }

  // Ham diziyi nesneye çevir: [p, c, x, y, z, r]
  function inflate(list) {
    return list.map(a => Array.isArray(a) ? { p: a[0], c: a[1], x: a[2], y: a[3], z: a[4], r: (a[5] || 0) & 3 } : { ...a, r: (a.r || 0) & 3 });
  }

  function normalize(bricks) {
    if (!bricks.length) return bricks;
    let mx = Infinity, my = Infinity, mz = Infinity;
    for (const b of bricks) { mx = Math.min(mx, b.x); my = Math.min(my, b.y); mz = Math.min(mz, b.z); }
    return bricks.map(b => ({ ...b, x: b.x - mx, y: b.y - my, z: b.z - mz }));
  }

  // Çakışma, destek, bağlılık kontrolü + montaj adımları
  function analyze(bricks) {
    const errors = [], occ = new Map();
    bricks.forEach((b, i) => {
      if (!PARTS[b.p]) { errors.push('Bilinmeyen parça: ' + b.p); return; }
      if (!COLORS[b.c]) { errors.push('Bilinmeyen renk: ' + b.c); }
      for (const c of cellsOf(b)) {
        if (occ.has(c)) errors.push('Çakışma: ' + (i + 1) + '. parça ile ' + (occ.get(c) + 1) + '. parça (' + b.p + ' @ ' + b.x + ',' + b.y + ',' + b.z + ')');
        else occ.set(c, i);
      }
    });
    if (errors.length) return { ok: false, errors: [...new Set(errors)].slice(0, 12) };

    // Komşuluk (üst/alt temas)
    const nb = bricks.map(() => new Set());
    bricks.forEach((b, i) => {
      const { below, above } = topBottom(b);
      for (const c of below.concat(above)) { const j = occ.get(c); if (j !== undefined && j !== i) { nb[i].add(j); nb[j].add(i); } }
    });

    // Adımlar: yere değen ya da yerleştirilmişlere bağlanan parçalar; her turda en alçak olanlar
    const placed = new Array(bricks.length).fill(false), steps = [];
    let left = bricks.length;
    while (left) {
      const cand = [];
      bricks.forEach((b, i) => {
        if (placed[i]) return;
        if (b.y === 0 || [...nb[i]].some(j => placed[j])) cand.push(i);
      });
      if (!cand.length) break;
      const minY = Math.min(...cand.map(i => bricks[i].y));
      let group = cand.filter(i => bricks[i].y === minY);
      // Çok kalabalık adımları böl (en fazla 6 parça)
      group.sort((a, b) => bricks[a].z - bricks[b].z || bricks[a].x - bricks[b].x);
      for (let k = 0; k < group.length; k += 6) {
        const g = group.slice(k, k + 6);
        g.forEach(i => { placed[i] = true; left--; });
        steps.push(g);
      }
    }
    if (left) {
      const floating = bricks.map((b, i) => placed[i] ? null : (i + 1) + '. parça ' + b.p + ' @ ' + b.x + ',' + b.y + ',' + b.z).filter(Boolean);
      return { ok: false, errors: ['Havada duran ya da bağlanmayan parçalar: ' + floating.slice(0, 8).join('; ')] };
    }
    const order = steps.flat();
    const stepOf = new Array(bricks.length);
    steps.forEach((g, s) => g.forEach(i => { stepOf[i] = s; }));
    return { ok: true, errors: [], steps, order, stepOf };
  }

  function needs(bricks) {
    const m = {};
    for (const b of bricks) { const k = key(b.p, b.c); m[k] = (m[k] || 0) + 1; }
    return m;
  }

  // Envanterle eşleştir. inv: { 'brick_2x4|red': 3 }
  function match(model, inv, colorStrict) {
    const left = { ...inv }, bricks = model.bricks, order = model.order;
    const res = bricks.map(() => ({ have: false, sub: null }));
    for (const i of order) {
      const k = key(bricks[i].p, bricks[i].c);
      if (left[k] > 0) { left[k]--; res[i].have = true; }
    }
    if (!colorStrict) {
      for (const i of order) {
        if (res[i].have) continue;
        const p = bricks[i].p;
        let best = null, bestN = 0;
        for (const k in left) { const [kp, kc] = splitKey(k); if (kp === p && left[k] > bestN) { best = kc; bestN = left[k]; } }
        if (best) { left[key(p, best)]--; res[i].have = true; res[i].sub = best; }
      }
    }
    const missing = {};
    let subs = 0, miss = 0;
    res.forEach((r, i) => {
      if (r.sub) subs++;
      if (!r.have) { miss++; const k = key(bricks[i].p, bricks[i].c); missing[k] = (missing[k] || 0) + 1; }
    });
    const total = bricks.length;
    let status = 'far';
    if (!miss && !subs) status = 'complete';
    else if (!miss) status = 'recolor';
    else if (miss <= Math.max(6, Math.round(total * 0.2))) status = 'almost';
    return { res, missing, miss, subs, total, status };
  }

  function prepare(raw) {
    const bricks = normalize(inflate(raw.bricks));
    const a = analyze(bricks);
    return { ...raw, bricks, ...a };
  }

  // ---------- Hazır modeller ----------
  const W = 'white', Y = 'yellow', O = 'orange', R = 'red', K = 'black', B = 'blue';
  const LG = 'lightgray', DG = 'darkgray', BR = 'brown';

  const ring = (y, c, pattern) => pattern === 'A'
    ? [['brick_1x4', c, 0, y, 0, 1], ['brick_1x4', c, 0, y, 3, 1], ['brick_1x2', c, 0, y, 1], ['brick_1x2', c, 3, y, 1]]
    : [['brick_1x4', c, 0, y, 0], ['brick_1x4', c, 3, y, 0], ['brick_1x2', c, 1, y, 0, 1], ['brick_1x2', c, 1, y, 3, 1]];

  const BUILTIN = [
    { id: 'ordek', name: 'Ördek', note: 'Sarı gövdeli, turuncu gagalı minik ördek.', bricks: [
      ['plate_2x4', O, 0, 0, 0], ['brick_2x4', Y, 0, 1, 0], ['brick_2x4', Y, 0, 4, 0],
      ['slope_2x2', Y, 0, 7, 0, 2], ['brick_2x2', Y, 0, 7, 2], ['plate_2x2', O, 0, 10, 3],
      ['brick_2x2', Y, 0, 11, 2], ['tile_1x1', K, 0, 14, 3], ['tile_1x1', K, 1, 14, 3]
    ]},
    { id: 'robot', name: 'Robot', note: 'Kolları yanlarda, kafasında anteni olan robot.', bricks: [
      ['brick_1x2', DG, 0, 0, 0], ['brick_1x2', DG, 3, 0, 0], ['brick_1x2', LG, 0, 3, 0], ['brick_1x2', LG, 3, 3, 0],
      ['plate_2x4', B, 0, 6, 0, 1], ['brick_2x4', B, 0, 7, 0, 1], ['brick_2x4', B, 0, 10, 0, 1],
      ['plate_2x6', LG, -1, 13, 0, 1], ['brick_1x2', LG, -1, 10, 0], ['brick_1x2', LG, 4, 10, 0],
      ['plate_1x2', DG, -1, 9, 0], ['plate_1x2', DG, 4, 9, 0], ['brick_2x2', LG, 1, 14, 0], ['plate_1x1', R, 1, 17, 0]
    ]},
    { id: 'ev', name: 'Ev', note: 'Kapısı ve kırmızı çatısı olan küçük ev.', bricks: [
      ['plate_4x6', 'green', 0, 0, 0],
      ['brick_1x4', W, 0, 1, 0, 1], ['brick_1x4', W, 0, 1, 1], ['brick_1x4', W, 3, 1, 1], ['brick_1x1', W, 0, 1, 5], ['brick_1x1', W, 3, 1, 5],
      ['brick_1x2', W, 0, 4, 0, 1], ['brick_1x2', W, 2, 4, 0, 1], ['brick_1x1', W, 0, 4, 1], ['brick_1x1', W, 3, 4, 1], ['brick_1x4', W, 0, 4, 2], ['brick_1x4', W, 3, 4, 2],
      ['brick_1x4', W, 0, 7, 0, 1], ['brick_1x4', W, 0, 7, 5, 1], ['brick_1x4', W, 0, 7, 1], ['brick_1x4', W, 3, 7, 1],
      ['slope_2x4', R, 0, 10, 0, 3], ['slope_2x2', R, 0, 10, 4, 3], ['slope_2x4', R, 2, 10, 0, 1], ['slope_2x2', R, 2, 10, 4, 1],
      ['plate_2x6', R, 1, 13, 0]
    ]},
    { id: 'roket', name: 'Roket', note: 'Dört kanatlı, pencereli uzay roketi.', bricks: [
      ['brick_2x2', DG, 2, 0, 2], ['plate_6x6', R, 0, 3, 0],
      ['slope_2x2', R, 0, 4, 2, 3], ['slope_2x2', R, 4, 4, 2, 1], ['slope_2x2', R, 2, 4, 4, 0], ['slope_2x2', R, 2, 4, 0, 2],
      ['brick_2x2', W, 2, 4, 2], ['brick_2x2', 'lightblue', 2, 7, 2], ['brick_2x2', W, 2, 10, 2], ['brick_2x2', W, 2, 13, 2],
      ['slope_2x2', R, 2, 16, 2, 0]
    ]},
    { id: 'kule', name: 'Kale kulesi', note: 'Mazgallı, dört katlı taş kule.', bricks: [
      ['plate_4x4', 'green', 0, 0, 0],
      ...ring(1, LG, 'A'), ...ring(4, LG, 'B'), ...ring(7, LG, 'A'), ...ring(10, LG, 'B'),
      ['plate_4x4', DG, 0, 13, 0],
      ['brick_1x1', LG, 0, 14, 0], ['brick_1x1', LG, 3, 14, 0], ['brick_1x1', LG, 0, 14, 3], ['brick_1x1', LG, 3, 14, 3]
    ]},
    { id: 'kopek', name: 'Köpek', note: 'Siyah kulaklı, kuyruğu havada köpek.', bricks: [
      ['brick_1x1', BR, 0, 0, 0], ['brick_1x1', BR, 1, 0, 0], ['brick_1x1', BR, 0, 0, 3], ['brick_1x1', BR, 1, 0, 3],
      ['plate_2x4', BR, 0, 3, 0], ['brick_2x4', BR, 0, 4, 0], ['brick_1x1', BR, 1, 7, 0],
      ['brick_2x2', BR, 0, 7, 3], ['plate_2x2', 'tan', 0, 10, 4], ['brick_2x2', BR, 0, 11, 3],
      ['tile_1x2', K, 0, 11, 5, 1], ['plate_1x1', K, 0, 14, 3], ['plate_1x1', K, 1, 14, 3]
    ]},
    { id: 'ucak', name: 'Uçak', note: 'Mavi kanatlı, kokpitli pervaneli uçak.', bricks: [
      ['brick_2x6', W, 2, 0, 0], ['plate_2x8', B, -1, 3, 2, 1], ['plate_2x2', W, 2, 3, 0], ['plate_2x2', W, 2, 3, 4],
      ['brick_2x2', W, 2, 4, 0], ['brick_2x2', W, 2, 4, 2], ['slope_2x2', 'lightblue', 2, 4, 4, 0],
      ['plate_2x4', B, 1, 7, 0, 1], ['slope_2x1', R, 2, 8, 0, 2]
    ]},
    { id: 'cicek', name: 'Saksıda çiçek', note: 'Turuncu saksıda kırmızı çiçek.', bricks: [
      ['brick_2x2', O, 0, 0, 0], ['brick_2x2', O, 0, 3, 0], ['plate_2x2', 'green', 0, 6, 0],
      ['brick_1x1', 'green', 0, 7, 0], ['plate_1x2', 'lime', -1, 10, 0, 1], ['brick_1x1', 'green', 0, 11, 0],
      ['plate_2x2', R, -1, 14, -1], ['plate_1x1', Y, 0, 15, 0]
    ]}
  ];

  const api = { COLORS, PARTS, PART_IDS, KIND, part, key, splitKey, footprint, inflate, normalize, analyze, needs, match, prepare, BUILTIN };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.YY = api;
})(typeof window !== 'undefined' ? window : globalThis);
