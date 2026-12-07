import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { PAKETLER } from '../src/veri/paketler';
import { ayarlariOku, gunArtir, gunGetir, kelimeKaydet, kelimeSil, tumKelimeler, uniteler, vtKapat, yeniKelime } from '../src/veri/db';

beforeEach(async () => {
  await vtKapat();
  indexedDB.deleteDatabase('kelime-kutusu');
});

describe('veritabanı', () => {
  it('hazır paketleri ilk açılışta yükler', async () => {
    const hepsi = await tumKelimeler();
    const toplam = PAKETLER.reduce((t, p) => t + p.kelimeler.length, 0);
    expect(hepsi.length).toBe(toplam);
    expect(hepsi.find((k) => k.id === 'hayvan-2')).toMatchObject({ en: 'dog', de: 'Hund', deArtikel: 'der', kutu: 1, sonTekrar: null });
    expect((await uniteler())[0]).toBe('Renkler');
  });
  it('silinen paket kelimesi tekrar açılışta geri gelmez', async () => {
    await tumKelimeler();
    await kelimeSil('hayvan-1');
    await vtKapat();
    expect((await tumKelimeler()).some((k) => k.id === 'hayvan-1')).toBe(false);
  });
  it('kullanıcı kelimesi eklenir', async () => {
    const k = yeniKelime({ tr: ' ejderha ', en: 'dragon', de: 'Drache', deArtikel: 'der', emoji: '🐉', unite: 'Benim', ozel: true });
    await kelimeKaydet(k);
    const bulunan = (await tumKelimeler()).find((x) => x.id === k.id);
    expect(bulunan).toMatchObject({ tr: 'ejderha', ozel: true, kutu: 1 });
    expect(await uniteler()).toContain('Benim');
  });
  it('ayarlar varsayılanla gelir, gün sayaçları artar', async () => {
    expect((await ayarlariOku()).diller).toEqual({ en: true, de: true });
    await gunArtir({ tekrar: 2, dogru: 1 }, '2026-01-01');
    await gunArtir({ tekrar: 1 }, '2026-01-01');
    expect(await gunGetir('2026-01-01')).toMatchObject({ tekrar: 3, dogru: 1, yeni: 0 });
  });
});

describe('paket içeriği', () => {
  it('her pakette 15–20 kelime, boş alan yok, isimlerde artikel geçerli', () => {
    for (const p of PAKETLER) {
      expect(p.kelimeler.length, p.unite).toBeGreaterThanOrEqual(15);
      expect(p.kelimeler.length, p.unite).toBeLessThanOrEqual(20);
      for (const [tr, en, de, art, emoji] of p.kelimeler) {
        expect(tr && en && de && emoji, `${p.unite}: ${tr}`).toBeTruthy();
        expect(['der', 'die', 'das', '–']).toContain(art);
        // Almanca isimler büyük harfle başlar ve artikelleri olmalı
        if (art !== '–') expect(de[0], de).toBe(de[0].toUpperCase());
      }
    }
  });
});
