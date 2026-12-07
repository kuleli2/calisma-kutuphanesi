import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { bugun } from '../leitner';
import { PAKETLER } from './paketler';
import { VARSAYILAN_AYARLAR, type Ayarlar, type GunKaydi, type Kelime } from './tipler';

interface Sema extends DBSchema {
  kelimeler: { key: string; value: Kelime; indexes: { unite: string } };
  ayarlar: { key: string; value: unknown };
  gunler: { key: string; value: GunKaydi };
}

const DB_ADI = 'kelime-kutusu';
let acik: Promise<IDBPDatabase<Sema>> | null = null;

export function vt(): Promise<IDBPDatabase<Sema>> {
  acik ??= openDB<Sema>(DB_ADI, 1, {
    upgrade(db) {
      const k = db.createObjectStore('kelimeler', { keyPath: 'id' });
      k.createIndex('unite', 'unite');
      db.createObjectStore('ayarlar');
      db.createObjectStore('gunler', { keyPath: 'tarih' });
    },
  }).then(async (db) => { await paketleriYukle(db); return db; });
  return acik;
}

/** Testler için: bağlantıyı kapatıp unutur. */
export async function vtKapat() {
  if (acik) (await acik).close();
  acik = null;
}

/** Yeni bir kelime kaydı oluşturur (bugün tekrar edilecek, kutu 1). */
export function yeniKelime(alanlar: Pick<Kelime, 'tr' | 'en' | 'de' | 'deArtikel' | 'emoji' | 'unite'> & { id?: string; ozel?: boolean }): Kelime {
  return {
    id: alanlar.id ?? `k-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    tr: alanlar.tr.trim(), en: alanlar.en.trim(), de: alanlar.de.trim(),
    deArtikel: alanlar.deArtikel, emoji: alanlar.emoji || '📝', unite: alanlar.unite.trim() || 'Benim Kelimelerim',
    kutu: 1, sonTekrar: null, sonrakiTekrar: bugun(), dogru: 0, yanlis: 0,
    ...(alanlar.ozel ? { ozel: true } : {}),
  };
}

/** Hazır paketlerde olup henüz yüklenmemiş kelimeleri ekler. Silinen paket kelimeleri geri gelmez. */
async function paketleriYukle(db: IDBPDatabase<Sema>) {
  const yuklenen = new Set(((await db.get('ayarlar', 'yuklenenPaketler')) as string[] | undefined) ?? []);
  const tx = db.transaction(['kelimeler', 'ayarlar'], 'readwrite');
  let degisti = false;
  for (const p of PAKETLER) {
    p.kelimeler.forEach(([tr, en, de, deArtikel, emoji], i) => {
      const id = `${p.kod}-${i + 1}`;
      if (yuklenen.has(id)) return;
      yuklenen.add(id);
      degisti = true;
      tx.objectStore('kelimeler').put(yeniKelime({ id, tr, en, de, deArtikel, emoji, unite: p.unite }));
    });
  }
  if (degisti) tx.objectStore('ayarlar').put([...yuklenen], 'yuklenenPaketler');
  await tx.done;
}

export async function tumKelimeler(): Promise<Kelime[]> {
  return (await vt()).getAll('kelimeler');
}
export async function kelimeGetir(id: string) {
  return (await vt()).get('kelimeler', id);
}
export async function kelimeKaydet(k: Kelime) {
  await (await vt()).put('kelimeler', k);
}
export async function kelimeleriKaydet(liste: Kelime[]) {
  const tx = (await vt()).transaction('kelimeler', 'readwrite');
  await Promise.all([...liste.map((k) => tx.store.put(k)), tx.done]);
}
export async function kelimeSil(id: string) {
  await (await vt()).delete('kelimeler', id);
}

export async function uniteler(): Promise<string[]> {
  const sirali = PAKETLER.map((p) => p.unite);
  const hepsi = new Set((await tumKelimeler()).map((k) => k.unite));
  return [...sirali.filter((u) => hepsi.has(u)), ...[...hepsi].filter((u) => !sirali.includes(u)).sort((a, b) => a.localeCompare(b, 'tr'))];
}

export async function ayarlariOku(): Promise<Ayarlar> {
  const kayit = ((await (await vt()).get('ayarlar', 'ayarlar')) ?? {}) as Partial<Ayarlar>;
  return { ...VARSAYILAN_AYARLAR, ...kayit, diller: { ...VARSAYILAN_AYARLAR.diller, ...kayit.diller } };
}
export async function ayarlariYaz(a: Ayarlar) {
  await (await vt()).put('ayarlar', a, 'ayarlar');
}

export async function degerOku<T>(anahtar: string, varsayilan: T): Promise<T> {
  return ((await (await vt()).get('ayarlar', anahtar)) as T | undefined) ?? varsayilan;
}
export async function degerYaz(anahtar: string, deger: unknown) {
  await (await vt()).put('ayarlar', deger, anahtar);
}

const bosGun = (tarih: string): GunKaydi => ({ tarih, tekrar: 0, dogru: 0, yeni: 0, oyun: 0, altin: 0 });

export async function gunGetir(tarih = bugun()): Promise<GunKaydi> {
  return { ...bosGun(tarih), ...((await (await vt()).get('gunler', tarih)) ?? {}) };
}
/** Bugünün kaydındaki sayaçları artırır. */
export async function gunArtir(degisim: Partial<Omit<GunKaydi, 'tarih'>>, tarih = bugun()) {
  const g = await gunGetir(tarih);
  for (const [k, v] of Object.entries(degisim) as [keyof Omit<GunKaydi, 'tarih'>, number][]) g[k] += v;
  await (await vt()).put('gunler', g);
}
export async function tumGunler(): Promise<GunKaydi[]> {
  return (await vt()).getAll('gunler');
}
