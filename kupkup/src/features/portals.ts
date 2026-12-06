/** Teleport doors: two doors of the same colour are linked. */
import { blockDef } from '../world/blocks';
import { posKey, type World } from '../world/world';

function parse(k: string): [number, number, number] {
  const [x, y, z] = k.split(',').map(Number);
  return [x, y, z];
}

/** Destination for a portal at (x,y,z): the next door of the same colour (cyclic, stable order). */
export function portalDestination(world: World, x: number, y: number, z: number): [number, number, number] | null {
  const id = world.getBlock(x, y, z);
  if (!blockDef(id).portal) return null;
  const set = world.portals.get(id);
  if (!set || set.size < 2) return null;
  const list = [...set].map(parse).sort((a, b) => a[0] - b[0] || a[2] - b[2] || a[1] - b[1]);
  const me = posKey(x, y, z);
  const i = list.findIndex((p) => posKey(p[0], p[1], p[2]) === me);
  if (i < 0) return null;
  return list[(i + 1) % list.length];
}

/** Is any cell overlapped by the box a portal? Returns its position. */
export function portalInBox(world: World, minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number): [number, number, number] | null {
  for (let x = Math.floor(minX); x <= Math.floor(maxX - 1e-6); x++)
    for (let y = Math.floor(minY); y <= Math.floor(maxY - 1e-6); y++)
      for (let z = Math.floor(minZ); z <= Math.floor(maxZ - 1e-6); z++)
        if (blockDef(world.getBlock(x, y, z)).portal) return [x, y, z];
  return null;
}
