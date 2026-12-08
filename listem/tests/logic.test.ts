import { describe, expect, test } from 'vitest';
import { calendar, dayLbl, ago } from '../src/lib/dates';
import { groupItems, newItem, summary, transition, people } from '../src/lib/logic';
import type { Item } from '../src/lib/types';

// Çarşamba 9 Aralık 2026, 12:00 → hafta sonu 12–13 Aralık
const c = calendar(new Date(2026, 11, 9, 12));
const it = (p: Partial<Item>): Item => ({ ...newItem({ text: 'x', qty: '', kind: 'shop', due: c.defDue, who: '', imp: false, by: 'a', at: 1 }), ...p });

describe('takvim', () => {
  test('hafta içi: varsayılan tarih cumartesi', () => {
    expect(c.today).toBe('2026-12-09');
    expect(c.defDue).toBe('2026-12-12');
    expect(c.wkEnd).toBe('2026-12-13');
    expect(new Date(c.monday).getDate()).toBe(7);
  });
  test('pazar günü: hafta sonu dün başladı, varsayılan bugün', () => {
    const s = calendar(new Date(2026, 11, 13, 10));
    expect(s.defDue).toBe('2026-12-13');
    expect(s.wkEnd).toBe('2026-12-13');
  });
  test('gün etiketleri', () => {
    expect(dayLbl('2026-12-09', c)).toBe('Bugün');
    expect(dayLbl('2026-12-10', c)).toBe('Yarın');
    expect(dayLbl('2026-12-08', c)).toBe('Dün');
    expect(dayLbl('2026-12-12', c)).toBe('Cumartesi 12 Ara');
  });
  test('ne kadar önce', () => {
    const n = 1e12;
    expect(ago(n, n)).toBe('şimdi');
    expect(ago(n - 5 * 6e4, n)).toBe('5 dk önce');
    expect(ago(n - 3 * 36e5, n)).toBe('3 sa önce');
    expect(ago(n - 2 * 864e5, n)).toBe('2 gün önce');
  });
});

describe('gruplar', () => {
  const items = [
    it({ id: 'gec', due: '2026-12-05' }),
    it({ id: 'hs', due: '2026-12-12' }),
    it({ id: 'onem', due: '2026-12-13', imp: true }),
    it({ id: 'sonra', due: '2026-12-19', kind: 'task', who: 'me' }),
    it({ id: 'yok', na: true, naAt: 5 }),
    it({ id: 'bitti', done: true, doneAt: 5 }),
  ];
  test('geciken, bu hafta sonu (önemli önce), daha sonra, markette yoktu, tamamlananlar', () => {
    const g = groupItems(items, c, 'me', 'all', '');
    expect(g.groups.map(([k, , l]) => [k, l.map((i) => i.id)])).toEqual([
      ['late', ['gec']], ['wk', ['onem', 'hs']], ['nx', ['sonra']], ['na', ['yok']],
    ]);
    expect(g.done.map((i) => i.id)).toEqual(['bitti']);
  });
  test('filtreler ve arama', () => {
    expect(groupItems(items, c, 'me', 'mine', '').groups.flatMap((g) => g[2].map((i) => i.id))).toEqual(['sonra']);
    expect(groupItems(items, c, 'me', 'task', '').groups).toHaveLength(1);
    expect(groupItems([it({ text: 'Çilek' })], c, 'me', 'all', 'çİl').groups).toHaveLength(1);
  });
});

describe('işaretleme', () => {
  test('yapıldı ve geri al', () => {
    const a = transition('tg', it({}), 'me', c, 99);
    expect(a.act).toBe('ok');
    expect(a.item).toMatchObject({ done: true, doneBy: 'me', doneAt: 99 });
    const b = transition('tg', a.item, 'me', c);
    expect(b.act).toBe('un');
    expect(b.item).toMatchObject({ done: false, doneBy: '', doneAt: 0 });
  });
  test('markette yoktu, sonra tekrar listeye al', () => {
    const a = transition('na', it({ due: '2026-12-05' }), 'me', c, 99);
    expect(a.item).toMatchObject({ na: true, naBy: 'me', naAt: 99, done: false });
    const b = transition('re', a.item, 'me', c);
    expect(b.item).toMatchObject({ na: false, due: '2026-12-19', moved: 1 });
  });
  test('ertele: geciken bu hafta sonuna, diğerleri sonraki hafta sonuna', () => {
    expect(transition('mv', it({ due: '2026-12-01' }), 'me', c).item.due).toBe('2026-12-12');
    expect(transition('mv', it({ due: '2026-12-12' }), 'me', c).item.due).toBe('2026-12-19');
  });
});

test('özet kadranı', () => {
  const s = summary([it({ due: '2026-12-05' }), it({}), it({ done: true, doneAt: c.monday + 1 }), it({ due: '2026-12-30' })], c);
  expect(s).toMatchObject({ total: 3, closed: 1, pct: 33, left: 2, late: 1, doneWeek: 1 });
});

test('kişiler: önce ben, sonra listede geçenler', () => {
  expect(people('me', [it({ by: 'a', who: 'b' })], [])).toEqual(['me', 'a', 'b']);
});
