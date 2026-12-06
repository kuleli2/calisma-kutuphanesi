/** Küpçük: a little cube friend that follows the player around. */
import { B, isSolid } from '../world/blocks';
import { stepBody, unstick, type Body } from '../world/physics';
import { hash3 } from '../world/rng';
import type { World } from '../world/world';

export interface KupcukEvents {
  hopped: boolean;
  chirp: boolean;
  flower: [number, number, number] | null;
}

export class Kupcuk {
  readonly body: Body = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, width: 0.5, height: 0.5, stepHeight: 0, onGround: false, inWater: false, flying: false };
  yaw = 0;
  /** Squash & stretch amount for the renderer. */
  squash = 0;
  private hopTimer = 2;
  private idle = 0;
  private flowerCooldown = 10;
  private chirpTimer = 8;
  private lastPlayer = { x: 0, z: 0 };
  private flowerCount = 0;

  placeNear(world: World, x: number, y: number, z: number) {
    this.body.x = x + 1.2; this.body.y = y + 0.5; this.body.z = z + 1.2;
    this.body.vx = this.body.vy = this.body.vz = 0;
    unstick(world, this.body);
  }

  update(dt: number, world: World, px: number, py: number, pz: number, playerYaw: number): KupcukEvents {
    const ev: KupcukEvents = { hopped: false, chirp: false, flower: null };
    const b = this.body;
    // Follow point: in front of the player and a little to the right, so it stays in view.
    const tx = px - Math.sin(playerYaw) * 2.4 + Math.cos(playerYaw) * 1.4;
    const tz = pz - Math.cos(playerYaw) * 2.4 - Math.sin(playerYaw) * 1.4;
    const dx = tx - b.x, dz = tz - b.z;
    const dist = Math.hypot(dx, dz);
    const dy = py - b.y;
    if (dist > 22 || Math.abs(dy) > 14) {
      this.placeNear(world, px, py, pz);
      ev.chirp = true;
      return ev;
    }
    let wishX = 0, wishZ = 0;
    if (dist > 1.2) {
      const sp = dist > 6 ? 7.5 : 4.2;
      wishX = (dx / dist) * sp; wishZ = (dz / dist) * sp;
      this.yaw = Math.atan2(dx, dz);
    } else {
      this.yaw += Math.sin(performance.now() / 900) * dt * 0.6;
    }

    // Jump over obstacles in the way, or hop for fun.
    let jump = false;
    if (b.onGround && dist > 1.2) {
      const ax = Math.floor(b.x + Math.sign(wishX) * 0.6), az = Math.floor(b.z + Math.sign(wishZ) * 0.6);
      if (isSolid(world.getBlock(ax, Math.floor(b.y + 0.1), Math.floor(b.z))) || isSolid(world.getBlock(Math.floor(b.x), Math.floor(b.y + 0.1), az))) jump = true;
    }
    this.hopTimer -= dt;
    if (this.hopTimer <= 0 && b.onGround) { jump = true; this.hopTimer = 2.5 + Math.random() * 4; ev.hopped = true; }
    if (b.inWater) jump = true;
    const wasGround = b.onGround;
    stepBody(world, b, { wishX, wishZ, jump, down: false, jumpVelocity: 8.4, flySpeed: 0 }, dt);
    if (jump && wasGround) this.squash = -0.35;
    if (b.onGround && !wasGround) this.squash = 0.4;
    this.squash *= Math.exp(-8 * dt);

    // Idle player: plant a flower next to them.
    const moved = Math.hypot(px - this.lastPlayer.x, pz - this.lastPlayer.z) > 0.05;
    this.lastPlayer = { x: px, z: pz };
    this.idle = moved ? 0 : this.idle + dt;
    this.flowerCooldown -= dt;
    if (this.idle > 10 && this.flowerCooldown <= 0 && dist < 4) {
      const spot = this.findFlowerSpot(world, Math.floor(px), Math.floor(py), Math.floor(pz));
      if (spot) { ev.flower = spot; ev.chirp = true; }
      this.flowerCooldown = 18;
    }
    this.chirpTimer -= dt;
    if (this.chirpTimer <= 0) { this.chirpTimer = 12 + Math.random() * 20; ev.chirp = dist < 10; }
    return ev;
  }

  private findFlowerSpot(world: World, px: number, py: number, pz: number): [number, number, number] | null {
    const n = this.flowerCount++;
    for (let k = 0; k < 16; k++) {
      const ang = hash3(7, n, k, 0) * Math.PI * 2;
      const r = 1 + Math.floor(hash3(9, n, k, 1) * 2);
      const x = px + Math.round(Math.cos(ang) * r), z = pz + Math.round(Math.sin(ang) * r);
      for (let y = py + 1; y >= py - 2; y--) {
        const below = world.getBlock(x, y - 1, z);
        if (world.getBlock(x, y, z) === B.Air && (below === B.Grass || below === B.Dirt || below === B.SnowGrass)) return [x, y, z];
      }
    }
    return null;
  }
}
