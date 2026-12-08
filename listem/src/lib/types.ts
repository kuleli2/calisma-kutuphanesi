export type Kind = 'shop' | 'task';
export type Act = 'ad' | 'bulk' | 'ok' | 'un' | 'ed' | 'dl' | 'mv' | 'na' | 're';

/** Bir madde. Alanlar onaylı tasarımdaki (index.html) ile aynıdır. */
export interface Item {
  id: string;
  text: string;
  qty: string;
  kind: Kind;
  /** YYYY-MM-DD */
  due: string;
  /** atanan kişinin kimliği; '' = herkes */
  who: string;
  imp: boolean;
  by: string;
  at: number;
  done: boolean;
  doneBy: string;
  doneAt: number;
  na: boolean;
  naBy: string;
  naAt: number;
  moved: number;
}

/** Değişiklik geçmişi kaydı. */
export interface LogEntry {
  id: string;
  t: number;
  who: string;
  act: Act;
  text: string;
  kind: Kind | '';
  /** ilgili madde (bildirime dokununca o maddeyi açmak için); toplu eklemede boş */
  itemId?: string;
}
