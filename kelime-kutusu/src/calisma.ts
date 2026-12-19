import { bugun, cevapla, gorunum, gununKartlari, yeniMi } from './leitner';
import { ayarlariOku, gunArtir, gunGetir, kelimeKaydet, tumKelimeler } from './veri/db';
import { PAKETLER } from './veri/paketler';
import { SEVIYE_SIRA } from './veri/seviyeler';
import { rozetKontrol } from './rozet-kontrol';
import type { Ayarlar, Kelime, Seviye } from './veri/tipler';

/**
 * Kartın cevabını kaydeder (Leitner) ve günün sayaçlarını artırır.
 * Yalnızca şu an çalışılan dillerin ilerlemesi değişir.
 */
export async function cevapKaydet(k: Kelime, bildi: boolean): Promise<Kelime> {
  const gun = bugun();
  const { diller } = await ayarlariOku();
  const yeni = cevapla(k, bildi, gun, diller);
  await kelimeKaydet(yeni);
  await gunArtir({ tekrar: 1, dogru: bildi ? 1 : 0, yeni: yeniMi(gorunum(k, diller)) ? 1 : 0 }, gun);
  void rozetKontrol();
  return yeni;
}

/** Seçili dil ve seviyelerdeki kartlar; kutu/tarih bilgisi seçili dillere göre. */
export async function calismaKelimeleri(ayar?: Ayarlar): Promise<Kelime[]> {
  const [kelimeler, a] = await Promise.all([tumKelimeler(), ayar ?? ayarlariOku()]);
  return kelimeler.filter((k) => kapsamda(k, a)).map((k) => gorunum(k, a.diller));
}

/** Bugün çalışılacak kartlar (günlük yeni kelime sınırı dikkate alınır). */
export async function bugununKartlari(): Promise<Kelime[]> {
  const [ayar, gun] = await Promise.all([ayarlariOku(), gunGetir()]);
  const sirali = (await calismaKelimeleri(ayar)).sort((a, b) => sira(a) - sira(b));
  return gununKartlari(sirali, bugun(), ayar.gunlukYeni - gun.yeni);
}

/** Açık dillerden en az birinde karşılığı olan kart mı? */
export function dilUygun(k: Kelime, diller: { en: boolean; de: boolean }): boolean {
  return (diller.en && !!k.en) || (diller.de && !!k.de);
}

/** Kartın seviyesi; kullanıcının kendi kelimelerinde null (her seviyede çalışılır). */
export function seviyesi(k: Kelime): Seviye | null {
  return k.seviye ?? (k.ozel ? null : 'A1');
}

/** Kart seçili dil ve seviyelere uyuyor mu? */
export function kapsamda(k: Kelime, a: Pick<Ayarlar, 'diller' | 'seviyeler'>): boolean {
  const s = seviyesi(k);
  return dilUygun(k, a.diller) && (s === null || a.seviyeler.includes(s));
}

const PAKET_SIRA = new Map(PAKETLER.map((p, i) => [p.kod, i]));
/** Yeni kartların tanıtılma sırası: önce kullanıcının kendi kelimeleri, sonra paketler, sonra seviye listeleri. */
function sira(k: Kelime): number {
  if (k.ozel) return -1;
  const s = SEVIYE_SIRA.get(k.id);
  if (s !== undefined) return 100_000 + s;
  const [kod, no] = k.id.split('-');
  return (PAKET_SIRA.get(kod) ?? 50) * 100 + (Number(no) || 0);
}
