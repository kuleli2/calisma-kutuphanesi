import { describe, expect, it } from 'vitest';
import { kazanildi, ozetCikar, ROZETLER, seriHesapla } from '../src/istatistik';
import type { GunKaydi, Kelime } from '../src/veri/tipler';

const gun = (tarih: string, tekrar = 1, o: Partial<GunKaydi> = {}): GunKaydi => ({ tarih, tekrar, dogru: 0, yeni: 0, oyun: 0, altin: 0, ...o });

describe('seri', () => {
  it('hiç çalışma yoksa 0', () => expect(seriHesapla([], '2026-05-10')).toEqual({ mevcut: 0, enUzun: 0, bugunYapildi: false }));
  it('bugün dahil kesintisiz günler', () => {
    const g = [gun('2026-05-08'), gun('2026-05-09'), gun('2026-05-10')];
    expect(seriHesapla(g, '2026-05-10')).toEqual({ mevcut: 3, enUzun: 3, bugunYapildi: true });
  });
  it('bugün henüz çalışılmadıysa dünkü seri sürer', () => {
    const g = [gun('2026-05-08'), gun('2026-05-09')];
    expect(seriHesapla(g, '2026-05-10')).toMatchObject({ mevcut: 2, bugunYapildi: false });
  });
  it('bir gün atlanınca seri kopar, en uzun seri hatırlanır', () => {
    const g = [gun('2026-04-28'), gun('2026-04-29'), gun('2026-04-30'), gun('2026-05-01'), gun('2026-05-03')];
    expect(seriHesapla(g, '2026-05-05')).toEqual({ mevcut: 0, enUzun: 4, bugunYapildi: false });
    expect(seriHesapla(g, '2026-05-03')).toMatchObject({ mevcut: 1, enUzun: 4 });
  });
  it('yalnızca oyun oynanan gün de sayılır; boş kayıt sayılmaz', () => {
    const g = [gun('2026-12-31', 0, { oyun: 1 }), gun('2027-01-01', 0)];
    expect(seriHesapla(g, '2027-01-01')).toMatchObject({ mevcut: 1, bugunYapildi: false });
  });
});

describe('özet ve rozetler', () => {
  const k = (id: string, kutu: 1 | 2 | 3 | 4 | 5, unite = 'A', ozel = false): Kelime => ({
    id, tr: id, en: id, de: id, deArtikel: '–', emoji: '⭐', unite, kutu, sonTekrar: '2026-01-01', sonrakiTekrar: '2026-01-02', dogru: 0, yanlis: 0, ...(ozel ? { ozel } : {}),
  });
  it('özet sayıları', () => {
    const kelimeler = [k('a', 3), k('b', 5), k('c', 1, 'B', true), k('d', 4), k('e', 3), k('f', 3)];
    const o = ozetCikar(kelimeler, [gun('2026-01-01', 5, { altin: 2, oyun: 1 }), gun('2026-01-02', 3)], 12, '2026-01-02');
    expect(o).toMatchObject({ toplamKelime: 6, ogrenilen: 5, usta: 1, toplamTekrar: 8, altin: 2, oyun: 1, ozel: 1, seri: 2, artikelRekor: 12, tamamlananUnite: 1 });
    expect(o.kutular).toEqual([1, 0, 3, 1, 1]);
  });
  it('rozet kazanma', () => {
    const o = ozetCikar([k('a', 3)], [gun('2026-01-01')], 0, '2026-01-01');
    const ad = (id: string) => ROZETLER.find((r) => r.id === id)!;
    expect(kazanildi(ad('ilk-adim'), o)).toBe(true);
    expect(kazanildi(ad('seri-3'), o)).toBe(false);
    expect(ad('ogren-10').ilerleme(o)).toEqual([1, 10]);
  });
});
