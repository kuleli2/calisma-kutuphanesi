/**
 * Player / entity physics: gravity, jumping, AABB collision (axis clipping),
 * one-block auto-step, swimming, flying and the bouncy mushroom.
 * Pure logic: only needs a World.
 */
import { B, isSolid } from './blocks';
import type { World } from './world';

export const GRAVITY = 28;
export const MUSHROOM_HEIGHT = 8.6;

export interface Body {
  x: number; y: number; z: number; // feet centre
  vx: number; vy: number; vz: number;
  width: number;
  height: number;
  stepHeight: number;
  onGround: boolean;
  inWater: boolean;
  flying: boolean;
}

export interface MoveInput {
  /** Desired horizontal velocity (already rotated to world space). */
  wishX: number;
  wishZ: number;
  jump: boolean;
  down: boolean;
  jumpVelocity: number;
  flySpeed: number;
}

export interface PhysicsEvents {
  bounced: boolean;
  landedSpeed: number;
  stepped: number;
  enteredWater: boolean;
}

type Box = [number, number, number, number, number, number]; // minX,minY,minZ,maxX,maxY,maxZ

export function bodyBox(b: Body): Box {
  const hw = b.width / 2;
  return [b.x - hw, b.y, b.z - hw, b.x + hw, b.y + b.height, b.z + hw];
}

function gatherBoxes(world: World, box: Box, dx: number, dy: number, dz: number): Box[] {
  const minX = Math.floor(Math.min(box[0], box[0] + dx)) , maxX = Math.floor(Math.max(box[3], box[3] + dx));
  const minY = Math.floor(Math.min(box[1], box[1] + dy)) , maxY = Math.floor(Math.max(box[4], box[4] + dy));
  const minZ = Math.floor(Math.min(box[2], box[2] + dz)) , maxZ = Math.floor(Math.max(box[5], box[5] + dz));
  const out: Box[] = [];
  for (let x = minX; x <= maxX; x++) for (let z = minZ; z <= maxZ; z++) {
    const loaded = world.hasChunk(Math.floor(x / 16), Math.floor(z / 16));
    for (let y = minY; y <= maxY; y++) {
      // Unloaded chunks act as walls so we never fall through missing terrain.
      if (!loaded || isSolid(world.getBlock(x, y, z))) out.push([x, y, z, x + 1, y + 1, z + 1]);
    }
  }
  for (const f of world.floaters) {
    if (f.x + 1 < minX || f.x > maxX + 1 || f.z + 1 < minZ || f.z > maxZ + 1) continue;
    out.push([f.x, f.y, f.z, f.x + 1, f.y + 1, f.z + 1]);
  }
  return out;
}

const EPS = 1e-4;

function clip(boxes: Box[], b: Box, axis: 0 | 1 | 2, d: number): number {
  const o1 = axis === 0 ? 1 : 0, o2 = axis === 2 ? 1 : 2;
  for (const c of boxes) {
    if (b[o1 + 3] <= c[o1] + EPS || b[o1] >= c[o1 + 3] - EPS) continue;
    if (b[o2 + 3] <= c[o2] + EPS || b[o2] >= c[o2 + 3] - EPS) continue;
    if (d > 0 && b[axis + 3] <= c[axis] + EPS) d = Math.min(d, c[axis] - b[axis + 3]);
    else if (d < 0 && b[axis] >= c[axis + 3] - EPS) d = Math.max(d, c[axis + 3] - b[axis]);
  }
  return d;
}

function shift(b: Box, axis: number, d: number) {
  b[axis] += d;
  b[axis + 3] += d;
}

/** Move a body by (dx,dy,dz) with collisions. Returns the actually applied movement. */
export function collideMove(world: World, body: Body, dx: number, dy: number, dz: number): [number, number, number] {
  const box = bodyBox(body);
  const boxes = gatherBoxes(world, box, dx, dy, dz);
  const ry = clip(boxes, box, 1, dy); shift(box, 1, ry);
  const rx = clip(boxes, box, 0, dx); shift(box, 0, rx);
  const rz = clip(boxes, box, 2, dz); shift(box, 2, rz);
  body.x += rx; body.y += ry; body.z += rz;
  return [rx, ry, rz];
}

export function overlapsSolid(world: World, body: Body): boolean {
  const box = bodyBox(body);
  const shrunk: Box = [box[0] + 0.01, box[1] + 0.01, box[2] + 0.01, box[3] - 0.01, box[4] - 0.01, box[5] - 0.01];
  for (const c of gatherBoxes(world, shrunk, 0, 0, 0)) {
    if (shrunk[0] < c[3] && shrunk[3] > c[0] && shrunk[1] < c[4] && shrunk[4] > c[1] && shrunk[2] < c[5] && shrunk[5] > c[2]) return true;
  }
  return false;
}

export function blockUnderFeet(world: World, b: Body): number {
  return world.getBlock(Math.floor(b.x), Math.floor(b.y - 0.05), Math.floor(b.z));
}

/** Advance a body by dt seconds. */
export function stepBody(world: World, b: Body, inp: MoveInput, dt: number): PhysicsEvents {
  const ev: PhysicsEvents = { bounced: false, landedSpeed: 0, stepped: 0, enteredWater: false };
  dt = Math.min(dt, 0.05);
  const wasInWater = b.inWater;
  const mid = world.getBlock(Math.floor(b.x), Math.floor(b.y + b.height * 0.35), Math.floor(b.z));
  b.inWater = mid === B.Water;
  if (b.inWater && !wasInWater) ev.enteredWater = true;

  // Horizontal velocity follows the wish with some smoothing.
  const accel = b.onGround || b.flying ? 14 : b.inWater ? 6 : 5;
  const k = 1 - Math.exp(-accel * dt);
  b.vx += (inp.wishX - b.vx) * k;
  b.vz += (inp.wishZ - b.vz) * k;

  if (b.flying) {
    const target = (inp.jump ? 1 : 0) * inp.flySpeed - (inp.down ? 1 : 0) * inp.flySpeed;
    b.vy += (target - b.vy) * (1 - Math.exp(-10 * dt));
  } else if (b.inWater) {
    b.vy -= GRAVITY * 0.25 * dt;
    b.vy *= Math.exp(-3 * dt);
    if (inp.jump) b.vy = Math.min(b.vy + 30 * dt, 4.2 * Math.max(1, b.height / 1.8));
    if (inp.down) b.vy -= 12 * dt;
  } else {
    b.vy -= GRAVITY * dt;
    if (b.vy < -60) b.vy = -60;
    if (inp.jump && b.onGround) b.vy = inp.jumpVelocity;
  }

  const dx = b.vx * dt, dy = b.vy * dt, dz = b.vz * dt;
  const sx = b.x, sy = b.y, sz = b.z;
  const [rx, ry, rz] = collideMove(world, b, dx, dy, dz);
  const blockedH = Math.abs(rx - dx) > 1e-6 || Math.abs(rz - dz) > 1e-6;
  const wasGround = b.onGround;
  b.onGround = dy < 0 && ry > dy + 1e-6;

  // Auto-step: try the same move from a raised position and keep it if we got further.
  if (blockedH && (wasGround || b.onGround || b.inWater) && !b.flying && b.stepHeight > 0) {
    const ax = b.x, ay = b.y, az = b.z;
    b.x = sx; b.y = sy; b.z = sz;
    const up = collideMove(world, b, 0, b.stepHeight, 0)[1];
    collideMove(world, b, dx, 0, dz);
    const down = collideMove(world, b, 0, -up, 0)[1];
    const gotFar = (b.x - sx) ** 2 + (b.z - sz) ** 2 > (ax - sx) ** 2 + (az - sz) ** 2 + 1e-4;
    if (gotFar && b.y > ay) {
      ev.stepped = b.y - ay;
      b.onGround = down < 0 || b.onGround;
      b.vy = Math.max(b.vy, 0);
    } else {
      b.x = ax; b.y = ay; b.z = az;
    }
  }

  if (Math.abs(rx - dx) > 1e-6 && !ev.stepped) b.vx = 0;
  if (Math.abs(rz - dz) > 1e-6 && !ev.stepped) b.vz = 0;
  if (Math.abs(ry - dy) > 1e-6) {
    if (b.onGround && !wasGround) ev.landedSpeed = -b.vy;
    b.vy = 0;
  }
  if (b.onGround && b.flying) b.flying = false;

  if (b.onGround && !b.inWater && blockUnderFeet(world, b) === B.Mushroom) {
    b.vy = Math.sqrt(2 * GRAVITY * MUSHROOM_HEIGHT);
    b.onGround = false;
    ev.bounced = true;
  }
  return ev;
}

/** Push a body upward until it no longer overlaps blocks (after resizing / loading). */
export function unstick(world: World, b: Body) {
  for (let i = 0; i < 120 && overlapsSolid(world, b); i++) b.y = Math.floor(b.y) + 1;
}
