// Veri katmanı. Şimdilik yalnızca bu cihazda (localStorage) saklar;
// aile paylaşımı aşamasında aynı arayüzle Firebase sürümü eklenecek.
import type { Item, LogEntry } from './types';

export interface Snapshot {
  items: Item[];
  /** yeniden eskiye */
  log: LogEntry[];
  /** kimlik → ad */
  names: Record<string, string>;
  members: string[];
  ready: boolean;
}

export interface Store {
  readonly me: string;
  /** true: veriler yalnızca bu cihazda */
  readonly local: boolean;
  subscribe(cb: (s: Snapshot) => void): () => void;
  put(i: Item): Promise<void>;
  remove(id: string): Promise<void>;
  note(l: LogEntry): Promise<void>;
}

const K_ITEMS = 'listem_items', K_LOG = 'listem_log';
const LOG_MAX = 200;

function read<T>(k: string): T[] {
  try { const v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
}

export class LocalStore implements Store {
  readonly me = 'me';
  readonly local = true;
  private items: Item[] = read<Item>(K_ITEMS);
  private log: LogEntry[] = read<LogEntry>(K_LOG);
  private subs = new Set<(s: Snapshot) => void>();

  constructor() {
    // başka bir sekmede yapılan değişiklikleri de göster
    addEventListener('storage', (e) => {
      if (e.key !== K_ITEMS && e.key !== K_LOG) return;
      this.items = read<Item>(K_ITEMS); this.log = read<LogEntry>(K_LOG); this.emit();
    });
  }

  subscribe(cb: (s: Snapshot) => void) {
    this.subs.add(cb); cb(this.snap());
    return () => { this.subs.delete(cb); };
  }

  async put(i: Item) {
    const k = this.items.findIndex((x) => x.id === i.id);
    this.items = k < 0 ? [...this.items, i] : this.items.map((x, n) => (n === k ? i : x));
    this.save();
  }

  async remove(id: string) {
    this.items = this.items.filter((x) => x.id !== id);
    this.save();
  }

  async note(l: LogEntry) {
    this.log = [l, ...this.log].slice(0, LOG_MAX);
    this.save();
  }

  private save() {
    try { localStorage.setItem(K_ITEMS, JSON.stringify(this.items)); localStorage.setItem(K_LOG, JSON.stringify(this.log)); } catch { /* depolama dolu/kapalı */ }
    this.emit();
  }
  private snap(): Snapshot { return { items: this.items, log: this.log, names: {}, members: [this.me], ready: true }; }
  private emit() { const s = this.snap(); this.subs.forEach((f) => f(s)); }
}
