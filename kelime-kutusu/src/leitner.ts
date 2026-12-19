import type { Dil, Iz, Kelime, KutuNo } from './veri/tipler';

export type Diller = { en: boolean; de: boolean };
const IKISI: Diller = { en: true, de: true };

/** Kutu → kaç gün sonra tekrar. */
export const ARALIK: Record<KutuNo, number> = { 1: 1, 2: 2, 3: 4, 4: 7, 5: 14 };

const iki = (n: number) => String(n).padStart(2, '0');

/** Yerel saate göre bugünün tarihi: "YYYY-MM-DD". */
export function bugun(d: Date = new Date()): string {
  return `${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())}`;
}

/** "YYYY-MM-DD" tarihine gün ekler (yaz saati değişimlerinden etkilenmez). */
export function gunEkle(tarih: string, gun: number): string {
  const [y, m, g] = tarih.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1, g + gun));
  return `${d.getUTCFullYear()}-${iki(d.getUTCMonth() + 1)}-${iki(d.getUTCDate())}`;
}

/** b − a, gün olarak. */
export function gunFarki(a: string, b: string): number {
  const ms = (t: string) => { const [y, m, g] = t.split('-').map(Number); return Date.UTC(y, m - 1, g); };
  return Math.round((ms(b) - ms(a)) / 86_400_000);
}

/** Kartın tekrar zamanı geldi mi? */
export const zamaniGeldi = (k: Kelime, gun: string) => k.sonrakiTekrar <= gun;

/** Hiç çalışılmamış kart mı? */
export const yeniMi = (k: Kelime) => k.sonTekrar === null;

const izAl = (k: Iz): Iz => ({ kutu: k.kutu, sonTekrar: k.sonTekrar, sonrakiTekrar: k.sonrakiTekrar, dogru: k.dogru, yanlis: k.yanlis });

/** Kartın dil başına ilerlemesi (eski kayıtlarda iki dil aynı ilerlemeyle başlar). */
export function izler(k: Kelime): Record<Dil, Iz> {
  return k.iz ? { en: izAl(k.iz.en), de: izAl(k.iz.de) } : { en: izAl(k), de: izAl(k) };
}

/** Seçili dillerden bu kartta karşılığı olanlar (hiçbiri yoksa ikisi). */
export function aktifDiller(k: Kelime, diller: Diller): Dil[] {
  const d = (['en', 'de'] as Dil[]).filter((x) => diller[x] && k[x]);
  return d.length ? d : ['en', 'de'];
}

/** Seçili dillerin ilerlemesinden tek bir özet: en zayıf kutu, en erken tekrar tarihi. */
function ozet(iz: Record<Dil, Iz>, d: Dil[]): Iz {
  const l = d.map((x) => iz[x]);
  return {
    kutu: Math.min(...l.map((i) => i.kutu)) as KutuNo,
    sonTekrar: l.some((i) => i.sonTekrar === null) ? null : l.map((i) => i.sonTekrar!).sort().at(-1)!,
    sonrakiTekrar: l.map((i) => i.sonrakiTekrar).sort()[0],
    dogru: Math.max(...l.map((i) => i.dogru)),
    yanlis: Math.max(...l.map((i) => i.yanlis)),
  };
}

/** Kartı seçili dillere göre gösterir: kutu/tarih alanları o dillerin ilerlemesi olur. */
export function gorunum(k: Kelime, diller: Diller = IKISI): Kelime {
  const iz = izler(k);
  return { ...k, iz, ...ozet(iz, aktifDiller(k, diller)) };
}

function adim(i: Iz, bildi: boolean, gun: string): Iz {
  const kutu: KutuNo = bildi ? (Math.min(5, i.kutu + 1) as KutuNo) : 1;
  return { kutu, sonTekrar: gun, sonrakiTekrar: gunEkle(gun, ARALIK[kutu]), dogru: i.dogru + (bildi ? 1 : 0), yanlis: i.yanlis + (bildi ? 0 : 1) };
}

/**
 * Cevaba göre kartın yeni hâlini döndürür (orijinali değiştirmez).
 * Yalnızca seçili dillerin ilerlemesi değişir; öbür dil olduğu gibi kalır.
 */
export function cevapla(k: Kelime, bildi: boolean, gun: string, diller: Diller = IKISI): Kelime {
  const iz = izler(k);
  const d = aktifDiller(k, diller);
  for (const x of d) iz[x] = adim(iz[x], bildi, gun);
  return { ...k, iz, ...ozet(iz, d) };
}

/**
 * Bugün çalışılacak kartlar: önce tekrar zamanı gelenler (düşük kutu önce, en çok geciken önce),
 * sonra günlük sınırı aşmayacak kadar yeni kart.
 */
export function gununKartlari(kelimeler: Kelime[], gun: string, yeniHakki: number): Kelime[] {
  const tekrar = kelimeler
    .filter((k) => !yeniMi(k) && zamaniGeldi(k, gun))
    .sort((a, b) => a.kutu - b.kutu || a.sonrakiTekrar.localeCompare(b.sonrakiTekrar));
  const yeni = kelimeler.filter((k) => yeniMi(k) && zamaniGeldi(k, gun)).slice(0, Math.max(0, yeniHakki));
  return [...tekrar, ...yeni];
}

/** "Öğrenildi" sayılan kart: en az 3. kutuya çıkmış. */
export const ogrenildi = (k: Kelime) => k.kutu >= 3;
