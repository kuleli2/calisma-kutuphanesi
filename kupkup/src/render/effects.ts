/** Visual effects and small entities: Küpçük, balloons, particles, candy rain, mirror plane. */
import * as THREE from 'three';
import { blockDef } from '../world/blocks';
import { PAINT_PALETTE } from '../world/constants';
import type { Floater } from '../world/world';
import { tileData, TILE } from './textures';

function tileCanvasTexture(name: string): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = TILE;
  const ctx = c.getContext('2d')!;
  ctx.putImageData(new ImageData(new Uint8ClampedArray(tileData(name)), TILE, TILE), 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const blockMatCache = new Map<number, THREE.MeshBasicMaterial[]>();
export function blockMaterials(id: number): THREE.MeshBasicMaterial[] {
  let m = blockMatCache.get(id);
  if (!m) {
    const d = blockDef(id);
    const [top, bottom, side] = d.tiles.map((n) => new THREE.MeshBasicMaterial({ map: tileCanvasTexture(n), transparent: d.pass !== 'opaque', alphaTest: 0.1 }));
    m = [side, side, top, bottom, side, side];
    blockMatCache.set(id, m);
  }
  return m;
}

/** Küpçük's face texture. */
function kupcukTexture(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 16;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#7fe0c9'; ctx.fillRect(0, 0, 16, 16);
  ctx.fillStyle = '#5cc7ae'; ctx.fillRect(0, 14, 16, 2);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(3, 5, 3, 4); ctx.fillRect(10, 5, 3, 4);
  ctx.fillStyle = '#1d2b3a'; ctx.fillRect(4, 6, 2, 3); ctx.fillRect(11, 6, 2, 3);
  ctx.fillStyle = '#ff8fab'; ctx.fillRect(2, 10, 2, 1); ctx.fillRect(12, 10, 2, 1);
  ctx.fillStyle = '#1d2b3a'; ctx.fillRect(6, 11, 4, 1); ctx.fillRect(5, 10, 1, 1); ctx.fillRect(10, 10, 1, 1);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function glowTexture(color: string): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

interface Particle { v: THREE.Vector3; life: number; max: number }

export class Effects {
  readonly group = new THREE.Group();
  // Küpçük
  readonly kupcuk: THREE.Group;
  private kupBody: THREE.Mesh;
  private kupMat: THREE.MeshBasicMaterial;
  private kupSideMat: THREE.MeshBasicMaterial;
  private kupGlow: THREE.Sprite;
  // floaters
  private floaterMeshes = new Map<number, THREE.Mesh>();
  // particle bursts (instanced cubes)
  private burst: THREE.InstancedMesh;
  private burstData: Particle[] = [];
  private burstCursor = 0;
  // candy
  private candy: THREE.InstancedMesh;
  private candyPos: Float32Array;
  private candyVel: Float32Array;
  private readonly CANDY = 260;
  // mirror plane
  readonly mirrorPlane: THREE.Mesh;
  private tmpM = new THREE.Matrix4();
  private tmpQ = new THREE.Quaternion();
  private tmpS = new THREE.Vector3();
  private tmpP = new THREE.Vector3();
  private tmpC = new THREE.Color();

  constructor() {
    // Küpçük
    const face = kupcukTexture();
    this.kupMat = new THREE.MeshBasicMaterial({ map: face });
    this.kupSideMat = new THREE.MeshBasicMaterial({ color: '#7fe0c9' });
    const mats = [this.kupSideMat, this.kupSideMat, this.kupSideMat, this.kupSideMat, this.kupMat, this.kupSideMat];
    this.kupBody = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), mats);
    this.kupBody.position.y = 0.25;
    const antenna = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.06), new THREE.MeshBasicMaterial({ color: '#3a9a85' }));
    antenna.position.set(0, 0.58, 0);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), new THREE.MeshBasicMaterial({ color: '#ffd84a' }));
    bulb.position.set(0, 0.7, 0);
    this.kupGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(255,240,170,0.9)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.kupGlow.scale.setScalar(2.2);
    this.kupGlow.position.y = 0.35;
    this.kupcuk = new THREE.Group();
    this.kupcuk.add(this.kupBody, antenna, bulb, this.kupGlow);
    this.kupBody.add(antenna, bulb);
    antenna.position.y -= 0.25; bulb.position.y -= 0.25;
    this.group.add(this.kupcuk);

    // Particle bursts
    this.burst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), new THREE.MeshBasicMaterial({ color: '#ffffff' }), 160);
    this.burst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.burst.frustumCulled = false;
    for (let i = 0; i < 160; i++) {
      this.burstData.push({ v: new THREE.Vector3(), life: 0, max: 1 });
      this.burst.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0));
      this.burst.setColorAt(i, new THREE.Color('#ffffff'));
    }
    this.group.add(this.burst);

    // Candy rain
    this.candy = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), new THREE.MeshBasicMaterial({ color: '#ffffff' }), this.CANDY);
    this.candy.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.candy.frustumCulled = false;
    this.candyPos = new Float32Array(this.CANDY * 3);
    this.candyVel = new Float32Array(this.CANDY);
    const candyColors = ['#ff5fa2', '#ffd23f', '#4cc9f0', '#a8e05f', '#b15cff', '#ff8c2e', '#ffffff'];
    for (let i = 0; i < this.CANDY; i++) {
      this.candy.setColorAt(i, new THREE.Color(candyColors[i % candyColors.length]));
      this.candyPos[i * 3 + 1] = -9999;
      this.candyVel[i] = 3 + Math.random() * 3;
    }
    this.candy.visible = false;
    this.group.add(this.candy);

    // Mirror plane
    const pc = document.createElement('canvas');
    pc.width = pc.height = 64;
    const pctx = pc.getContext('2d')!;
    pctx.fillStyle = 'rgba(120,200,255,0.18)'; pctx.fillRect(0, 0, 64, 64);
    pctx.strokeStyle = 'rgba(200,240,255,0.6)'; pctx.lineWidth = 2; pctx.strokeRect(1, 1, 62, 62);
    const ptex = new THREE.CanvasTexture(pc);
    ptex.wrapS = ptex.wrapT = THREE.RepeatWrapping;
    ptex.repeat.set(24, 24);
    this.mirrorPlane = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), new THREE.MeshBasicMaterial({ map: ptex, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    this.mirrorPlane.visible = false;
    this.group.add(this.mirrorPlane);
  }

  updateKupcuk(x: number, y: number, z: number, yaw: number, squash: number, daylight: number, night: boolean, t: number) {
    this.kupcuk.position.set(x, y, z);
    this.kupcuk.rotation.y = yaw;
    const sy = 1 - squash, sxz = 1 + squash * 0.5;
    this.kupBody.scale.set(sxz, sy, sxz);
    this.kupBody.position.y = 0.25 * sy;
    const glow = night ? 1 : 0;
    const b = Math.max(daylight, 0.25 + glow * 0.75);
    this.kupMat.color.setScalar(b);
    this.kupSideMat.color.set('#7fe0c9').multiplyScalar(b);
    this.kupGlow.visible = night;
    (this.kupGlow.material as THREE.SpriteMaterial).opacity = 0.6 + Math.sin(t * 3) * 0.15;
  }

  updateFloaters(floaters: Floater[], daylight: number) {
    const seen = new Set<number>();
    for (const f of floaters) {
      seen.add(f.id);
      let m = this.floaterMeshes.get(f.id);
      if (!m) {
        m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), blockMaterials(f.blockId));
        this.floaterMeshes.set(f.id, m);
        this.group.add(m);
      }
      m.position.set(f.x + 0.5, f.y + 0.5 + Math.sin(performance.now() / 300 + f.id) * 0.03, f.z + 0.5);
      m.rotation.y = Math.sin(performance.now() / 700 + f.id) * 0.08;
    }
    for (const [id, m] of this.floaterMeshes) {
      if (!seen.has(id)) { m.geometry.dispose(); m.removeFromParent(); this.floaterMeshes.delete(id); }
    }
    for (const mats of blockMatCache.values()) for (const m of mats) m.color.setScalar(Math.max(0.3, daylight));
  }

  /** Spawn a burst of little cubes (breaking blocks, teleport sparkles, paint splats). */
  spawnBurst(x: number, y: number, z: number, color: string, count = 12, speed = 3, life = 0.7) {
    const col = this.tmpC.set(color);
    for (let k = 0; k < count; k++) {
      const i = this.burstCursor++ % this.burstData.length;
      const p = this.burstData[i];
      p.v.set((Math.random() - 0.5) * speed, Math.random() * speed * 0.8 + 1, (Math.random() - 0.5) * speed);
      p.life = p.max = life * (0.7 + Math.random() * 0.6);
      this.tmpM.makeTranslation(x + (Math.random() - 0.5) * 0.6, y + (Math.random() - 0.5) * 0.6, z + (Math.random() - 0.5) * 0.6);
      this.burst.setMatrixAt(i, this.tmpM);
      this.burst.setColorAt(i, col);
    }
    this.burst.instanceMatrix.needsUpdate = true;
    if (this.burst.instanceColor) this.burst.instanceColor.needsUpdate = true;
  }

  sparkle(x: number, y: number, z: number, color: string) {
    this.spawnBurst(x, y, z, color, 26, 4.5, 1.0);
    this.spawnBurst(x, y + 1, z, '#ffffff', 14, 3.5, 0.8);
  }

  update(dt: number, cam: THREE.Vector3, candyIntensity: number) {
    // bursts
    let any = false;
    for (let i = 0; i < this.burstData.length; i++) {
      const p = this.burstData[i];
      if (p.life <= 0) continue;
      any = true;
      p.life -= dt;
      this.burst.getMatrixAt(i, this.tmpM);
      this.tmpM.decompose(this.tmpP, this.tmpQ, this.tmpS);
      p.v.y -= 12 * dt;
      this.tmpP.addScaledVector(p.v, dt);
      const s = Math.max(0, p.life / p.max);
      this.tmpS.setScalar(s);
      this.tmpM.compose(this.tmpP, this.tmpQ, this.tmpS);
      this.burst.setMatrixAt(i, this.tmpM);
    }
    if (any) this.burst.instanceMatrix.needsUpdate = true;

    // candy rain around the camera
    const count = Math.floor(this.CANDY * candyIntensity);
    this.candy.visible = count > 0;
    if (count > 0) {
      this.candy.count = count;
      const t = performance.now() / 1000;
      for (let i = 0; i < count; i++) {
        let y = this.candyPos[i * 3 + 1];
        if (y < cam.y - 12 || y > cam.y + 40) {
          this.candyPos[i * 3] = cam.x + (Math.random() - 0.5) * 36;
          this.candyPos[i * 3 + 2] = cam.z + (Math.random() - 0.5) * 36;
          y = cam.y + 10 + Math.random() * 20;
        }
        y -= this.candyVel[i] * dt;
        this.candyPos[i * 3 + 1] = y;
        this.tmpQ.setFromEuler(new THREE.Euler(t * 2 + i, t * 3 + i * 0.7, 0));
        this.tmpP.set(this.candyPos[i * 3] + Math.sin(t + i) * 0.3, y, this.candyPos[i * 3 + 2]);
        this.tmpS.set(1, i % 3 === 0 ? 2.2 : 1, 1);
        this.tmpM.compose(this.tmpP, this.tmpQ, this.tmpS);
        this.candy.setMatrixAt(i, this.tmpM);
      }
      this.candy.instanceMatrix.needsUpdate = true;
    }
  }

  setMirror(visible: boolean, axis: 'x' | 'z', plane: number, px: number, py: number, pz: number) {
    this.mirrorPlane.visible = visible;
    if (!visible) return;
    if (axis === 'x') { this.mirrorPlane.position.set(plane, py, pz); this.mirrorPlane.rotation.set(0, Math.PI / 2, 0); }
    else { this.mirrorPlane.position.set(px, py, plane); this.mirrorPlane.rotation.set(0, 0, 0); }
  }
}

export function paintColor(i: number): string {
  return PAINT_PALETTE[i] || '#ffffff';
}
