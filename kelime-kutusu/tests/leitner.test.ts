import { describe, expect, it } from 'vitest';
import { ARALIK, bugun, cevapla, gunEkle, gunFarki, gununKartlari, ogrenildi } from '../src/leitner';
import type { Kelime } from '../src/veri/tipler';

const kart = (o: Partial<Kelime> = {}): Kelime => ({
  id: 'x', tr: 'kedi', en: 'cat', de: 'Katze', deArtikel: 'die', emoji: '🐱', unite: 'Hayvanlar',
  kutu: 1, sonTekrar: null, sonrakiTekrar: '2026-03-01', dogru: 0, yanlis: 0, ...o,
});

describe('tarih hesapları', () => {
  it('bugün yerel tarihi YYYY-MM-DD verir', () => {
    expect(bugun(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(bugun(new Date(2026, 11, 31, 0, 1))).toBe('2026-12-31');
  });
  it('gün ekleme ay/yıl/şubat sınırlarını aşar', () => {
    expect(gunEkle('2026-01-31', 1)).toBe('2026-02-01');
    expect(gunEkle('2026-12-25', 14)).toBe('2027-01-08');
    expect(gunEkle('2028-02-28', 1)).toBe('2028-02-29');
    expect(gunEkle('2027-02-28', 1)).toBe('2027-03-01');
    expect(gunEkle('2026-03-29', -1)).toBe('2026-03-28');
  });
  it('yaz saati geçişinde gün kaymaz', () => {
    expect(gunEkle('2026-03-28', 2)).toBe('2026-03-30');
    expect(gunEkle('2026-10-24', 7)).toBe('2026-10-31');
  });
  it('gün farkı', () => {
    expect(gunFarki('2026-01-01', '2026-01-01')).toBe(0);
    expect(gunFarki('2026-02-27', '2026-03-01')).toBe(2);
    expect(gunFarki('2026-12-31', '2027-01-01')).toBe(1);
    expect(gunFarki('2026-01-10', '2026-01-03')).toBe(-7);
  });
});

describe('Leitner', () => {
  it('aralıklar 1, 2, 4, 7, 14 gün', () => {
    expect(ARALIK).toEqual({ 1: 1, 2: 2, 3: 4, 4: 7, 5: 14 });
  });
  it('bilinen kart bir üst kutuya çıkar ve aralık kadar sonra gelir', () => {
    const g = '2026-03-01';
    let k = cevapla(kart(), true, g);
    expect(k).toMatchObject({ kutu: 2, sonTekrar: g, sonrakiTekrar: '2026-03-03', dogru: 1, yanlis: 0 });
    k = cevapla(k, true, '2026-03-03');
    expect(k).toMatchObject({ kutu: 3, sonrakiTekrar: '2026-03-07' });
    k = cevapla(k, true, '2026-03-07');
    expect(k).toMatchObject({ kutu: 4, sonrakiTekrar: '2026-03-14' });
    k = cevapla(k, true, '2026-03-14');
    expect(k).toMatchObject({ kutu: 5, sonrakiTekrar: '2026-03-28' });
    k = cevapla(k, true, '2026-03-28');
    expect(k).toMatchObject({ kutu: 5, sonrakiTekrar: '2026-04-11', dogru: 5 });
  });
  it('bilinmeyen kart kutu 1’e döner ve ertesi gün gelir', () => {
    const k = cevapla(kart({ kutu: 4, dogru: 3, sonTekrar: '2026-02-20' }), false, '2026-03-01');
    expect(k).toMatchObject({ kutu: 1, sonrakiTekrar: '2026-03-02', dogru: 3, yanlis: 1 });
  });
  it('orijinal kartı değiştirmez', () => {
    const k = kart();
    cevapla(k, true, '2026-03-01');
    expect(k.kutu).toBe(1);
  });
  it('günün kartları: önce zamanı gelen tekrarlar (düşük kutu önce), sonra sınırlı yeni', () => {
    const g = '2026-03-10';
    const liste = [
      kart({ id: 'yeni1' }), kart({ id: 'yeni2' }), kart({ id: 'yeni3' }),
      kart({ id: 'k3', kutu: 3, sonTekrar: '2026-03-06', sonrakiTekrar: '2026-03-10' }),
      kart({ id: 'k1', kutu: 1, sonTekrar: '2026-03-09', sonrakiTekrar: '2026-03-10' }),
      kart({ id: 'gelecek', kutu: 2, sonTekrar: '2026-03-09', sonrakiTekrar: '2026-03-11' }),
      kart({ id: 'gecikmis', kutu: 3, sonTekrar: '2026-03-01', sonrakiTekrar: '2026-03-05' }),
    ];
    expect(gununKartlari(liste, g, 2).map((k) => k.id)).toEqual(['k1', 'gecikmis', 'k3', 'yeni1', 'yeni2']);
    expect(gununKartlari(liste, g, 0).map((k) => k.id)).toEqual(['k1', 'gecikmis', 'k3']);
  });
  it('3. kutu ve üstü öğrenilmiş sayılır', () => {
    expect(ogrenildi(kart({ kutu: 2 }))).toBe(false);
    expect(ogrenildi(kart({ kutu: 3 }))).toBe(true);
  });
});
