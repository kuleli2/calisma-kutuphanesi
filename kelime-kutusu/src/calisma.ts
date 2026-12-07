import { bugun, cevapla, gununKartlari, yeniMi } from './leitner';
import { ayarlariOku, gunArtir, gunGetir, kelimeKaydet, tumKelimeler } from './veri/db';
import { PAKETLER } from './veri/paketler';
import { rozetKontrol } from './rozet-kontrol';
import type { Kelime } from './veri/tipler';

/** Kartın cevabını kaydeder (Leitner) ve günün sayaçlarını artırır. */
export async function cevapKaydet(k: Kelime, bildi: boolean): Promise<Kelime> {
  const gun = bugun();
  const yeni = cevapla(k, bildi, gun);
  await kelimeKaydet(yeni);
  await gunArtir({ tekrar: 1, dogru: bildi ? 1 : 0, yeni: yeniMi(k) ? 1 : 0 }, gun);
  void rozetKontrol();
  return yeni;
}

/** Bugün çalışılacak kartlar (günlük yeni kelime sınırı dikkate alınır). */
export async function bugununKartlari(): Promise<Kelime[]> {
  const [kelimeler, ayar, gun] = await Promise.all([tumKelimeler(), ayarlariOku(), gunGetir()]);
  const sirali = kelimeler.filter((k) => dilUygun(k, ayar.diller)).sort((a, b) => sira(a) - sira(b));
  return gununKartlari(sirali, bugun(), ayar.gunlukYeni - gun.yeni);
}

/** Açık dillerden en az birinde karşılığı olan kart mı? */
export function dilUygun(k: Kelime, diller: { en: boolean; de: boolean }): boolean {
  return (diller.en && !!k.en) || (diller.de && !!k.de);
}

const PAKET_SIRA = new Map(PAKETLER.map((p, i) => [p.kod, i]));
/** Yeni kartların tanıtılma sırası: önce kullanıcının kendi kelimeleri, sonra paketler sırayla. */
function sira(k: Kelime): number {
  if (k.ozel) return -1;
  const [kod, no] = k.id.split('-');
  return (PAKET_SIRA.get(kod) ?? 50) * 100 + (Number(no) || 0);
}
