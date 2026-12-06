/** All player data lives here so remote players can be added later. */
export type SizeMode = 'tiny' | 'normal' | 'giant';
export const SIZE_SCALE: Record<SizeMode, number> = { tiny: 0.25, normal: 1, giant: 3 };

export interface PlayerState {
  id: string;
  name: string;
  color: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  size: SizeMode;
  flying: boolean;
  isLocal: boolean;
}

export const PLAYER_COLORS = ['#ff6b6b', '#4dabf7', '#51cf66', '#fcc419', '#cc5de8', '#ff922b'];

export class PlayerRegistry {
  readonly players = new Map<string, PlayerState>();
  localId = '';

  add(p: PlayerState) {
    this.players.set(p.id, p);
    if (p.isLocal) this.localId = p.id;
  }

  remove(id: string) {
    this.players.delete(id);
  }

  get local(): PlayerState {
    const p = this.players.get(this.localId);
    if (!p) throw new Error('no local player');
    return p;
  }

  get(id: string) {
    return this.players.get(id);
  }
}

export function newPlayerId(): string {
  const chars = 'abcdefghijkmnpqrstuvwxyz23456789';
  let s = 'p_';
  for (let i = 0; i < 8; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}
