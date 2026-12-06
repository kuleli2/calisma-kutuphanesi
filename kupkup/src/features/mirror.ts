/** Mirror mode: every placement is also made on the other side of a plane. */
import type { Vec3i } from '../world/actions';

export type MirrorAxis = 'x' | 'z';

export interface MirrorState {
  enabled: boolean;
  axis: MirrorAxis;
  /** Plane position in world units (block boundary or block centre: .0 or .5). */
  plane: number;
}

/** Mirror a block position across the plane. Returns null if it maps onto itself. */
export function mirrorPos(p: Vec3i, m: MirrorState): Vec3i | null {
  const i = m.axis === 'x' ? 0 : 2;
  const c = p[i] + 0.5;
  const mc = 2 * m.plane - c;
  const v = Math.floor(mc);
  if (v === p[i]) return null;
  const out: Vec3i = [p[0], p[1], p[2]];
  out[i] = v;
  return out;
}
