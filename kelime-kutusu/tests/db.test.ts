import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { PAKETLER } from '../src/veri/paketler';
import { SEVIYE_KELIMELERI } from '../src/veri/seviyeler';
import { ayarlariOku, gunArtir, gunGetir, kelimeKaydet, kelimeSil, tumKelimeler, uniteler, vtKapat, yeniKelime } from '../src/veri/db';

beforeEach(async () => {
  await vtKapat();
  indexedDB.deleteDatabase('kelime-kutusu');
});

describe('veritabanı', () => {
  it('hazır paketleri ilk açılışta yükler', async () => {
    const hepsi = await tumKelimeler();
    const toplam = PAKETLER.reduce((t, p) => t + p.kelimeler.length, 0);
    expect(hepsi.length).toBe(toplam + SEVIYE_KELIMELERI.length);
    expect(hepsi.find((k) => k.id === 'hayvan-2')).toMatchObject({ en: 'dog', de: 'Hund', deArtikel: 'der', kutu: 1, sonTekrar: null, seviye: 'A1' });
    expect(hepsi.filter((k) => k.seviye === 'B2').length).toBeGreaterThan(500);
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

describe('yedekleme', () => {
  it('yedek alınıp geri yüklenince her şey aynı olur', async () => {
    const { yedekAl, yedekYukle, kelimeKaydet: kaydet, gunArtir: artir, degerYaz } = await import('../src/veri/db');
    const k = (await tumKelimeler())[0];
    await kaydet({ ...k, kutu: 4, dogru: 7 });
    await artir({ tekrar: 5 }, '2026-02-02');
    await degerYaz('enIyiArtikel', 9);
    const yedek = JSON.parse(JSON.stringify(await yedekAl()));
    await kelimeSil(k.id);
    await kaydet(yeniKelime({ tr: 'geçici', en: 'temp', de: '', deArtikel: '–', emoji: '', unite: 'X' }));
    await yedekYukle(yedek);
    const sonra = await tumKelimeler();
    expect(sonra.length).toBe(yedek.kelimeler.length);
    expect(sonra.find((x) => x.id === k.id)).toMatchObject({ kutu: 4, dogru: 7 });
    expect(await gunGetir('2026-02-02')).toMatchObject({ tekrar: 5 });
  });
  it('bozuk yedek reddedilir ve veri değişmez', async () => {
    const { yedekYukle } = await import('../src/veri/db');
    const once = (await tumKelimeler()).length;
    await expect(yedekYukle({ foo: 1 })).rejects.toThrow('Kelime Kutusu yedeği değil');
    await expect(yedekYukle({ uygulama: 'kelime-kutusu', surum: 1, kelimeler: [{ id: 'x', tr: 'a', en: 'b', de: 'c', deArtikel: 'den', kutu: 1, sonrakiTekrar: '2026-01-01', sonTekrar: null }], gunler: [], degerler: {} })).rejects.toThrow('hatalı');
    expect((await tumKelimeler()).length).toBe(once);
  });
  it('ilerlemeyi sıfırlama kelimeleri korur', async () => {
    const { ilerlemeyiSifirla, kelimeKaydet: kaydet } = await import('../src/veri/db');
    const k = (await tumKelimeler())[0];
    await kaydet({ ...k, kutu: 5, sonTekrar: '2026-01-01' });
    await gunArtir({ tekrar: 1 }, '2026-01-01');
    await ilerlemeyiSifirla();
    expect((await tumKelimeler()).find((x) => x.id === k.id)).toMatchObject({ kutu: 1, sonTekrar: null });
    expect((await gunGetir('2026-01-01')).tekrar).toBe(0);
  });
});
