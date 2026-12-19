import a1 from './seviyeler/a1.txt?raw';
import a2 from './seviyeler/a2.txt?raw';
import b1 from './seviyeler/b1.txt?raw';
import b2 from './seviyeler/b2.txt?raw';
import { PAKETLER } from './paketler';
import type { Artikel, Seviye } from './tipler';

/** Seviye listesinden okunan bir kelime. */
export interface SeviyeKelimesi {
  id: string;
  seviye: Seviye;
  unite: string;
  tr: string;
  en: string;
  de: string;
  deArtikel: Artikel;
  emoji: string;
}

export const SEVIYE_ACIKLAMA: Record<Seviye, string> = {
  A1: 'Başlangıç',
  A2: 'Temel',
  B1: 'Orta',
  B2: 'İleri orta',
};

const METINLER: [Seviye, string][] = [['A1', a1], ['A2', a2], ['B1', b1], ['B2', b2]];
const ARTIKELLER = ['der', 'die', 'das', '–'];

/** Kimlik için kısa, kararlı bir parça: harfler ve rakamlar kalır. */
const parca = (s: string) => s.toLocaleLowerCase('de').replace(/[^\p{L}\p{N}]+/gu, '_').replace(/^_|_$/g, '');

/**
 * Seviye dosyalarını çözer. Biçim (bkz. seviyeler/*.txt):
 *   ## Ünite adı|emoji
 *   İngilizce|Türkçe|Almanca|artikel|emoji(isteğe bağlı)
 */
export function seviyeDosyasiCoz(seviye: Seviye, metin: string): SeviyeKelimesi[] {
  const sonuc: SeviyeKelimesi[] = [];
  let unite = `${seviye} Kelimeleri`;
  let simge = '⭐';
  for (const ham of metin.split('\n')) {
    const satir = ham.trim();
    if (!satir) continue;
    if (satir.startsWith('## ')) {
      const [ad, em] = satir.slice(3).split('|');
      unite = `${seviye} · ${ad.trim()}`;
      simge = em?.trim() || '⭐';
      UNITE_SIMGELERI[unite] = simge;
      continue;
    }
    if (satir.startsWith('#')) continue;
    const [en, tr, de, art, emoji] = satir.split('|').map((x) => x.trim());
    if (!en || !tr || !de || !ARTIKELLER.includes(art)) continue;
    sonuc.push({ id: `${seviye}-${parca(en)}-${parca(de)}`, seviye, unite, tr, en, de, deArtikel: art as Artikel, emoji: emoji || simge });
  }
  return sonuc;
}

/** Seviye ünitelerinin simgeleri (ör. "A1 · Ulaşım" → 🚌). */
export const UNITE_SIMGELERI: Record<string, string> = {};

const anahtarEn = (s: string) => s.toLocaleLowerCase('en').trim();
const anahtarDe = (de: string, art: string) => `${art} ${de}`;

/** Tüm seviye kelimeleri, A1'den B2'ye sıralı. Başlangıç paketlerinde zaten olanlar atlanır. */
export const SEVIYE_KELIMELERI: SeviyeKelimesi[] = (() => {
  const gorulenEn = new Set<string>();
  const gorulenDe = new Set<string>();
  for (const p of PAKETLER) for (const [, en, de, art] of p.kelimeler) { gorulenEn.add(anahtarEn(en)); gorulenDe.add(anahtarDe(de, art)); }
  const liste: SeviyeKelimesi[] = [];
  const idler = new Set<string>();
  for (const [s, metin] of METINLER) {
    for (const k of seviyeDosyasiCoz(s, metin)) {
      if (gorulenEn.has(anahtarEn(k.en)) || gorulenDe.has(anahtarDe(k.de, k.deArtikel)) || idler.has(k.id)) continue;
      gorulenEn.add(anahtarEn(k.en));
      gorulenDe.add(anahtarDe(k.de, k.deArtikel));
      idler.add(k.id);
      liste.push(k);
    }
  }
  return liste;
})();

/** Yeni kartların tanıtılma sırası için: kimlik → liste sırası. */
export const SEVIYE_SIRA = new Map(SEVIYE_KELIMELERI.map((k, i) => [k.id, i]));
