/**
 * Game session: owns the world, players, action log and undo history.
 * Local input never touches the world directly — it creates actions which are sent
 * through the Transport and applied when they come back (works the same online).
 */
import { applyAction, type Action, type ActionType, type AppliedAction, type Vec3i } from './actions';
import { PlayerRegistry } from './players';
import type { Floater, World } from './world';
import type { NetMessage, Transport } from '../net/transport';

export const UNDO_LIMIT = 50;

export interface ActionInput {
  type: ActionType;
  pos: Vec3i;
  blockId: number;
  color?: number;
  group?: string;
  meta?: 'undo' | 'redo';
}

type AppliedListener = (r: AppliedAction) => void;

export class Session {
  /** Every successfully applied action, in order (time machine + save). */
  readonly log: Action[] = [];
  private undoStacks = new Map<string, AppliedAction[][]>();
  private redoStacks = new Map<string, AppliedAction[][]>();
  private counter = 0;
  private appliedListeners = new Set<AppliedListener>();
  private unsub: () => void;
  private pendingFloaters = new Map<string, AppliedAction>();

  constructor(readonly world: World, readonly players: PlayerRegistry, readonly transport: Transport) {
    this.unsub = transport.onMessage((msg) => this.onMessage(msg));
  }

  dispose() {
    this.unsub();
  }

  onApplied(cb: AppliedListener): () => void {
    this.appliedListeners.add(cb);
    return () => this.appliedListeners.delete(cb);
  }

  newGroup(): string {
    return this.transport.localId + ':g' + (++this.counter);
  }

  /** Create an action for a player and send it through the transport. */
  dispatch(input: ActionInput, playerId = this.players.localId): Action {
    const action: Action = {
      id: playerId + ':' + Date.now().toString(36) + ':' + (++this.counter),
      playerId,
      type: input.type,
      pos: [input.pos[0], input.pos[1], input.pos[2]],
      blockId: input.blockId,
      time: Date.now(),
    };
    if (input.color !== undefined) action.color = input.color;
    if (input.group) action.group = input.group;
    if (input.meta) action.meta = input.meta;
    this.transport.send({ type: 'action', action });
    return action;
  }

  private onMessage(msg: NetMessage) {
    if (msg.type === 'action') this.receive(msg.action);
  }

  /** Apply an action that arrived (from ourselves or a peer). */
  receive(action: Action): AppliedAction | null {
    const r = applyAction(this.world, action);
    if (!r) return null;
    this.log.push(action);
    if (r.after.length && this.world.floaters.length) {
      const f = this.world.floaters[this.world.floaters.length - 1];
      if (f.actionId === action.id) this.pendingFloaters.set(action.id, r);
    }
    this.record(r);
    for (const l of this.appliedListeners) l(r);
    return r;
  }

  private stack(map: Map<string, AppliedAction[][]>, id: string) {
    let s = map.get(id);
    if (!s) { s = []; map.set(id, s); }
    return s;
  }

  private record(r: AppliedAction) {
    const pid = r.action.playerId;
    const target = r.action.meta === 'undo' ? this.stack(this.redoStacks, pid) : this.stack(this.undoStacks, pid);
    if (!r.action.meta) this.redoStacks.set(pid, []);
    const last = target[target.length - 1];
    if (r.action.group && last && last[0].action.group === r.action.group) last.push(r);
    else target.push([r]);
    if (target.length > UNDO_LIMIT) target.shift();
  }

  canUndo(pid = this.players.localId) { return (this.undoStacks.get(pid)?.length ?? 0) > 0; }
  canRedo(pid = this.players.localId) { return (this.redoStacks.get(pid)?.length ?? 0) > 0; }

  /** Undo the last change group of a player by sending inverse 'set' actions. */
  undo(pid = this.players.localId): boolean {
    const entry = this.undoStacks.get(pid)?.pop();
    if (!entry) return false;
    this.revert(entry, 'undo', pid);
    return true;
  }

  /** Redo = undo the undo. */
  redo(pid = this.players.localId): boolean {
    const entry = this.redoStacks.get(pid)?.pop();
    if (!entry) return false;
    this.revert(entry, 'redo', pid);
    return true;
  }

  private revert(entry: AppliedAction[], meta: 'undo' | 'redo', pid: string) {
    const group = this.newGroup();
    for (let i = entry.length - 1; i >= 0; i--) {
      for (const cell of entry[i].before) {
        this.dispatch({ type: 'set', pos: cell.pos, blockId: cell.id, color: cell.paint, group, meta }, pid);
      }
    }
  }

  /** Called every frame: balloons rise; when one lands its undo record is fixed up. */
  tick(dt: number, onMove?: (f: Floater, dy: number) => void) {
    if (!this.world.floaters.length) return;
    const landed = this.world.tickFloaters(dt, onMove);
    for (const f of landed) {
      if (!f.actionId) continue;
      const r = this.pendingFloaters.get(f.actionId);
      if (!r) continue;
      this.pendingFloaters.delete(f.actionId);
      r.before[0].pos = [f.x, f.targetY, f.z];
      r.after[0].pos = [f.x, f.targetY, f.z];
    }
  }

  /** Restore a saved log (actions are already reflected in the world's edits). */
  restoreLog(actions: Action[]) {
    this.log.length = 0;
    this.log.push(...actions);
  }
}
