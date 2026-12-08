// Ekrandan bağımsız iş kuralları: gruplar, özet, işaretleme. Onaylı tasarımdaki davranışın aynısı.
import { add, ymd, type Cal } from './dates';
import type { Act, Item, LogEntry } from './types';

export type Status = 'open' | 'done' | 'na';
export type Filter = 'all' | 'shop' | 'task' | 'mine';

export const st = (i: Item): Status => (i.done ? 'done' : i.na ? 'na' : 'open');

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export function newItem(p: Pick<Item, 'text' | 'qty' | 'kind' | 'due' | 'who' | 'imp'> & { by: string; at?: number; id?: string }): Item {
  return { id: p.id ?? uid(), text: p.text, qty: p.qty, kind: p.kind, due: p.due, who: p.who, imp: p.imp, by: p.by, at: p.at ?? Date.now(), done: false, doneBy: '', doneAt: 0, na: false, naBy: '', naAt: 0, moved: 0 };
}

/** Listede görünen herkes (önce ben). */
export function people(me: string, items: Item[], log: LogEntry[], members: string[] = []) {
  const s = new Set([me, ...members]);
  items.forEach((i) => [i.by, i.who, i.doneBy, i.naBy].forEach((x) => x && s.add(x)));
  log.forEach((l) => l.who && s.add(l.who));
  return [...s];
}

export type GroupKey = 'late' | 'wk' | 'nx' | 'na';
export interface Groups { groups: [GroupKey, string, Item[]][]; done: Item[] }

export function groupItems(items: Item[], c: Cal, me: string, filter: Filter, query: string): Groups {
  const q = query.trim().toLocaleLowerCase('tr');
  const vis = items.filter((i) => (filter === 'all' || (filter === 'mine' ? i.who === me : i.kind === filter)) && (!q || (i.text + ' ' + (i.qty || '')).toLocaleLowerCase('tr').includes(q)));
  const by = (a: Item, b: Item) => (b.imp ? 1 : 0) - (a.imp ? 1 : 0) || String(a.due).localeCompare(String(b.due)) || (a.at || 0) - (b.at || 0);
  const open = vis.filter((i) => st(i) === 'open');
  const groups: Groups['groups'] = [
    ['late', 'Geciken / unutulan', open.filter((i) => i.due < c.today).sort(by)],
    ['wk', 'Bu hafta sonu', open.filter((i) => i.due >= c.today && i.due <= c.wkEnd).sort(by)],
    ['nx', 'Daha sonra', open.filter((i) => i.due > c.wkEnd).sort(by)],
    ['na', 'Markette yoktu', vis.filter((i) => st(i) === 'na').sort((a, b) => b.naAt - a.naAt)],
  ];
  const done = vis.filter((i) => i.done).sort((a, b) => b.doneAt - a.doneAt).slice(0, 30);
  return { groups: groups.filter((g) => g[2].length), done };
}

export interface Summary { closed: number; total: number; pct: number; left: number; late: number; na: number; doneWeek: number }

export function summary(items: Item[], c: Cal): Summary {
  const scope = items.filter((i) => (st(i) === 'open' && i.due <= c.wkEnd) || (i.done && i.doneAt >= c.monday) || (i.na && i.naAt >= c.monday));
  const closed = scope.filter((i) => st(i) !== 'open').length;
  return {
    closed,
    total: scope.length,
    pct: scope.length ? Math.round((closed / scope.length) * 100) : 0,
    left: items.filter((i) => st(i) === 'open' && i.due <= c.wkEnd).length,
    late: items.filter((i) => st(i) === 'open' && i.due < c.today).length,
    na: items.filter((i) => i.na && i.naAt >= c.monday).length,
    doneWeek: items.filter((i) => i.done && i.doneAt >= c.monday).length,
  };
}

export function hint(s: Summary) {
  return !s.total ? 'Henüz madde yok.' : s.left === 0 ? 'Hepsi tamam. İyi hafta sonları!' : `${s.left} madde bekliyor${s.late ? `, ${s.late} tanesi gecikmiş` : ''}.`;
}

/** Yapıldı / Markette yoktu / Tekrar listeye al / Ertele: yeni madde hali ve geçmişe yazılacak eylem. */
export function transition(a: 'tg' | 'na' | 're' | 'mv', i: Item, me: string, c: Cal, nowMs = Date.now()): { item: Item; act: Act } {
  if (a === 'tg') {
    return st(i) === 'open'
      ? { item: { ...i, done: true, doneBy: me, doneAt: nowMs, na: false }, act: 'ok' }
      : { item: { ...i, done: false, doneBy: '', doneAt: 0, na: false, naBy: '', naAt: 0 }, act: 'un' };
  }
  if (a === 'na') return { item: { ...i, na: true, naBy: me, naAt: nowMs, done: false, doneBy: '', doneAt: 0 }, act: 'na' };
  if (a === 're') return { item: { ...i, na: false, naBy: '', naAt: 0, done: false, doneBy: '', doneAt: 0, due: i.due <= c.wkEnd && i.due >= c.today ? i.due : ymd(add(c.sat, 7)), moved: (i.moved || 0) + 1 }, act: 're' };
  return { item: { ...i, due: i.due < c.today ? c.defDue : ymd(add(c.sat, 7)), moved: (i.moved || 0) + 1 }, act: 'mv' };
}

/** Geçmişte gösterilen fiil. */
export const VERB: Record<Act, string> = { ad: 'ekledi', bulk: 'listesini ekledi', ok: 'tamamladı', un: 'geri aldı', ed: 'düzenledi', dl: 'sildi', mv: 'hafta sonuna erteledi', na: 'markette yoktu dedi', re: 'tekrar listeye aldı' };
/** Canlı bildirimde (toast) gösterilen fiil. */
export const VERB_LIVE: Record<Act, string> = { ad: 'ekledi', bulk: 'liste ekledi', ok: 'tamamladı', un: 'geri aldı', ed: 'düzenledi', dl: 'sildi', mv: 'erteledi', na: 'markette yoktu dedi', re: 'tekrar listeye aldı' };

/** Takip paneli: son 30 gün. */
export function tracking(items: Item[], log: LogEntry[], c: Cal, nowMs = Date.now()) {
  const since = nowMs - 30 * 864e5;
  const d30 = items.filter((i) => i.done && i.doneAt >= since);
  const cnt: Record<string, number> = {};
  d30.forEach((i) => (cnt[i.doneBy] = (cnt[i.doneBy] || 0) + 1));
  const max = Math.max(1, ...Object.values(cnt));
  const mostMoved = items.filter((i) => st(i) === 'open' && i.moved).sort((a, b) => b.moved - a.moved)[0];
  const oldest = items.filter((i) => st(i) === 'open' && i.due < c.today).sort((a, b) => a.due.localeCompare(b.due))[0];
  const naC: Record<string, number> = {};
  items.filter((i) => i.na && i.naAt >= since).forEach((i) => (naC[i.text] = (naC[i.text] || 0) + 1));
  return { count: cnt, max, done30: d30.length, mostMoved, oldest, notFound: Object.keys(naC).slice(0, 3), deleted30: log.filter((l) => l.act === 'dl' && l.t >= since).length };
}
