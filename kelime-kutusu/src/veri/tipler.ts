export type Artikel = 'der' | 'die' | 'das' | '–';
export type KutuNo = 1 | 2 | 3 | 4 | 5;

/** Bir kelime kartı. Hazır paket kelimeleri ve kullanıcının ekledikleri aynı yapıdadır. */
export interface Kelime {
  id: string;
  tr: string;
  en: string;
  /** Almanca kelime, artikelsiz (ör. "Hund"). */
  de: string;
  deArtikel: Artikel;
  emoji: string;
  /** Ünite adı (ör. "Hayvanlar"). */
  unite: string;
  /** Leitner kutusu (1–5). */
  kutu: KutuNo;
  /** Son tekrar tarihi (YYYY-MM-DD) ya da hiç görülmediyse null. */
  sonTekrar: string | null;
  /** Bir sonraki tekrar tarihi (YYYY-MM-DD). */
  sonrakiTekrar: string;
  dogru: number;
  yanlis: number;
  /** Kullanıcının kendi eklediği kelime mi? */
  ozel?: boolean;
}

export interface Ayarlar {
  diller: { en: boolean; de: boolean };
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
