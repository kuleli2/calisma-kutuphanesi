export type Artikel = 'der' | 'die' | 'das' | '–';
export type KutuNo = 1 | 2 | 3 | 4 | 5;
export type Dil = 'en' | 'de';
export type Seviye = 'A1' | 'A2' | 'B1' | 'B2';
export const SEVIYELER: Seviye[] = ['A1', 'A2', 'B1', 'B2'];

/** Bir dildeki Leitner ilerlemesi. */
export interface Iz {
  kutu: KutuNo;
  sonTekrar: string | null;
  sonrakiTekrar: string;
  dogru: number;
  yanlis: number;
}

/**
 * Bir kelime kartı. Hazır paket kelimeleri ve kullanıcının ekledikleri aynı yapıdadır.
 * İlerleme her dil için ayrı tutulur (`iz`); üstteki kutu/tarih alanları seçili dillere göre
 * hesaplanmış özettir (bkz. leitner.ts → gorunum).
 */
export interface Kelime extends Iz {
  id: string;
  tr: string;
  en: string;
  /** Almanca kelime, artikelsiz (ör. "Hund"). */
  de: string;
  deArtikel: Artikel;
  emoji: string;
  /** Ünite adı (ör. "Hayvanlar"). */
  unite: string;
  /** Dil başına ilerleme. Eski kayıtlarda yoktur; o zaman üstteki alanlar iki dil için de geçerlidir. */
  iz?: Record<Dil, Iz>;
  /** CEFR seviyesi. Kullanıcının kendi kelimelerinde yoktur (her zaman çalışılır). */
  seviye?: Seviye;
  /** Kullanıcının kendi eklediği kelime mi? */
  ozel?: boolean;
}

export interface Ayarlar {
  diller: { en: boolean; de: boolean };
  /** Çalışılan seviyeler (en az biri). */
  seviyeler: Seviye[];
  /** Konuşma hızı (0.5–1.5). */
  sesHizi: number;
  /** Günde en fazla kaç yeni kelime tanıtılsın. */
  gunlukYeni: number;
  /** Ses açık mı. */
  ses: boolean;
  /** Kutucuk karakterinin rengi (src/karakter.ts → KUTUCUK_RENKLERI). */
  kutuRengi: string;
}

export const VARSAYILAN_AYARLAR: Ayarlar = {
  diller: { en: true, de: true },
  seviyeler: ['A1'],
  sesHizi: 0.9,
  gunlukYeni: 10,
  ses: true,
  kutuRengi: 'ahsap',
};

/** Bir günün etkinlik kaydı (seri ve rozetler için). */
export interface GunKaydi {
  tarih: string;
  tekrar: number;
  dogru: number;
  yeni: number;
  oyun: number;
  altin: number;
}
