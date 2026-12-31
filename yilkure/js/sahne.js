// Kürenin üç boyutlu sahnesi: oda, masa, kaide, cam ve içinde yıl boyunca kurulan kasaba.
import * as T from '../vendor/three.module.min.js';
import { EV, HAFTA, gunSayisi, yer } from './takvim.js';
import { CAM, ZEMIN, TEPE, parsel, teras, yukseklik, agaclar, zar } from './arazi.js';
import { evTipi, evKalibi, pencere, bacaUcu, kuleKalibi, kulePenceresi, KULE } from './ev.js';
import { mevsim, isik, gunes, ay } from './gok.js';
import { Ucusan } from './parcacik.js';
import * as G from './golge.js';

const YER = -11.6, FOV = 28, TAN = Math.tan(FOV * Math.PI / 360), sinirla = (x, a, b) => Math.min(b, Math.max(a, x));
const acik = [[1, .5, .13], [1, .43, .09], [1, .58, .21], [1, .38, .08]], KARANLIK = new T.Color(0x1f2c36), bos = new T.Matrix4().makeScale(0, 0, 0);

function geometri(k) {
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(k.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(k.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(k.c, 3)); g.setIndex(k.i); return g;
}
const boyali = (g, renk) => { const c = new T.Color(renk), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); return g; };
function birlestir(gs) {
  const p = [], n = [], c = [], ix = []; for (let g of gs) { if (!g.index) { const m = g.attributes.position.count; g.setIndex([...Array(m).keys()]); } const s = p.length / 3; p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); c.push(...g.attributes.color.array); for (const i of g.index.array) ix.push(i + s); }
  return geometri({ p, n, c, i: ix });
}

export class Sahne {
  constructor(tuval) {
    this.cizer = new T.WebGLRenderer({ canvas: tuval, antialias: true, powerPreference: 'default' });
    Object.assign(this.cizer, { toneMapping: T.ACESFilmicToneMapping, toneMappingExposure: 1.08 }); this.cizer.shadowMap.enabled = true; this.cizer.shadowMap.type = T.PCFSoftShadowMap; this.cizer.shadowMap.autoUpdate = false;
    tuval.addEventListener('webglcontextrestored', () => { this.golgeKirli = true; });
    this.sahne = new T.Scene(); this.kamera = new T.PerspectiveCamera(FOV, 1, 5, 260); this.kasaba = new T.Group(); this.kasaba.position.y = ZEMIN; this.sahne.add(this.kasaba);
    this.u = { uKar: { value: 0 }, uCim: { value: new T.Color() }, uYaprak: { value: new T.Color() }, uTac: { value: 1 }, uT: { value: 0 }, uGece: { value: 1 }, uOlcek: { value: 600 }, uIsik: { value: new T.Color(1, 1, 1) }, uUst: { value: new T.Color() }, uAlt: { value: new T.Color() }, uEvre: { value: .5 }, uPus: { value: 0 }, uRenk: { value: new T.Color() }, uOran: { value: 1 }, uAmpul: { value: 0 }, uUfuk: { value: .5 } };
    // kamera: dönüş, yükseliş, yakınlık (0 bütün küre, 1 ev), odak
    this.k = { don: 0, donH: 0, hiz: 0, yuk: .2, yukH: .2, yakin: 0, yakinH: 0, odak: new T.Vector3(0, ZEMIN + 2, 0), odakH: new T.Vector3(0, ZEMIN + 2, 0) };
    this.pay = { ust: 0, alt: 0, sag: 0 }; this.g = -1; this.dolu = () => false; this.yavas = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.kurOda(); this.kurCam(); this.kurIsik(); this.golgeKirli = true;
  }
  malzeme({ cim, yaprak } = {}) {
    const m = new T.MeshLambertMaterial({ vertexColors: true });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying float vNy; varying vec3 vYer; ${cim ? 'attribute float aCim; varying float vCim;' : ''} ${yaprak ? 'uniform float uTac;' : ''}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>\nvNy=objectNormal.y; ${cim ? 'vCim=aCim;' : ''} ${yaprak ? 'transformed=vec3(0.,.66,0.)+(transformed-vec3(0.,.66,0.))*uTac;' : ''}\nvec4 yr=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nyr=instanceMatrix*yr;\n#endif\nvYer=(modelMatrix*yr).xyz;\n vYer=yr.xyz+modelMatrix[3].xyz*.37;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vNy; varying vec3 vYer; uniform float uKar; uniform vec3 uCim,uYaprak; ${cim ? 'varying float vCim;' : ''}\n${G.GURULTU}`)
        .replace('#include <color_fragment>', `#include <color_fragment>\nfloat gz=gr(vYer*5.),gi=gr(vYer*19.);\n${cim ? 'float sr=vYer.y*5.6,sn=floor(sr),ai=atan(vYer.x,vYer.z)*floor(length(vYer.xz)*1.16+.5)*1.9+hs(vec3(sn,1.,2.))*3.; vec2 dr=abs(fract(vec2(ai,sr))-.5); vec2 fw=fwidth(vec2(ai,sr))+.0001; float derz=max(smoothstep(.47-fw.x,.47+fw.x*.3,dr.x),smoothstep(.44-fw.y,.44+fw.y*.3,dr.y))*(1.-smoothstep(.25,.8,max(fw.x,fw.y))); float tas=(.8+.34*hs(vec3(floor(ai),sn,5.)))*(.86+.24*gi); diffuseColor.rgb=mix(diffuseColor.rgb*tas*(1.-.5*derz),uCim*(.7+.55*gz*.6+.3*gi),vCim);' : yaprak ? 'diffuseColor.rgb*=uYaprak*(.78+.44*gi);' : 'diffuseColor.rgb*=.9+.18*gi;'}\nfloat orten=smoothstep(gz*.55,gz*.55+.35,uKar*1.05)*smoothstep(.28,.66,vNy+(gi-.5)*.3); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.91,.97),orten);`);
    };
    m.customProgramCacheKey = () => `yk${+!!cim}${+!!yaprak}`; return m;
  }
  golgeli(tanim, ek) { const u = {}; for (const a of ek) u[a] = this.u[a]; return new T.ShaderMaterial({ ...tanim, uniforms: u }); }
  kurOda() {
    const d = new T.Mesh(new T.PlaneGeometry(2, 2), this.golgeli(G.DUVAR, ['uGece', 'uOran', 'uAmpul', 'uT', 'uRenk', 'uUfuk'])); d.material.depthTest = d.material.depthWrite = false; d.frustumCulled = false; d.renderOrder = -10; this.sahne.add(d);
    const mg = new T.CircleGeometry(80, 64).rotateX(-Math.PI / 2), m = new T.Mesh(mg, this.golgeli(G.MASA, ['uGece', 'uRenk', 'uIsik'])); m.material.transparent = true; m.material.depthWrite = false; m.position.y = YER; m.renderOrder = -9; this.sahne.add(m);
    // Kaide: torna işi ceviz, pirinç bilezik
    const pr = [[8.25, 6.15], [8.75, 6.1], [8.95, 5.85], [8.95, 5.55], [8.55, 5.3], [8.5, 4.9], [8.85, 4.55], [9.15, 3.9], [9.3, 1.75], [9.75, 1.35], [10.05, 1.1], [10.1, .55], [9.95, .15], [9.6, 0]].reverse().map(([x, y]) => new T.Vector2(x, y));
    const ahsap = new T.MeshStandardMaterial({ color: 0x4a2716, roughness: .42, metalness: 0 }), pirinc = this.pirinc = new T.MeshStandardMaterial({ color: 0xc39a4e, roughness: .34, metalness: .55 });
    const kaide = new T.Mesh(new T.LatheGeometry(pr, 96), ahsap); kaide.position.y = YER; this.sahne.add(kaide);
    const bil = new T.Mesh(new T.TorusGeometry(8.42, .2, 12, 96).rotateX(Math.PI / 2), pirinc); bil.position.y = YER + 6.2; this.sahne.add(bil);
    // Plaka: kaidenin yüzüne sarılmış pirinç levha
    this.plakaT = document.createElement('canvas'); this.plakaT.width = 1024; this.plakaT.height = 256; this.plakaD = new T.CanvasTexture(this.plakaT); this.plakaD.colorSpace = T.SRGBColorSpace; this.plakaD.anisotropy = 4;
    const ac = .44, pg = new T.CylinderGeometry(9.2, 9.37, 1.75, 32, 1, true, -ac / 2, ac), pl = new T.Mesh(pg, new T.MeshStandardMaterial({ map: this.plakaD, roughness: .4, metalness: .35 })); pl.position.y = YER + 2.85; this.sahne.add(pl);
    // Müzik kutusunun anahtarı
    const an = this.anahtar = new T.Group(), kol = new T.Mesh(new T.CylinderGeometry(.16, .16, 1.5, 12).rotateZ(Math.PI / 2), pirinc); kol.position.x = .4; an.add(kol);
    for (const s of [-1, 1]) { const h = new T.Mesh(new T.TorusGeometry(.46, .15, 10, 24).rotateY(Math.PI / 2), pirinc); h.position.set(1.3, s * .56, 0); an.add(h); }
    an.position.set(9.15, YER + 3, 1.4); an.rotation.y = -.15; this.sahne.add(an);
  }
  plaka(yazi) {
    const c = this.plakaT.getContext('2d'), w = 1024, h = 256, g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#d9b468'); g.addColorStop(.5, '#c1984c'); g.addColorStop(1, '#a87f38'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.globalAlpha = .07; for (let i = 0; i < 260; i++) { c.fillStyle = i % 2 ? '#fff' : '#3a2408'; c.fillRect(0, Math.random() * h, w, 1); } c.globalAlpha = 1;
    c.strokeStyle = 'rgba(70,42,10,.75)'; c.lineWidth = 5; c.strokeRect(22, 22, w - 44, h - 44); for (const [x, y] of [[50, 50], [w - 50, 50], [50, h - 50], [w - 50, h - 50]]) { c.beginPath(); c.arc(x, y, 9, 0, 7); c.fillStyle = '#6b4817'; c.fill(); }
    c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = '400 168px Alegreya, serif'; c.letterSpacing = '26px'; c.fillStyle = 'rgba(255,236,190,.65)'; c.fillText(yazi, w / 2 + 13, 189); c.fillStyle = '#3d240a'; c.fillText(yazi, w / 2 + 13, 185); this.plakaD.needsUpdate = true;
  }
  kurCam() {
    const gok = new T.Mesh(new T.SphereGeometry(CAM - .06, 96, 64), this.golgeli(G.GOK, ['uUst', 'uAlt', 'uGece', 'uEvre', 'uT', 'uPus'])); gok.material.side = T.BackSide; gok.material.transparent = true; gok.material.depthWrite = false; gok.renderOrder = -5; this.sahne.add(gok);
    const c = new T.Mesh(new T.SphereGeometry(CAM, 72, 48), this.golgeli(G.CAM_G, ['uGece', 'uAlt'])); c.material.transparent = true; c.material.depthWrite = false; c.renderOrder = 50; this.sahne.add(c);
  }
  kurIsik() {
    const g = this.gunesI = new T.DirectionalLight(0xffffff, 2), s = g.shadow; g.castShadow = true; s.mapSize.set(1536, 1536); Object.assign(s.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 5, far: 50 }); s.bias = -.0012; s.normalBias = .03; this.sahne.add(g, g.target);
    this.dolgu = new T.HemisphereLight(0xffffff, 0x665544, 1); this.sahne.add(this.dolgu); this.lamba = new T.PointLight(0xffc27a, 0, 60, 1.2); this.lamba.position.set(-14, 2, 20); this.sahne.add(this.lamba);
  }
  /** Bir yılın kasabasını kurar. */
  kur(yil) {
    if (this.yil === yil) return; this.yil = yil; this.gs = gunSayisi(yil); this.g = -1; this.plaka(String(yil));
    const eski = [...this.kasaba.children]; for (const o of eski) { this.kasaba.remove(o); o.traverse(x => { x.geometry?.dispose(); [x.material].flat().forEach(m => m?.dispose()); x.dispose?.(); }); }
    const mal = this.mal = this.malzeme();
    this.kasaba.add(this.araziKur()); this.agacKur(yil);
    this.evler = []; this.bacalar = [];
    for (let k = 0; k < EV; k++) { const t = evTipi(yil, k), p = parsel(k), m = new T.Mesh(new T.BufferGeometry(), mal); m.position.set(p.x, p.y, p.z); m.rotation.y = p.aci; m.castShadow = m.receiveShadow = true; m.updateMatrix(); this.kasaba.add(m); this.evler.push({ m, t, p, asama: -1, buyu: 1 }); }
    const kule = new T.Mesh(geometri(kuleKalibi()), mal); kule.position.y = TEPE; kule.castShadow = kule.receiveShadow = true; this.kasaba.add(kule); this.saatKur(kule);
    // Pencereler, haleler, dumanlar
    const pn = this.pencereler = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ toneMapped: false }), this.gs); pn.frustumCulled = false; this.pm = []; const hp = new Float32Array(this.gs * 3), hn = new Float32Array(this.gs * 3); this.hg = new Float32Array(this.gs); const hr = new Float32Array(this.gs * 3), z = zar(yil), o = new T.Object3D();
    for (let n = 0; n < this.gs; n++) {
      const y = yer(n), kl = y.ev === EV, q = kl ? kulePenceresi(n === this.gs - 1) : pencere(this.evler[y.ev].t, y.pencere), p = kl ? { x: 0, y: TEPE, z: 0, aci: 0 } : this.evler[y.ev].p, s = Math.sin(p.aci), c = Math.cos(p.aci), koy = dz => [p.x + q.x * c + dz * s, p.y + q.y, p.z - q.x * s + dz * c];
      o.position.set(...koy(q.z)); o.rotation.set(0, p.aci, 0); o.scale.set(q.w, q.h, q.derin || .022); o.updateMatrix(); this.pm.push(o.matrix.clone()); hp.set(koy(q.z + .12), n * 3); hn.set([s, 0, c], n * 3); hr.set(acik[z() * acik.length | 0], n * 3); pn.setMatrixAt(n, bos); pn.setColorAt(n, KARANLIK);
    }
    this.renk = hr; this.hp = hp; this.kasaba.add(pn);
    const hg = new T.BufferGeometry(); hg.setAttribute('position', new T.BufferAttribute(hp, 3)); hg.setAttribute('normal', new T.BufferAttribute(hn, 3)); hg.setAttribute('aR', new T.BufferAttribute(hr, 3)); hg.setAttribute('aG', new T.BufferAttribute(this.hg, 1)); this.hale = new T.Points(hg, this.golgeli(G.HALE, ['uOlcek', 'uGece', 'uT'])); Object.assign(this.hale.material, { transparent: true, depthWrite: false, blending: T.AdditiveBlending }); this.hale.frustumCulled = false; this.hale.renderOrder = 20; this.kasaba.add(this.hale);
    const D = 7, dp = [], df = []; this.dv = new Float32Array(EV * D); for (const e of this.evler) { const b = bacaUcu(e.t), s = Math.sin(e.p.aci), c = Math.cos(e.p.aci); for (let i = 0; i < D; i++) { dp.push(e.p.x + b.x * c + b.z * s, e.p.y + b.y, e.p.z - b.x * s + b.z * c); df.push(i / D + z() * .1); } }
    const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.Float32BufferAttribute(dp, 3)); dg.setAttribute('aFaz', new T.Float32BufferAttribute(df, 1)); dg.setAttribute('aVar', new T.BufferAttribute(this.dv, 1)); this.duman = new T.Points(dg, this.golgeli(G.DUMAN, ['uOlcek', 'uT', 'uIsik'])); Object.assign(this.duman.material, { transparent: true, depthWrite: false }); this.duman.frustumCulled = false; this.duman.renderOrder = 15; this.kasaba.add(this.duman);
    // Uçuşanlar ve havai fişek
    this.toz ??= new Ucusan(); const tg = new T.BufferGeometry(); for (const [a, d, n] of [['position', this.toz.p, 3], ['aTip', this.toz.tip, 1], ['aFaz', this.toz.faz, 1], ['aAlfa', this.toz.alfa, 1]]) tg.setAttribute(a, new T.BufferAttribute(d, n)); this.tozN = new T.Points(tg, this.golgeli(G.TOZ, ['uOlcek', 'uT', 'uGece', 'uIsik'])); Object.assign(this.tozN.material, { transparent: true, depthWrite: false }); this.tozN.position.y = -ZEMIN; this.tozN.frustumCulled = false; this.tozN.renderOrder = 30; this.kasaba.add(this.tozN);
    if (!this.fisekN) { const F = 900; this.f = { n: F, p: new Float32Array(F * 3), v: new Float32Array(F * 3), r: new Float32Array(F * 3), a: new Float32Array(F), s: 0, bas: 0, son: 0 }; const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.BufferAttribute(this.f.p, 3)); fg.setAttribute('aR', new T.BufferAttribute(this.f.r, 3)); fg.setAttribute('aA', new T.BufferAttribute(this.f.a, 1)); this.fisekN = new T.Points(fg, this.golgeli(G.FISEK, ['uOlcek'])); Object.assign(this.fisekN.material, { transparent: true, depthWrite: false, blending: T.AdditiveBlending }); this.fisekN.frustumCulled = false; this.fisekN.renderOrder = 25; this.sahne.add(this.fisekN); }
  }
  araziKur() {
    const HR = 96, HA = 264, p = [], n = [], c = [], a = [], ix = [], T1 = new T.Color(0xa39a88), YOL = new T.Color(0xa79c8a), TOP = new T.Color(0x3a2a1e), son = Math.sqrt(CAM * CAM - ZEMIN * ZEMIN) - .1;
    for (let i = 0; i <= HR; i++) for (let j = 0; j <= HA; j++) {
      const r = i / HR * son, q = j / HA * Math.PI * 2, x = Math.sin(q) * r, z = Math.cos(q) * r, t = teras(r, q), e = .05, dx = (yukseklik(x + e, z) - yukseklik(x - e, z)) / (2 * e), dz = (yukseklik(x, z + e) - yukseklik(x, z - e)) / (2 * e), l = Math.hypot(dx, 1, dz);
      p.push(x, t.y, z); n.push(-dx / l, 1 / l, -dz / l); const dik = sinirla((Math.hypot(dx, dz) - .7) / .9, 0, 1), yol = t.y > .001 && t.y < TEPE - .01 && t.f > -.4 && t.f < -.24 ? 1 : 0, k = dik > .15 ? T1 : YOL; c.push(k.r, k.g, k.b); a.push(1 - Math.max(dik, yol * .85));
      if (i < HR && j < HA) { const s = i * (HA + 1) + j, u = s + HA + 1; ix.push(s, u, u + 1, s, u + 1, s + 1); }
    }
    for (let j = 0; j <= HA; j++) { const q = j / HA * Math.PI * 2, x = Math.sin(q), z = Math.cos(q); for (const [r, y] of [[son, 0], [8.2, -1.3]]) { p.push(x * r, y, z * r); n.push(x, .1, z); c.push(TOP.r, TOP.g, TOP.b); a.push(0); } if (j < HA) { const s = (HR + 1) * (HA + 1) + j * 2; ix.push(s, s + 1, s + 3, s, s + 3, s + 2); } }
    const g = geometri({ p, n, c, i: ix }); g.setAttribute('aCim', new T.Float32BufferAttribute(a, 1)); const m = new T.Mesh(g, this.malzeme({ cim: true })); m.receiveShadow = true; m.castShadow = true; return m;
  }
  agacKur(yil) {
    const { yaprakli, cam } = agaclar(yil), o = new T.Object3D(), z = zar(yil ^ 77), silindir = (a, b, h, x, y, w, rz = 0, rx = 0) => boyali(new T.CylinderGeometry(a, b, h, 5).rotateZ(rz).rotateX(rx).translate(x, y, w), 0x5b4433);
    const top = (r, x, y, w) => { const g = new T.IcosahedronGeometry(r, 1), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const v = new T.Vector3().fromBufferAttribute(a, i), k = 1 + .16 * Math.sin(v.x * 31 + v.y * 17 + v.z * 23); a.setXYZ(i, v.x * k, v.y * k * .92, v.z * k); } g.computeVertexNormals(); return boyali(g.translate(x, y, w), 0xffffff); };
    const govde = birlestir([silindir(.025, .045, .55, 0, .27, 0), silindir(.012, .022, .36, -.09, .6, 0, .5), silindir(.012, .022, .36, .09, .62, .02, -.5), silindir(.01, .02, .34, 0, .64, .08, 0, .5), silindir(.01, .02, .32, .02, .62, -.08, 0, -.5)]), tac = birlestir([top(.21, -.1, .62, .02), top(.2, .12, .66, -.02), top(.19, .0, .82, .04), top(.15, .02, .6, .13)]);
    const koni = (r, h, y) => boyali(new T.ConeGeometry(r, h, 7).translate(0, y, 0), 0x2f5240), ck = birlestir([silindir(.04, .05, .25, 0, .1, 0), koni(.3, .5, .42), koni(.24, .44, .66), koni(.16, .38, .9)]);
    const diz = (g, m, l, renkli) => { const x = new T.InstancedMesh(g, m, l.length); l.forEach((a, i) => { o.position.set(a.x, a.y - .03, a.z); o.rotation.set(0, a.don, 0); o.scale.setScalar(a.boy); o.updateMatrix(); x.setMatrixAt(i, o.matrix); if (renkli) { const k = .82 + z() * .36; x.setColorAt(i, new T.Color(k, k * (.92 + z() * .16), k)); } }); x.castShadow = x.receiveShadow = true; this.kasaba.add(x); return x; };
    diz(govde, this.mal, yaprakli); this.tac = diz(tac, this.malzeme({ yaprak: true }), yaprakli, true); diz(ck, this.mal, cam, true);
  }
  saatKur(kule) {
    this.kollar = []; const m = new T.MeshBasicMaterial({ color: 0x2a2320 });
    for (let i = 0; i < 4; i++) { const y = new T.Group(); y.rotation.y = i * Math.PI / 2; y.position.y = KULE.saatY; kule.add(y); const k = [[.15, .036], [.21, .022]].map(([b, e], s) => { const h = new T.Mesh(new T.PlaneGeometry(e, b).translate(0, b / 2 - .02, 0), m); h.position.z = .385 + s * .003; y.add(h); return h; }); this.kollar.push(k); for (let d = 0; d < 12; d++) { const c = new T.Mesh(new T.PlaneGeometry(.014, d % 3 ? .028 : .05).translate(0, .2, 0), m); c.rotation.z = -d * Math.PI / 6; c.position.z = .383; y.add(c); } }
  }
  /** Kaç gün başladı ve hangi günlerin ışığı yanıyor. */
  gunler(g, dolu, canli) {
    this.dolu = dolu; const eski = this.g; this.g = g; let kirli = false;
    this.evler.forEach((e, k) => { const a = sinirla(g - k * HAFTA, 0, HAFTA); if (a !== e.asama) { e.m.geometry.dispose(); e.m.geometry = geometri(evKalibi(e.t, a)); if (canli && a > 0) e.buyu = a === 1 || a === 4 || a === 7 ? .8 : .94; e.asama = a; kirli = true; } });
    for (let n = 0; n < this.gs; n++) {
      const kl = n >= EV * HAFTA, var_ = n < g || kl, y = n < g && !!dolu(n); this.pencereler.setMatrixAt(n, var_ ? this.pm[n] : bos);
      if (y) { const [a, b, c] = this.renk.subarray(n * 3, n * 3 + 3); this.pencereler.setColorAt(n, tmp.setRGB(a, b, c)); } else this.pencereler.setColorAt(n, KARANLIK);
      const h = y ? kl && n === this.gs - 1 ? 2 : .2 + (n * 37 % 100) / 140 : 0; if (canli && h && !this.hg[n]) this.parla = { n, t: 0 }; this.hg[n] = h;
    }
    for (let k = 0; k < EV; k++) { let t = g >= (k + 1) * HAFTA; for (let i = 0; t && i < HAFTA; i++) t = !!dolu(k * HAFTA + i); this.dv.fill(t ? 1 : 0, k * 7, k * 7 + 7); }
    this.pencereler.instanceMatrix.needsUpdate = true; this.pencereler.instanceColor.needsUpdate = true; this.hale.geometry.attributes.aG.needsUpdate = true; this.duman.geometry.attributes.aVar.needsUpdate = true; if (kirli || eski < 0) this.golgeKirli = true;
  }
  /** Saat, ışık ve mevsim. zorla: {yukseklik, oran} oynatma sırasında gerçek saatin yerine geçer. */
  zaman(t, zorla) {
    const b = Date.UTC(t.getFullYear(), 0, 1), oran = zorla?.oran ?? (Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) - b) / 864e5 / gunSayisi(t.getFullYear()), g = gunes(t), yuk = zorla?.yukseklik ?? g.yukseklik, m = mevsim(oran), s = isik(yuk), u = this.u, kis = m.ortu;
    u.uKar.value = m.ortu; u.uCim.value.setRGB(...m.cim); u.uYaprak.value.setRGB(...m.yaprak); u.uTac.value = Math.max(.001, m.miktar); this.tac.visible = m.miktar > .06; const gl = m.miktar > .4; if (this.tac.castShadow !== gl) { this.tac.castShadow = gl; this.golgeKirli = true; }
    u.uUst.value.setRGB(...s.ust); u.uAlt.value.setRGB(...s.alt); u.uPus.value = kis * .7; u.uGece.value = s.gece; u.uEvre.value = zorla?.evre ?? ay(t).evre; this.toz.ayarla(m.ucusan); if (!this.tozHazir) { this.tozHazir = true; this.toz.yenile(); }
    const saat = zorla ? 35 : g.saatAcisi, a = sinirla(-saat, -80, 80) * Math.PI / 180, y = s.gece > .7 ? .95 : Math.max(.42, Math.sin(yuk * Math.PI / 180) * 1.3); this.gunesI.position.set(s.gece > .7 ? -13 : Math.sin(a) * 18, y * 17, s.gece > .7 ? 15 : 14); const yon = this.gunesI.position.toArray().map(x => Math.round(x * 4)).join(); if (yon !== this.yon) { this.yon = yon; this.golgeKirli = true; }
    this.gunesI.color.setRGB(...s.isik); this.gunesI.intensity = s.guc * (1 - kis * .1); this.dolgu.color.setRGB(...s.dolgu); this.dolgu.groundColor.setRGB(...s.alt).multiplyScalar(.45); this.dolgu.intensity = s.dolguGuc; this.lamba.intensity = 14 + 26 * s.gece;
    u.uIsik.value.setRGB(...s.isik).lerp(tmp.setRGB(1, 1, 1), .45).multiplyScalar(.62 + .38 * (1 - s.gece)); u.uRenk.value.setRGB(...[0, 1, 2].map(i => [.105, .205, .172][i] * (1 - s.gece) + [.022, .052, .046][i] * s.gece));
    const gn = Math.round(oran * 365); u.uAmpul.value = gn < 8 || gn > 344 ? .45 + .55 * s.gece : 0;
    const st = zorla ? new Date(2000, 0, 1, 10, 10) : t; for (const [k, d] of this.kollar) { k.rotation.z = -(st.getHours() % 12 + st.getMinutes() / 60) * Math.PI / 6; d.rotation.z = -st.getMinutes() * Math.PI / 30; }
  }
  odakla(n) { // n: gün; null: bütün küre
    const k = this.k; if (n == null) { k.yakinH = 0; k.odakH.set(0, ZEMIN + 2, 0); k.yukH = .2; this.secili = null; return; }
    const y = yer(n), kl = y.ev === EV, p = kl ? { x: 0, y: TEPE + 1.7, z: 0, aci: k.donH } : this.evler[y.ev].p; this.secili = n; k.yakinH = kl ? .72 : 1; k.yukH = kl ? .16 : .3; k.odakH.set(0, ZEMIN + p.y + (kl ? 0 : .7), kl ? 0 : p.r + .3); if (!kl) this.don(p.aci); k.hiz = 0;
  }
  don(aci) { const k = this.k; let f = (-aci - k.donH) % (Math.PI * 2); if (f > Math.PI) f -= Math.PI * 2; if (f < -Math.PI) f += Math.PI * 2; k.donH += f; }
  boyut(w, h, ust = 0, alt = 0, oran, sag = 0) { this.w = w; this.h = h; this.pay = { ust, alt, sag }; this.cizer.setPixelRatio(oran ?? this.oran ?? Math.min(devicePixelRatio || 1, 2)); this.cizer.setSize(w, h, false); this.yerles(); }
  yerles() {
    const { w, h, k } = this, sw = w - this.pay.sag, sh = h - this.pay.ust - this.pay.alt, uzak = Math.min(sw / 21.6, sh / 26), yakin = Math.max(uzak * 3, Math.min(sw / 3.1, sh / 3.6)), e = k.yakin * k.yakin * (3 - 2 * k.yakin), ppu = uzak * (yakin / uzak) ** e, D = h / (2 * TAN * ppu), c = this.kamera;
    const hx = 0, hy = k.odak.y * e - 2.1 * (1 - e), hz = k.odak.z * e, cy = Math.cos(k.yuk), sy = Math.sin(k.yuk); c.aspect = w / h; c.near = Math.max(.5, D - 90); c.far = D + 90; c.position.set(hx, hy + D * sy, hz + D * cy); c.lookAt(hx, hy, hz); c.setViewOffset(w, h, this.pay.sag / 2, (this.pay.alt - this.pay.ust) / 2, w, h);
    this.u.uOlcek.value = h * this.cizer.getPixelRatio() / (2 * TAN); this.u.uOran.value = w / h; const uf = new T.Vector3(0, YER, -70).project(c); this.u.uUfuk.value = uf.y * .5 + .5; this.kasaba.rotation.y = k.don;
  }
  salla(g = 1, yon = 0) { this.toz.salla(this.yavas ? g * .5 : g, yon); }
  fisek(sure = 9) { if (!this.yavas) { this.f.son = sure; this.f.bas = 0; } }
  fisekAdim(dt) {
    const f = this.f; if (f.son <= 0 && !f.canli) return; f.son -= dt; f.bas -= dt;
    if (f.son > 0 && f.bas <= 0) { f.bas = .28 + Math.random() * .55; const R = [[1, .5, .2], [1, .82, .4], [.4, .85, 1], [1, .35, .45], [.6, 1, .6], [.95, .9, 1]], r = R[Math.random() * R.length | 0], x = (Math.random() - .5) * 10, y = 3.2 + Math.random() * 3.6, z = -2.5 + Math.random() * 3 - 1, hz = 2 + Math.random() * 1.5; for (let i = 0; i < 80; i++) { const j = f.s = (f.s + 1) % f.n, a = Math.random() * 6.283, u = Math.random() * 2 - 1, q = Math.sqrt(1 - u * u), h = hz * (.82 + Math.random() * .25); f.p.set([x, y, z], j * 3); f.v.set([Math.cos(a) * q * h, u * h, Math.sin(a) * q * h], j * 3); f.r.set(r, j * 3); f.a[j] = 1.25; } }
    let canli = 0; for (let i = 0; i < f.n; i++) if (f.a[i] > 0) { canli++; const j = i * 3, s = Math.exp(-dt * 1.5); f.v[j] *= s; f.v[j + 1] = f.v[j + 1] * s - dt * .9; f.v[j + 2] *= s; for (let q = 0; q < 3; q++) f.p[j + q] += f.v[j + q] * dt; f.a[i] = Math.hypot(f.p[j], f.p[j + 1], f.p[j + 2]) > CAM - .4 ? 0 : f.a[i] - dt * .72; }
    f.canli = canli; const a = this.fisekN.geometry.attributes; a.position.needsUpdate = a.aR.needsUpdate = a.aA.needsUpdate = true; this.fisekN.visible = canli > 0;
  }
  ilerle(dt) {
    const k = this.k, u = this.u, y = 1 - Math.exp(-dt * 4.2), sure = Math.min(dt, .1); u.uT.value += sure;
    if (this.kendi && !this.tutuyor && !this.yavas && k.yakinH === 0) k.donH += sure * .035; k.donH += k.hiz * sure; k.hiz *= Math.exp(-dt * 2.6);
    k.don += (k.donH - k.don) * (this.tutuyor ? 1 : y * 1.2 > 1 ? 1 : y * 1.2); k.yuk += (k.yukH - k.yuk) * y; k.yakin += (k.yakinH - k.yakin) * y; k.odak.lerp(k.odakH, y); if (Math.abs(k.don - (this.golgeDon ?? 9)) > .008) { this.golgeDon = k.don; this.golgeKirli = true; }
    for (const e of this.evler) if (e.buyu < 1) { e.buyu = Math.min(1, e.buyu + dt * 1.1); e.m.scale.y = e.buyu; this.golgeKirli = true; }
    if (this.parla) { const p = this.parla; p.t += dt; this.hg[p.n] = p.t < 1.6 && this.hg[p.n] ? 1 : this.hg[p.n] ? this.hg[p.n] >= 2 ? 2 : .5 : 0; this.hale.geometry.attributes.aG.needsUpdate = true; if (p.t > 1.6) this.parla = null; }
    this.toz.adim(dt); const a = this.tozN.geometry.attributes; a.position.needsUpdate = a.aAlfa.needsUpdate = a.aTip.needsUpdate = true; this.fisekAdim(sure); if (this.caliyor) this.anahtar.rotation.x -= dt * .9;
    this.yerles();
  }
  ciz() { if (this.golgeKirli) { this.cizer.shadowMap.needsUpdate = true; this.golgeKirli = false; } this.cizer.render(this.sahne, this.kamera); }
  /** Ekranda dokunulan yere en yakın görünür pencere (gün) ya da 'anahtar'. */
  dokun(x, y) {
    const v = new T.Vector3(), is = new T.Raycaster(), kon = new T.Vector2(x / this.w * 2 - 1, 1 - y / this.h * 2); is.setFromCamera(kon, this.kamera); if (is.intersectObject(this.anahtar).length) return 'anahtar';
    const c = this.kamera, m = this.kasaba; m.updateMatrixWorld(); let en = null, eu = this.k.yakin > .5 ? 34 : 24; const s = Math.sin(m.rotation.y), co = Math.cos(m.rotation.y), nr = this.hale.geometry.attributes.normal.array;
    for (let n = 0; n < this.gs; n++) { if (n >= this.g) continue; const nz = -nr[n * 3] * s + nr[n * 3 + 2] * co; if (nz < .15 && n < EV * HAFTA) continue; v.fromArray(this.hp, n * 3).applyMatrix4(m.matrixWorld).project(c); const u = Math.hypot((v.x + 1) / 2 * this.w - x, (1 - v.y) / 2 * this.h - y); if (u < eu && !this.ortuk(n)) { eu = u; en = n; } } return en;
  }
  ortuk(n) { const v = new T.Vector3().fromArray(this.hp, n * 3).applyMatrix4(this.kasaba.matrixWorld), c = this.kamera.position, y = c.clone().sub(v), l = y.length(), r = new T.Raycaster(v, y.normalize(), .05, l); return r.intersectObjects(this.evler.filter(e => e.asama > 0 && Math.abs(Math.floor(n / HAFTA) - this.evler.indexOf(e)) < 26).map(e => e.m), false).length > 0; }
  /** Kart için ayrı boyutta tek kare çizer ve sonucu verilen tuvale kopyalar. */
  resim(hedef, w, h, alt) {
    const e = { w: this.w, h: this.h, pay: this.pay, o: this.cizer.getPixelRatio(), k: { ...this.k, odak: this.k.odak.clone() } }; Object.assign(this.k, { yakin: 0, yuk: .2 }); this.boyut(w, h, 40, alt, 1); this.golgeKirli = true; this.ciz(); hedef.drawImage(this.cizer.domElement, 0, 0, w, h);
    Object.assign(this.k, e.k); this.boyut(e.w, e.h, e.pay.ust, e.pay.alt, e.o, e.pay.sag); this.golgeKirli = true; this.ciz();
  }
}
const tmp = new T.Color();
