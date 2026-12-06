/**
 * Time machine: replays a world's action log on a fresh copy of the same seed,
 * like a sped-up film. Rendering/camera is handled by the game.
 */
import { applyAction, type Action } from '../world/actions';
import { World } from '../world/world';

export const SPEEDS = [1, 5, 20] as const;
/** Actions per second at 1x. */
const BASE_RATE = 4;

export class TimeMachine {
  readonly world: World;
  private i = 0;
  private acc = 0;
  speed: number = 5;
  playing = true;
  readonly center: [number, number, number];
  readonly radius: number;

  constructor(seed: string, readonly actions: Action[]) {
    this.world = new World(seed);
    // Orbit around the bounding box of all the building work.
    if (actions.length) {
      let minX = Infinity, minY = Infinity, minZ = Infinity, maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
      for (const a of actions) {
        minX = Math.min(minX, a.pos[0]); maxX = Math.max(maxX, a.pos[0]);
        minY = Math.min(minY, a.pos[1]); maxY = Math.max(maxY, a.pos[1]);
        minZ = Math.min(minZ, a.pos[2]); maxZ = Math.max(maxZ, a.pos[2]);
      }
      this.center = [(minX + maxX) / 2 + 0.5, (minY + maxY) / 2, (minZ + maxZ) / 2 + 0.5];
      this.radius = Math.max(10, Math.hypot(maxX - minX, maxZ - minZ) * 0.75 + 8);
    } else {
      this.center = [0, 40, 0];
      this.radius = 20;
    }
  }

  get progress() { return this.actions.length ? this.i / this.actions.length : 1; }
  get done() { return this.i >= this.actions.length; }
  get index() { return this.i; }

  restart() {
    for (const [key, e] of this.world.edits) {
      void key;
      e.clear();
    }
    this.world.edits.clear();
    this.world.floaters.length = 0;
    for (const c of [...this.world.chunks.values()]) {
      const fresh = this.world.gen.generateChunk(c.cx, c.cz);
      for (let k = 0; k < fresh.length; k++) {
        if (c.blocks[k] !== fresh[k] || c.paint[k]) {
          c.blocks[k] = fresh[k];
          c.paint[k] = 0;
        }
      }
      c.version++;
    }
    this.world.rebuildIndexes();
    this.i = 0;
    this.acc = 0;
  }

  /** Advance playback; returns how many actions were applied. */
  step(dt: number, onApply?: (a: Action) => void): number {
    if (!this.playing || this.done) return 0;
    this.acc += dt * BASE_RATE * this.speed;
    let n = 0;
    while (this.acc >= 1 && !this.done) {
      this.acc -= 1;
      const a = this.actions[this.i++];
      applyAction(this.world, a);
      this.world.settleFloaters();
      onApply?.(a);
      n++;
    }
    return n;
  }
}
