/* Çatı takip: 3B sahne. Model ölçüden kurulur (1 birim = 1 m), durum değişince yalnız görünüm güncellenir. */
function sahneKur(kutu, { dokun, etiketKutu }) {
  const H = Hesap, T3 = THREE, V = (x, y, z) => new T3.Vector3(x, y, z);
  const R = new T3.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.outputEncoding = T3.sRGBEncoding; R.toneMapping = T3.NoToneMapping;
  R.shadowMap.enabled = true; R.shadowMap.type = T3.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
  kutu.appendChild(R.domElement);
  const S = new T3.Scene(), C = new T3.PerspectiveCamera(38, 1, .5, 1500), O = new T3.OrbitControls(C, R.domElement);
  O.enableDamping = true; O.dampingFactor = .12; O.maxPolarAngle = Math.PI * .49; O.minDistance = 4; O.maxDistance = 420;
  const azHareket = matchMedia('(prefers-reduced-motion: reduce)');
  const yari = new T3.HemisphereLight('#ffffff', '#8b9494', .34), gunes = new T3.DirectionalLight('#fff1da', .66);
  gunes.castShadow = true; gunes.shadow.mapSize.set(2048, 2048); gunes.shadow.bias = -.0004; gunes.shadow.normalBias = .08; S.add(yari, gunes, gunes.target);
  /* camın yansıtacağı sade gökyüzü */
  { const p = new T3.PMREMGenerator(R), g = new T3.Scene(), c = document.createElement('canvas'); c.width = 8; c.height = 128; const k = c.getContext('2d'), r = k.createLinearGradient(0, 0, 0, 128);
    [[0, '#6fa3bb'], [.42, '#dcebee'], [.5, '#ffffff'], [.52, '#9aa3a1'], [1, '#6d7472']].forEach(([a, b]) => r.addColorStop(a, b)); k.fillStyle = r; k.fillRect(0, 0, 8, 128);
    const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; g.add(new T3.Mesh(new T3.SphereGeometry(50, 24, 24), new T3.MeshBasicMaterial({ map: t, side: T3.BackSide }))); S.environment = p.fromScene(g).texture; p.dispose(); }

  const M = o => new T3.MeshStandardMaterial(Object.assign({ roughness: .8, metalness: 0, envMapIntensity: .34 }, o));
  const seffaf = { transparent: true, depthWrite: false, side: T3.DoubleSide };
  const MT = {
    zemin: M({ color: '#c3c9c8', roughness: 1 }), duvar: M({ color: '#e4e6e3' }), pencere: M({ color: '#3d5359', roughness: .25, metalness: .3, envMapIntensity: 1 }), doseme: M({ color: '#c9cac5' }), ic: M({ color: '#59635f' }), insan: M({ color: '#e0682a' }),
    baza: M({ color: '#a9aeaa' }), karkas: M({ color: '#2c383c', roughness: .45, metalness: .45 }), etek: M({ color: '#31393b', roughness: .6 }), silikon: M({ color: '#f4f6f5', roughness: .5 }), test: M({ color: '#2f9e6a', roughness: .4 }),
    cam: M({ color: '#6fb6c6', roughness: .06, metalness: .25, envMapIntensity: 1.5, opacity: .5, ...seffaf }),
    buhar: M({ color: '#7e98a8' }), isi: M({ color: '#a9d3e6' }), su: M({ color: '#3a4245', roughness: .55 }), koruma: M({ color: '#b9b2a2', roughness: 1 }),
    suruyor: M({ color: '#eba722', roughness: .55 }), suruyorCam: M({ color: '#f0ae2b', opacity: .62, roughness: .3, ...seffaf }),
    d2: M({ color: '#0c7480', envMapIntensity: .12 }), d1: M({ color: '#eba722', envMapIntensity: .2 }), d0: M({ color: '#e9ebea' }), notr: M({ color: '#cfd3d1' }), notrCam: M({ color: '#dfe5e4', opacity: .35, ...seffaf }),
    secili: new T3.MeshBasicMaterial({ color: '#e2432a', depthTest: false, transparent: true }), gorunmez: new T3.MeshBasicMaterial({ visible: false }),
    hayalet: new T3.LineBasicMaterial({ color: '#4d5a5d', transparent: true, opacity: .55 }), kenar: new T3.LineBasicMaterial({ color: '#7d8887', transparent: true, opacity: .5 })
  };

  /* çok sayıda çubuğu tek geometride toplar */
  function cubukGeo(liste, k) {
    const p = [], n = [], ix = [];
    for (const [a, b] of liste) { const A = V(...a), B = V(...b), y = B.clone().sub(A).normalize(), u = Math.abs(y.y) > .99 ? V(1, 0, 0) : V(0, 1, 0), s = y.clone().cross(u).normalize().multiplyScalar(k / 2), t = s.clone().cross(y).normalize().multiplyScalar(k / 2);
      const koseler = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([i, j]) => s.clone().multiplyScalar(i).addScaledVector(t, j));
      for (let i = 0; i < 4; i++) { const c = koseler[i], d = koseler[(i + 1) % 4], nn = c.clone().add(d).normalize(), o = p.length / 3;
        for (const v of [A.clone().add(c), A.clone().add(d), B.clone().add(d), B.clone().add(c)]) { p.push(v.x, v.y, v.z); n.push(nn.x, nn.y, nn.z); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3); } }
    return geo(p, n, ix);
  }
  function geo(p, n, ix) { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(p, 3)); if (n) g.setAttribute('normal', new T3.Float32BufferAttribute(n, 3)); g.setIndex(ix); if (!n) g.computeVertexNormals(); return g; }
  function kutular(l) { const p = [], n = [], ix = []; for (const [x0, y0, z0, x1, y1, z1] of l) { const g = new T3.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), o = p.length / 3, a = g.attributes.position.array, b = g.attributes.normal.array;
      for (let i = 0; i < a.length; i += 3) { p.push(a[i] + (x0 + x1) / 2, a[i + 1] + (y0 + y1) / 2, a[i + 2] + (z0 + z1) / 2); n.push(b[i], b[i + 1], b[i + 2]); } for (const q of g.index.array) ix.push(q + o); g.dispose(); } return geo(p, n, ix); }
  const cerceve = (a, b, y0, y1, k) => [[-a / 2, y0, -b / 2, a / 2, y1, -b / 2 + k], [-a / 2, y0, b / 2 - k, a / 2, y1, b / 2], [-a / 2, y0, -b / 2 + k, -a / 2 + k, y1, b / 2 - k], [a / 2 - k, y0, -b / 2 + k, a / 2, y1, b / 2 - k]];
  const onbellek = new Map();
  function pirGeo(p) {
    const k = [p.a, p.b, p.h].join('x'); if (onbellek.has(k)) return onbellek.get(k);
    const c = H.cubuklar(p.a, p.b, p.h), B = H.BAZA_H, yuk = l => l.map(q => q.map(([x, y, z]) => [x, y + B, z])), buyuk = p.a > 10 ? 1.6 : 1;
    const ko = [[-p.a / 2, B, -p.b / 2], [p.a / 2, B, -p.b / 2], [p.a / 2, B, p.b / 2], [-p.a / 2, B, p.b / 2]], tp = [0, B + p.h, 0], mah = yuk(c.mahya), tab = yuk(c.taban), ara = yuk(c.ara);
    const kati = []; for (let i = 0; i < 4; i++) kati.push(...ko[(i + 1) % 4], ...ko[i], ...tp);
    const cizgi = new T3.BufferGeometry().setFromPoints([...mah, ...tab].flatMap(([a, b]) => [V(...a), V(...b)]));
    const g = { baza: kutular(cerceve(p.a, p.b, 0, B, .2)), etek: kutular(cerceve(p.a + .12, p.b + .12, 0, B - .06, .06)),
      karkas: (() => { const x = [cubukGeo(mah, .13 * buyuk), cubukGeo(tab, .11 * buyuk), cubukGeo(ara, .065 * buyuk)]; return birlestir(x); })(),
      cam: [0, 1, 2, 3].map(i => geo([...ko[(i + 1) % 4], ...ko[i], ...tp].map((v, j) => v + (j % 3 === 1 ? .07 : 0)), null, [0, 1, 2])),
      silikon: birlestir([cubukGeo(mah.map(y => y.map(([a, b, d]) => [a, b + .1, d])), .06 * buyuk), cubukGeo(ara.map(y => y.map(([a, b, d]) => [a, b + .09, d])), .035 * buyuk)]),
      test: new T3.OctahedronGeometry(.32 * buyuk), kati: geo(kati, null, [...Array(12).keys()]), cizgi, secim: cubukGeo([...mah, ...tab, ...tab.map(q => q.map(([a, , d]) => [a, .03, d]))], .15 * buyuk) };
    onbellek.set(k, g); return g;
  }
  function birlestir(l) { const p = [], n = [], ix = []; for (const g of l) { const o = p.length / 3; p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); for (const i of g.index.array) ix.push(i + o); g.dispose(); } return geo(p, n, ix); }

  function yaziResmi(metin, o) {
    const c = document.createElement('canvas'), g = c.getContext('2d'), f = o.yuvarlak ? 56 : 60; g.font = `650 ${f}px Archivo, sans-serif`; const w = o.yuvarlak ? 112 : Math.ceil(g.measureText(metin).width) + 40; c.width = w; c.height = o.yuvarlak ? 112 : 88;
    g.font = `650 ${f}px Archivo, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (o.yuvarlak) { g.beginPath(); g.arc(56, 56, 51, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 6; g.strokeStyle = '#1b2528'; g.stroke(); g.fillStyle = '#1b2528'; } else { g.fillStyle = '#1b2528'; g.beginPath(); g.rect(0, 0, w, 88); g.fill(); g.fillStyle = '#fff'; }
    g.fillText(metin, w / 2, c.height / 2 + 4); const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; t.minFilter = T3.LinearFilter;
    const s = new T3.Sprite(new T3.SpriteMaterial({ map: t, depthTest: !!o.derin, toneMapped: false })); s.scale.set(o.boy * w / c.height, o.boy, 1); s.renderOrder = 5; return s;
  }

  let kok = null, modeller = [], ogeler = new Map(), secGrup = new T3.Group(), tikla = [], kirli = 3, son = null, ucus = null; S.add(secGrup);
  const istek = (n = 2) => { kirli = Math.max(kirli, n); };

  function bosalt(g) { g.traverse(o => { if (o.isSprite) { o.material.map.dispose(); o.material.dispose(); } else if (o.geometry && !o.userData.ortak) o.geometry.dispose(); }); S.remove(g); }
  function kur(l) {
    if (kok) bosalt(kok); onbellek.forEach(g => Object.values(g).flat().forEach(x => x.dispose())); onbellek.clear();
    kok = new T3.Group(); S.add(kok); ogeler = new Map(); tikla = []; modeller = l;
    const ek = (g, geom, mat, ortak, golge = true) => { const m = new T3.Mesh(geom, mat); m.userData.ortak = ortak; m.castShadow = golge; m.receiveShadow = true; g.add(m); return m; };
    for (const m of l) {
      const g = new T3.Group(); g.position.set(m.x, 0, m.z); kok.add(g); m.grup = g; const { G, D, kot } = m, d = .3;
      const bosluk = m.pir.map(p => ({ x0: p.x - p.a / 2 + .15, x1: p.x + p.a / 2 - .15, z0: p.z - p.b / 2 + .15, z1: p.z + p.b / 2 - .15 }));
      ek(g, kutular(H.cikar({ x0: 0, x1: G, z0: 0, z1: D }, bosluk).map(r => [r.x0, kot - .35, r.z0, r.x1, kot, r.z1])), MT.doseme);
      ek(g, kutular([[0, .02, 0, G, .06, D]]), MT.ic, false, false);
      const ust = kot + .55, kabuk = (a, b) => [[-d, a, -d, G + d, b, 0], [-d, a, D, G + d, b, D + d], [-d, a, 0, 0, b, D], [G, a, 0, G + d, b, D]];
      ek(g, kutular([...kabuk(0, 1.1), ...kabuk(kot - 1.4, ust)]), MT.duvar); ek(g, kutular(kabuk(1.1, kot - 1.4).map(([a, b, c, e, f, h]) => [a + .08, b, c + .08, e - .08, f, h - .08])), MT.pencere);
      const dik = []; const pay = .14; for (let i = 0; i <= m.nx * 3; i++) { const x = i * m.ax / 3, k = i % 3 ? .06 : .22; dik.push([x - k, 1.1, -d - pay, x + k, kot - 1.4, -d + .1], [x - k, 1.1, D + d - .1, x + k, kot - 1.4, D + d + pay]); }
      for (let i = 0; i <= m.nz * 3; i++) { const z = i * m.az / 3, k = i % 3 ? .06 : .22; dik.push([-d - pay, 1.1, z - k, -d + .1, kot - 1.4, z + k], [G + d - .1, 1.1, z - k, G + d + pay, kot - 1.4, z + k]); }
      ek(g, kutular(dik), MT.duvar);
      /* aks balonları */
      m.aks = new T3.Group(); g.add(m.aks); const bo = Math.max(1.6, Math.max(G, D) / 26);
      for (let i = 0; i <= m.nx; i++) { const s = yaziResmi(String(i + 1), { yuvarlak: true, boy: bo }); s.position.set(i * m.ax, ust + .2, D + d + bo); m.aks.add(s); }
      for (let i = 0; i <= m.nz; i++) { const s = yaziResmi(H.harf(i), { yuvarlak: true, boy: bo }); s.position.set(-d - bo, ust + .2, i * m.az); m.aks.add(s); }
      m.ad3 = yaziResmi(m.ad, { boy: kutu.clientWidth < 600 ? 5 : 3.4 }); m.ad3.position.set(G / 2, kot + 6 + (m.pir.reduce((t, p) => Math.max(t, p.h), 0)), D / 2); g.add(m.ad3);
      m.adlar = new T3.Group(); g.add(m.adlar);
      for (const p of m.pir) { const q = pirGeo(p), o = new T3.Group(); o.position.set(p.x, kot, p.z); g.add(o);
        const r = { o: p, grup: o, m, baza: ek(o, q.baza, MT.baza, 1), etek: ek(o, q.etek, MT.etek, 1), karkas: ek(o, q.karkas, MT.karkas, 1), cam: q.cam.map(x => ek(o, x, MT.cam, 1, false)), silikon: ek(o, q.silikon, MT.silikon, 1, false), test: ek(o, q.test, MT.test, 1), kati: ek(o, q.kati, MT.notrCam, 1, false), cizgi: new T3.LineSegments(q.cizgi, MT.hayalet) };
        r.cizgi.userData.ortak = 1; o.add(r.cizgi); r.test.position.y = H.BAZA_H + p.h + .45; r.cam.forEach(x => x.renderOrder = 2); r.kati.renderOrder = 2; r.silikon.renderOrder = 3;
        const s = ek(o, new T3.BoxGeometry(p.a, H.BAZA_H + p.h * .55, p.b), MT.gorunmez, 0, false); s.position.y = (H.BAZA_H + p.h * .55) / 2; s.receiveShadow = false; s.userData.id = p.id; tikla.push(s);
        const t = yaziResmi(p.ad, { boy: p.a > 10 ? 1.6 : .95 }); t.position.set(p.x, kot + H.BAZA_H + p.h + 1.1, p.z); m.adlar.add(t);
        r.secim = q.secim; ogeler.set(p.id, r); }
      for (const b of m.bol) { const o = new T3.Group(); o.position.y = kot; g.add(o); const a = .05, l2 = (y0, y1) => kutular(b.parca.map(r => [r.x0 + (r.x0 === b.x0 ? a : 0), y0, r.z0 + (r.z0 === b.z0 ? a : 0), r.x1 - (r.x1 === b.x1 ? a : 0), y1, r.z1 - (r.z1 === b.z1 ? a : 0)]));
        const r = { o: b, grup: o, m, buhar: ek(o, l2(0, .012), MT.buhar, 0, false), isi: ek(o, l2(.012, .112), MT.isi, 0, false), su: ek(o, l2(.112, .125), MT.su, 0, false), koruma: ek(o, l2(.125, .175), MT.koruma, 0, false) };
        const s = ek(o, l2(0, .18), MT.gorunmez, 0, false); s.receiveShadow = false; s.userData.id = b.id; tikla.push(s);
        r.secim = null; ogeler.set(b.id, r); }
    }
    const kx = sinir(l), cx = (kx.x0 + kx.x1) / 2, cz = (kx.z0 + kx.z1) / 2, yc = Math.max(kx.x1 - kx.x0, kx.z1 - kx.z0);
    const z = ek(kok, new T3.CircleGeometry(yc * 1.5, 64), MT.zemin, 0, false); z.rotation.x = -Math.PI / 2; z.position.set(cx, 0, cz);
    /* 10 m karelaj */
    const n = Math.ceil(yc * .8 / 10) * 10, c = []; for (let i = -n; i <= n; i += 10) c.push(V(cx + i, .03, cz - n), V(cx + i, .03, cz + n), V(cx - n, .03, cz + i), V(cx + n, .03, cz + i)); const gl = new T3.LineSegments(new T3.BufferGeometry().setFromPoints(c), MT.kenar); kok.add(gl);
    /* ölçek için 1,75 m insanlar */
    const insan = (x, y, zz) => { const a = ek(kok, new T3.CylinderGeometry(.2, .16, 1.45, 8), MT.insan); a.position.set(x, y + .725, zz); const b = ek(kok, new T3.SphereGeometry(.16, 10, 8), MT.duvar); b.position.set(x, y + 1.6, zz); };
    for (const m of l) { const y = m.kot + .18; [[.12, .5], [.52, .97], [.55, .96], [.9, .04]].forEach(([u, v]) => { const x = u * m.G, q = v * m.D; if (!m.pir.some(p => Math.abs(p.x - x) < p.a / 2 + .4 && Math.abs(p.z - q) < p.b / 2 + .4)) insan(m.x + x, y, m.z + q); }); insan(m.x + m.G + 4, 0, m.z + m.D * .7); }
    gunes.position.set(cx - yc * .55, yc * .95, cz + yc * .35); gunes.target.position.set(cx, 0, cz); const sc = gunes.shadow.camera, y2 = yc * .78; Object.assign(sc, { left: -y2, right: y2, top: y2, bottom: -y2, near: 1, far: yc * 3 }); sc.updateProjectionMatrix();
    S.fog = new T3.Fog(S.background || '#dde4e4', yc * 2.2, yc * 4.5); istek(4);
  }
  const sinir = l => ({ x0: Math.min(...l.map(m => m.x)), x1: Math.max(...l.map(m => m.x + m.G)), z0: Math.min(...l.map(m => m.z)), z1: Math.max(...l.map(m => m.z + m.D)), y: Math.max(...l.map(m => m.kot + Math.max(0, ...m.pir.map(p => p.h)))) });

  /* durum: Hesap.durumlar çıktısı; kad: renklendirilecek kademe ya da null; secim: Set */
  function guncelle({ durum, kad, secim, model, adlar }) {
    const DR = [MT.d0, MT.d1, MT.d2], tur = kad && H.kadTur(kad);
    for (const [id, r] of ogeler) {
      const s = k => H.kadDurum(durum, id, k);
      const koy = (x, k, mt = MT[k]) => { const d = s(k); x.visible = d > 0; x.material = d === 2 ? mt : MT.suruyor; };
      if (r.o.tur === 'pir') {
        const p = r;
        if (!kad) { ['baza', 'karkas', 'etek', 'silikon', 'test'].forEach(k => koy(p[k], k)); p.cam.forEach((x, y) => { const d = H.yuzDurum(durum, id, 'cam', y); x.visible = d > 0; x.material = d === 2 ? MT.cam : MT.suruyorCam; }); p.kati.visible = false; p.cizgi.visible = s('karkas') < 2; }
        else { ['karkas', 'etek', 'silikon', 'test'].forEach(k => p[k].visible = false); p.baza.visible = true; p.cizgi.visible = true; const renk = tur === 'pir';
          p.baza.material = renk ? (kad === 'cam' ? MT.notr : DR[s(kad)]) : MT.notr; p.cam.forEach((x, y) => { x.visible = renk; if (renk) x.material = DR[kad === 'cam' ? H.yuzDurum(durum, id, 'cam', y) : s(kad)]; }); p.kati.visible = !renk; }
      } else if (!kad) ['buhar', 'isi', 'su', 'koruma'].forEach(k => koy(r[k], k));
      else { ['buhar', 'isi', 'su'].forEach(k => r[k].visible = false); r.koruma.visible = true; r.koruma.material = tur === 'bol' ? DR[s(kad)] : MT.notr; }
    }
    while (secGrup.children.length) { const c = secGrup.children.pop(); if (!c.userData.ortak) c.geometry.dispose(); }
    for (const id of secim) { const r = ogeler.get(id); if (!r) continue; let g = r.secim, ortak = 1; if (!g) { const b = r.o, y = .22; g = cubukGeo([[[b.x0, y, b.z0], [b.x1, y, b.z0]], [[b.x1, y, b.z0], [b.x1, y, b.z1]], [[b.x1, y, b.z1], [b.x0, y, b.z1]], [[b.x0, y, b.z1], [b.x0, y, b.z0]]], .22); ortak = 0; }
      const x = new T3.Mesh(g, MT.secili); x.userData.ortak = ortak; x.renderOrder = 4; x.position.set(r.m.x + (ortak ? r.o.x : 0), r.m.kot, r.m.z + (ortak ? r.o.z : 0)); secGrup.add(x); }
    for (const m of modeller) { m.aks.visible = model === m.id; m.ad3.visible = model === 'tum'; m.adlar.visible = !!adlar && (model === 'tum' || model === m.id); }
    olcu = secim.size === 1 ? ogeler.get([...secim][0]) : null; if (olcu && olcu.o.tur !== 'pir') olcu = null; olcuYaz();
    R.shadowMap.needsUpdate = true; istek(3);
  }

  /* seçili piramidin ölçü yazıları */
  let olcu = null; const et = [0, 1, 2].map(() => { const e = document.createElement('span'); e.className = 'olcu'; e.hidden = true; etiketKutu.appendChild(e); return e; });
  const say = v => v.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  function olcuYaz() { et.forEach(e => e.hidden = !olcu); if (olcu) { const p = olcu.o; et[0].textContent = say(p.a) + ' m'; et[1].textContent = say(p.b) + ' m'; et[2].textContent = 'h ' + say(p.h) + ' m'; } }
  function olcuYer() { if (!olcu) return; const p = olcu.o, m = olcu.m, w = kutu.clientWidth, h = kutu.clientHeight, B = m.kot + H.BAZA_H, sz = Math.sign(C.position.z - m.z - p.z) || 1, sx = Math.sign(C.position.x - m.x - p.x) || 1;
    [V(p.x, B, p.z + sz * p.b / 2), V(p.x + sx * p.a / 2, B, p.z), V(p.x, B + p.h, p.z)].forEach((v, i) => { v.x += m.x; v.z += m.z; v.project(C); et[i].style.transform = `translate(${((v.x + 1) / 2 * w).toFixed(1)}px,${((1 - v.y) / 2 * h).toFixed(1)}px) translate(-50%,${i === 2 ? '-130%' : '35%'})`; et[i].style.opacity = v.z < 1 ? 1 : 0; }); }

  function sigdir(l, aninda, yakin) {
    let b = yakin ? { x0: yakin.m.x + yakin.o.x - 7, x1: yakin.m.x + yakin.o.x + 7, z0: yakin.m.z + yakin.o.z - 7, z1: yakin.m.z + yakin.o.z + 7, y: yakin.m.kot + 2 } : sinir(l), tek = l.length === 1 && !yakin;
    if (tek) { const m = l[0], bo = Math.max(1.6, Math.max(m.G, m.D) / 26) * 1.6; b = { ...b, x0: b.x0 - bo, z1: b.z1 + bo }; }
    const y0 = tek ? b.y - 7 : yakin ? b.y - 3 : 0, hed = V((b.x0 + b.x1) / 2, (y0 + b.y) / 2, (b.z0 + b.z1) / 2), dikey = kutu.clientWidth < kutu.clientHeight, yon = (tek ? V(-.34, .95, 1) : V(dikey ? -.5 : -.8, .95, 1)).normalize();
    const kos = []; for (const x of [b.x0, b.x1]) for (const y of [y0, b.y]) for (const z of [b.z0, b.z1]) kos.push(V(x, y, z).sub(hed));
    /* köşeler ekranda ortalanıp kenara sığana dek kamerayı kaydır */
    const sag = V(0, 1, 0).cross(yon).normalize(), yuk = yon.clone().cross(sag), t = Math.tan(C.fov * Math.PI / 360), ta = t * C.aspect, bosY = 1 - 60 / Math.max(200, kutu.clientHeight); let u = 0;
    for (const k of kos) u = Math.max(u, Math.abs(k.dot(sag)) / ta + k.dot(yon), Math.abs(k.dot(yuk)) / t + k.dot(yon));
    for (let n = 0; n < 12; n++) { let x0 = 9, x1 = -9, y1 = 9, y2 = -9; for (const k of kos) { const q = u - k.dot(yon), x = k.dot(sag) / q / ta, y = k.dot(yuk) / q / t; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y1 = Math.min(y1, y); y2 = Math.max(y2, y); }
      const kx = (x0 + x1) / 2 * u * ta, ky = ((y1 + y2) / 2 + (1 - bosY)) * u * t; hed.addScaledVector(sag, kx).addScaledVector(yuk, ky); for (const k of kos) k.addScaledVector(sag, -kx).addScaledVector(yuk, -ky); u *= Math.max((x1 - x0) / 1.84, (y2 - y1) / (2 * bosY * .95)); }
    const yer = hed.clone().addScaledVector(yon, u); if (aninda || azHareket.matches) { C.position.copy(yer); O.target.copy(hed); O.update(); ucus = null; } else ucus = { a: C.position.clone(), b: yer, c: O.target.clone(), d: hed, t: performance.now() }; istek(3);
  }
  function boyut() { const w = kutu.clientWidth, h = kutu.clientHeight; if (!w || !h) return; R.setSize(w, h); C.aspect = w / h; C.updateProjectionMatrix(); istek(3); }
  const bo = new ResizeObserver(boyut); bo.observe(kutu);
  O.addEventListener('change', () => istek(2)); O.addEventListener('start', () => { ucus = null; });
  (function dongu() { requestAnimationFrame(dongu); if (!kutu.clientWidth) return;
    if (ucus) { const t = Math.min(1, (performance.now() - ucus.t) / 700), e = 1 - (1 - t) ** 3; C.position.lerpVectors(ucus.a, ucus.b, e); O.target.lerpVectors(ucus.c, ucus.d, e); if (t === 1) ucus = null; istek(2); }
    O.update(); if (kirli > 0) { kirli--; R.render(S, C); olcuYer(); } })();

  let bas = null; const isin = new T3.Raycaster();
  R.domElement.addEventListener('pointerdown', e => { bas = bas ? null : { x: e.clientX, y: e.clientY, id: e.pointerId, t: performance.now() }; });
  R.domElement.addEventListener('pointercancel', () => { bas = null; });
  R.domElement.addEventListener('pointerup', e => { const b = bas; bas = null; if (!b || b.id !== e.pointerId || Math.hypot(e.clientX - b.x, e.clientY - b.y) > 7 || performance.now() - b.t > 700) return;
    const r = R.domElement.getBoundingClientRect(); isin.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: 1 - (e.clientY - r.top) / r.height * 2 }, C); const v = isin.intersectObjects(tikla)[0]; dokun(v ? v.object.userData.id : null, e.shiftKey || e.ctrlKey || e.metaKey); });
  function tema(zemin, yer, isik) { S.background = new T3.Color(zemin); if (S.fog) S.fog.color.set(zemin); MT.zemin.color.set(yer); yari.intensity = .34 * isik; gunes.intensity = .66 * isik; istek(3); }
  return { kur, guncelle, sigdir, boyut, tema, yakin: id => { const r = ogeler.get(id); if (r) sigdir([], false, r); }, ekranYeri: id => { const r = ogeler.get(id), v = V(r.m.x + (r.o.x ?? (r.o.x0 + .6)), r.m.kot + .4, r.m.z + (r.o.z ?? (r.o.z0 + .6))).project(C), q = R.domElement.getBoundingClientRect(); return { x: q.left + (v.x + 1) / 2 * q.width, y: q.top + (1 - v.y) / 2 * q.height }; } };
}
