/**
 * Network abstraction. Every world change travels through a Transport, even in
 * single player (LocalTransport just delivers messages back to ourselves).
 * A future WebRTC transport (trystero / PeerJS) implements the same interface.
 */
import type { Action } from '../world/actions';

export interface PeerInfo {
  id: string;
  name: string;
  color: string;
}

export type NetMessage =
  | { type: 'action'; action: Action }
  | { type: 'player'; id: string; x: number; y: number; z: number; yaw: number; pitch: number; size: string }
  | { type: 'hello'; peer: PeerInfo }
  | { type: 'welcome'; seed: string; edits: unknown }
  | { type: 'emote'; from: string; text: string };

export interface Transport {
  readonly localId: string;
  readonly peers: PeerInfo[];
  /** True when this side owns the authoritative world (single player: always). */
  readonly isHost: boolean;
  send(msg: NetMessage): void;
  onMessage(cb: (msg: NetMessage, from: string) => void): () => void;
  close(): void;
}

/** Single player: messages are delivered synchronously straight back to us. */
export class LocalTransport implements Transport {
  readonly peers: PeerInfo[] = [];
  readonly isHost = true;
  private cbs = new Set<(msg: NetMessage, from: string) => void>();
  constructor(readonly localId: string) {}

  send(msg: NetMessage) {
    for (const cb of this.cbs) cb(msg, this.localId);
  }

  onMessage(cb: (msg: NetMessage, from: string) => void) {
    this.cbs.add(cb);
    return () => this.cbs.delete(cb);
  }

  close() {
    this.cbs.clear();
  }
}
