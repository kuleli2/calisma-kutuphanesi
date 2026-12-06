/** Sky colour, sun, moon and stars driven by the day cycle. */
import * as THREE from 'three';
import { daylight, sunAngle } from '../world/daycycle';

function lerpColor(a: THREE.Color, b: THREE.Color, t: number) {
  return a.clone().lerp(b, t);
}

function discTexture(draw: (ctx: CanvasRenderingContext2D, s: number) => void, size = 32) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  draw(ctx, size);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const DAY = new THREE.Color('#8fd3ff');
const DUSK = new THREE.Color('#ffb07a');
const NIGHT = new THREE.Color('#141a3a');

export class Sky {
  readonly group = new THREE.Group();
  readonly color = new THREE.Color();
  private sun: THREE.Sprite;
  private moon: THREE.Sprite;
  private stars: THREE.Points;
  private starMat: THREE.PointsMaterial;

  constructor() {
    const sunTex = discTexture((ctx, s) => {
      ctx.fillStyle = '#fff3b0'; ctx.fillRect(4, 4, s - 8, s - 8);
      ctx.fillStyle = '#ffd84a'; ctx.fillRect(8, 8, s - 16, s - 16);
    });
    this.sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: sunTex, fog: false, depthWrite: false }));
    this.sun.scale.setScalar(40);
    const moonTex = discTexture((ctx, s) => {
      ctx.fillStyle = '#eef2ff'; ctx.fillRect(6, 6, s - 12, s - 12);
      ctx.fillStyle = '#c9d0e8'; ctx.fillRect(10, 12, 5, 5); ctx.fillRect(18, 18, 4, 4); ctx.fillRect(14, 22, 3, 3);
    });
    this.moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex, fog: false, depthWrite: false }));
    this.moon.scale.setScalar(30);

    const n = 700;
    const pos = new Float32Array(n * 3);
    let seed = 12345;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < n; i++) {
      const u = rnd() * 2 - 1, th = rnd() * Math.PI * 2;
      const r = Math.sqrt(1 - u * u);
      pos[i * 3] = r * Math.cos(th) * 400;
      pos[i * 3 + 1] = Math.abs(u) * 400;
      pos[i * 3 + 2] = r * Math.sin(th) * 400;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.starMat = new THREE.PointsMaterial({ color: '#ffffff', size: 2, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false });
    this.stars = new THREE.Points(g, this.starMat);
    for (const o of [this.sun, this.moon, this.stars]) { o.renderOrder = -10; o.frustumCulled = false; }
    this.group.add(this.sun, this.moon, this.stars);
  }

  /** t: time of day in [0,1). Returns daylight factor. */
  update(t: number, camPos: THREE.Vector3): number {
    const d = daylight(t);
    const a = sunAngle(t);
    const sunDir = new THREE.Vector3(Math.cos(a), Math.sin(a), 0.25).normalize();
    this.group.position.copy(camPos);
    this.sun.position.copy(sunDir).multiplyScalar(350);
    this.moon.position.copy(sunDir).multiplyScalar(-350);
    const horizon = Math.max(0, 1 - Math.abs(Math.sin(a)) * 3); // dusk/dawn glow
    const base = lerpColor(NIGHT, DAY, d);
    this.color.copy(lerpColor(base, DUSK, horizon * 0.6 * (d > 0.05 ? 1 : 0.3)));
    this.starMat.opacity = Math.max(0, 1 - d * 2.2);
    this.stars.visible = this.starMat.opacity > 0.01;
    this.stars.rotation.y = t * Math.PI * 2;
    return 0.2 + d * 0.8;
  }
}
