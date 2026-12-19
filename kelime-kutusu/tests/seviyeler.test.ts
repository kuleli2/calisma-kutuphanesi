import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { bugununKartlari, calismaKelimeleri, cevapKaydet, kapsamda } from '../src/calisma';
import { cevapla, gorunum } from '../src/leitner';
import { ayarlariOku, ayarlariYaz, tumKelimeler, vtKapat } from '../src/veri/db';
import { SEVIYE_KELIMELERI, seviyeDosyasiCoz } from '../src/veri/seviyeler';
import type { Kelime } from '../src/veri/tipler';

beforeEach(async () => {
  await vtKapat();
  indexedDB.deleteDatabase('kelime-kutusu');
});

const kart = (o: Partial<Kelime> = {}): Kelime => ({
  id: 'x', tr: 'kedi', en: 'cat', de: 'Katze', deArtikel: 'die', emoji: '🐱', unite: 'Hayvanlar',
  kutu: 1, sonTekrar: null, sonrakiTekrar: '2026-03-01', dogru: 0, yanlis: 0, ...o,
});
const EN = { en: true, de: false };
const DE = { en: false, de: true };

describe('seviye listeleri', () => {
  it('dosya biçimi çözülür', () => {
    const l = seviyeDosyasiCoz('A2', '# yorum\n## Hayvanlar|🐾\nwolf|kurt|Wolf|der|🐺\nfast|hızlı|schnell|–\nbozuk satır\n');
    expect(l).toEqual([
      { id: 'A2-wolf-wolf', seviye: 'A2', unite: 'A2 · Hayvanlar', tr: 'kurt', en: 'wolf', de: 'Wolf', deArtikel: 'der', emoji: '🐺' },
      { id: 'A2-fast-schnell', seviye: 'A2', unite: 'A2 · Hayvanlar', tr: 'hızlı', en: 'fast', de: 'schnell', deArtikel: '–', emoji: '🐾' },
    ]);
  });
  it('her seviyede yeterince kelime var, kimlikler tekil', () => {
    const say = (s: string) => SEVIYE_KELIMELERI.filter((k) => k.seviye === s).length;
    expect(say('A1')).toBeGreaterThan(400);
    expect(say('A2')).toBeGreaterThan(500);
    expect(say('B1')).toBeGreaterThan(900);
    expect(say('B2')).toBeGreaterThan(600);
    expect(new Set(SEVIYE_KELIMELERI.map((k) => k.id)).size).toBe(SEVIYE_KELIMELERI.length);
  });
  it('alanlar dolu; isimler büyük harfle, artikel kelimenin içinde değil', () => {
    for (const k of SEVIYE_KELIMELERI) {
      expect(k.tr && k.en && k.de, k.id).toBeTruthy();
      if (k.deArtikel !== '–') {
        const isim = k.de.split(' ').at(-1)!; // "künstliche Intelligenz" gibi sıfatlı isimler olabilir
        expect(isim[0], k.id).toBe(isim[0].toLocaleUpperCase('de'));
        expect(k.de, k.id).not.toMatch(/^(der|die|das) |\((der|die|das)\)| (der|die|das)$/);
      }
    }
  });
});

describe('dil başına ilerleme', () => {
  it('sadece İngilizce çalışınca Almanca ilerlemesi değişmez', () => {
    const k = cevapla(kart(), true, '2026-03-01', EN);
    expect(k.iz!.en).toMatchObject({ kutu: 2, sonTekrar: '2026-03-01' });
    expect(k.iz!.de).toMatchObject({ kutu: 1, sonTekrar: null });
    expect(gorunum(k, EN)).toMatchObject({ kutu: 2, sonTekrar: '2026-03-01' });
    expect(gorunum(k, DE)).toMatchObject({ kutu: 1, sonTekrar: null });
  });
  it('ikisi birden: en zayıf dil gösterilir, cevap iki dile de işlenir', () => {
    let k = cevapla(kart(), true, '2026-03-01', EN);
    k = cevapla(k, true, '2026-03-03', EN); // en: 3. kutu
    k = cevapla(k, true, '2026-03-07', { en: true, de: true }); // en: 4, de: 2
    expect(k.iz!.en.kutu).toBe(4);
    expect(k.iz!.de.kutu).toBe(2);
    expect(k.kutu).toBe(2);
    expect(k.sonrakiTekrar).toBe('2026-03-09');
  });
  it('eski kayıtlardaki ilerleme iki dile de geçer', () => {
    const k = kart({ kutu: 3, sonTekrar: '2026-02-01', sonrakiTekrar: '2026-02-05' });
    expect(gorunum(k, DE)).toMatchObject({ kutu: 3, sonrakiTekrar: '2026-02-05' });
    expect(gorunum(k, EN)).toMatchObject({ kutu: 3 });
  });
});

describe('kapsam', () => {
  it('seçili seviyeler ve diller süzülür; kendi kelimeler hep dahil', () => {
    const a = { diller: { en: true, de: false }, seviyeler: ['A2' as const] };
    expect(kapsamda(kart({ seviye: 'A2' }), a)).toBe(true);
    expect(kapsamda(kart({ seviye: 'B1' }), a)).toBe(false);
    expect(kapsamda(kart(), a)).toBe(false); // seviyesiz paket kelimesi = A1
    expect(kapsamda(kart({ ozel: true }), a)).toBe(true);
    expect(kapsamda(kart({ ozel: true, en: '' }), a)).toBe(false);
  });
  it('veritabanıyla: seviye seçimi ve dil başına kayıt', async () => {
    const a = await ayarlariOku();
    expect(a.seviyeler).toEqual(['A1']);
    await ayarlariYaz({ ...a, seviyeler: ['B1'], diller: DE, gunlukYeni: 5 });
    const kartlar = await bugununKartlari();
    expect(kartlar).toHaveLength(5);
    expect(kartlar.every((k) => k.seviye === 'B1')).toBe(true);
    await cevapKaydet(kartlar[0], true);
    const kayit = (await tumKelimeler()).find((k) => k.id === kartlar[0].id)!;
    expect(kayit.iz).toMatchObject({ de: { kutu: 2 }, en: { kutu: 1, sonTekrar: null } });
    // İngilizceye geçince aynı kart yeniden "yeni" sayılır
    await ayarlariYaz({ ...a, seviyeler: ['B1'], diller: EN });
    const enKart = (await calismaKelimeleri()).find((k) => k.id === kayit.id)!;
    expect(enKart).toMatchObject({ kutu: 1, sonTekrar: null });
  });
});
