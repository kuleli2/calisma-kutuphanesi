/** Owns the Three.js renderer, scene, camera and per-frame drawing of world state. */
import * as THREE from 'three';
import type { World } from '../world/world';
import { ChunkRenderer } from './chunks';
import { createBlockMaterials, type BlockMaterials } from './blockMaterial';
import { Sky } from './sky';

export class Renderer {
  readonly gl: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly mats: BlockMaterials;
  readonly sky = new Sky();
  readonly fx = new THREE.Group();
  chunks: ChunkRenderer | null = null;
  private highlight: THREE.LineSegments;
  private fogColor = new THREE.Color();
  private underwaterColor = new THREE.Color('#1f5fae');
  // adaptive resolution
  pixelRatio = 1;
  private maxRatio = 1;
  private frameTimes: number[] = [];
  private lastAdapt = 0;
  autoResolution = true;
  viewDistance = 4;

  constructor(readonly canvas: HTMLCanvasElement) {
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false });
    this.maxRatio = Math.min(window.devicePixelRatio || 1, 2);
    this.pixelRatio = Math.min(this.maxRatio, matchMedia('(pointer: coarse)').matches ? 1.25 : this.maxRatio);
    this.gl.setPixelRatio(this.pixelRatio);
    this.camera = new THREE.PerspectiveCamera(72, 1, 0.05, 700);
    this.camera.rotation.order = 'YXZ';
    this.mats = createBlockMaterials();
    this.scene.add(this.sky.group, this.fx);
    const box = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.004, 1.004, 1.004));
    this.highlight = new THREE.LineSegments(box, new THREE.LineBasicMaterial({ color: '#1b1b2f', transparent: true, opacity: 0.75 }));
    this.highlight.visible = false;
    this.scene.add(this.highlight);
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.gl.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  setWorld(world: World | null) {
    this.chunks?.dispose();
    this.chunks = null;
    if (world) {
      this.chunks = new ChunkRenderer(world, this.mats);
      this.chunks.viewDistance = this.viewDistance;
      this.scene.add(this.chunks.root);
    }
  }

  setViewDistance(d: number) {
    this.viewDistance = d;
    if (this.chunks) this.chunks.viewDistance = d;
  }

  setHighlight(pos: [number, number, number] | null) {
    this.highlight.visible = !!pos;
    if (pos) this.highlight.position.set(pos[0] + 0.5, pos[1] + 0.5, pos[2] + 0.5);
  }

  /** Adjust pixel ratio based on measured frame time. */
  private adapt(dt: number, now: number) {
    this.frameTimes.push(dt);
    if (this.frameTimes.length > 120) this.frameTimes.shift();
    if (!this.autoResolution || now - this.lastAdapt < 2000 || this.frameTimes.length < 60) return;
    this.lastAdapt = now;
    const avg = this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length;
    const fps = 1 / avg;
    let r = this.pixelRatio;
    if (fps < 28 && r > 0.5) r = Math.max(0.5, r - 0.15);
    else if (fps > 55 && r < this.maxRatio) r = Math.min(this.maxRatio, r + 0.1);
    if (r !== this.pixelRatio) {
      this.pixelRatio = r;
      this.gl.setPixelRatio(r);
      this.resize();
      this.frameTimes.length = 0;
    }
  }

  /**
   * Draw a frame. `timeOfDay` in [0,1); `underwater` tints fog.
   */
  render(dt: number, timeOfDay: number, underwater: boolean, focusX: number, focusZ: number) {
    const now = performance.now();
    this.adapt(dt, now);
    this.chunks?.update(focusX, focusZ);
    const day = this.sky.update(timeOfDay, this.camera.position);
    this.mats.setDaylight(day);
    const far = this.viewDistance * 16;
    if (underwater) {
      this.fogColor.copy(this.underwaterColor).multiplyScalar(Math.max(0.3, day));
      this.mats.setFog(this.fogColor, 1, 18);
    } else {
      this.fogColor.copy(this.sky.color);
      this.mats.setFog(this.fogColor, far * 0.55, far * 0.95);
    }
    this.scene.background = this.fogColor;
    this.gl.render(this.scene, this.camera);
  }
}
