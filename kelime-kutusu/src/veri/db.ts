import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { bugun } from '../leitner';
import { PAKETLER } from './paketler';
import { SEVIYE_KELIMELERI } from './seviyeler';
import { SEVIYELER, VARSAYILAN_AYARLAR, type Ayarlar, type GunKaydi, type Kelime } from './tipler';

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
export function yeniKelime(alanlar: Pick<Kelime, 'tr' | 'en' | 'de' | 'deArtikel' | 'emoji' | 'unite'> & { id?: string; ozel?: boolean; seviye?: Kelime['seviye'] }): Kelime {
  return {
    id: alanlar.id ?? `k-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    tr: alanlar.tr.trim(), en: alanlar.en.trim(), de: alanlar.de.trim(),
    deArtikel: alanlar.deArtikel, emoji: alanlar.emoji || '📝', unite: alanlar.unite.trim() || 'Benim Kelimelerim',
    kutu: 1, sonTekrar: null, sonrakiTekrar: bugun(), dogru: 0, yanlis: 0,
    ...(alanlar.ozel ? { ozel: true } : {}),
    ...(alanlar.seviye ? { seviye: alanlar.seviye } : {}),
  };
}

/**
 * Hazır paketlerde ve seviye listelerinde olup henüz yüklenmemiş kelimeleri ekler.
 * Silinen hazır kelimeler geri gelmez.
 */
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
      tx.objectStore('kelimeler').put(yeniKelime({ id, tr, en, de, deArtikel, emoji, unite: p.unite, seviye: 'A1' }));
    });
  }
  for (const k of SEVIYE_KELIMELERI) {
    if (yuklenen.has(k.id)) continue;
    yuklenen.add(k.id);
    degisti = true;
    tx.objectStore('kelimeler').put(yeniKelime(k));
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
  const sirali = [...new Set([...PAKETLER.map((p) => p.unite), ...SEVIYE_KELIMELERI.map((k) => k.unite)])];
  const hepsi = new Set((await tumKelimeler()).map((k) => k.unite));
  return [...sirali.filter((u) => hepsi.has(u)), ...[...hepsi].filter((u) => !sirali.includes(u)).sort((a, b) => a.localeCompare(b, 'tr'))];
}

export async function ayarlariOku(): Promise<Ayarlar> {
  const kayit = ((await (await vt()).get('ayarlar', 'ayarlar')) ?? {}) as Partial<Ayarlar>;
  const seviyeler = (kayit.seviyeler ?? []).filter((x) => SEVIYELER.includes(x));
  return { ...VARSAYILAN_AYARLAR, ...kayit, diller: { ...VARSAYILAN_AYARLAR.diller, ...kayit.diller }, seviyeler: seviyeler.length ? seviyeler : VARSAYILAN_AYARLAR.seviyeler };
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

// ---------------------------------------------------------------- Yedekleme
export interface Yedek {
  uygulama: 'kelime-kutusu';
  surum: 1;
  tarih: string;
  kelimeler: Kelime[];
  gunler: GunKaydi[];
  /** ayarlar deposundaki tüm anahtar/değerler */
  degerler: Record<string, unknown>;
}

export async function yedekAl(): Promise<Yedek> {
  const db = await vt();
  const tx = db.transaction(['kelimeler', 'gunler', 'ayarlar']);
  const [kelimeler, gunler, anahtarlar, degerler] = await Promise.all([
    tx.objectStore('kelimeler').getAll(), tx.objectStore('gunler').getAll(),
    tx.objectStore('ayarlar').getAllKeys(), tx.objectStore('ayarlar').getAll(),
  ]);
  return {
    uygulama: 'kelime-kutusu', surum: 1, tarih: new Date().toISOString(), kelimeler, gunler,
    degerler: Object.fromEntries(anahtarlar.map((a, i) => [String(a), degerler[i]])),
  };
}

const TARIH = /^\d{4}-\d{2}-\d{2}$/;

/** Yedek dosyasını doğrular; sorun varsa açıklayan bir hata fırlatır. */
export function yedekDogrula(veri: unknown): Yedek {
  const y = veri as Partial<Yedek>;
  if (!y || typeof y !== 'object' || y.uygulama !== 'kelime-kutusu') throw new Error('Bu bir Kelime Kutusu yedeği değil.');
  if (y.surum !== 1) throw new Error('Bu yedek daha yeni bir sürümden; uygulamayı güncelle.');
  if (!Array.isArray(y.kelimeler) || !Array.isArray(y.gunler) || typeof y.degerler !== 'object' || !y.degerler) throw new Error('Yedek dosyası bozuk.');
  for (const k of y.kelimeler) {
    const tamam = k && typeof k.id === 'string' && typeof k.tr === 'string' && typeof k.en === 'string' && typeof k.de === 'string'
      && ['der', 'die', 'das', '–'].includes(k.deArtikel) && [1, 2, 3, 4, 5].includes(k.kutu)
      && typeof k.sonrakiTekrar === 'string' && TARIH.test(k.sonrakiTekrar) && (k.sonTekrar === null || TARIH.test(k.sonTekrar));
    if (!tamam) throw new Error(`Yedekte hatalı bir kelime var: ${String(k?.tr ?? '?')}`);
  }
  for (const g of y.gunler) if (!g || typeof g.tarih !== 'string' || !TARIH.test(g.tarih)) throw new Error('Yedekteki gün kayıtları bozuk.');
  return y as Yedek;
}

/** Tüm verileri yedektekiyle değiştirir. */
export async function yedekYukle(veri: unknown) {
  const y = yedekDogrula(veri);
  const db = await vt();
  const tx = db.transaction(['kelimeler', 'gunler', 'ayarlar'], 'readwrite');
  await Promise.all([tx.objectStore('kelimeler').clear(), tx.objectStore('gunler').clear(), tx.objectStore('ayarlar').clear()]);
  await Promise.all([
    ...y.kelimeler.map((k) => tx.objectStore('kelimeler').put({ ...k, emoji: k.emoji || '📝', unite: k.unite || 'Benim Kelimelerim', dogru: k.dogru || 0, yanlis: k.yanlis || 0 })),
    ...y.gunler.map((g) => tx.objectStore('gunler').put({ tarih: g.tarih, tekrar: g.tekrar || 0, dogru: g.dogru || 0, yeni: g.yeni || 0, oyun: g.oyun || 0, altin: g.altin || 0 })),
    ...Object.entries(y.degerler).map(([a, v]) => tx.objectStore('ayarlar').put(v, a)),
  ]);
  await tx.done;
  await paketleriYukle(db);
}

/** Kelimeleri korur, tüm ilerlemeyi (kutular, seri, rozetler) sıfırlar. */
export async function ilerlemeyiSifirla() {
  const db = await vt();
  const kelimeler = await db.getAll('kelimeler');
  const tx = db.transaction(['kelimeler', 'gunler', 'ayarlar'], 'readwrite');
  await Promise.all([
    ...kelimeler.map(({ iz: _iz, ...k }) => tx.objectStore('kelimeler').put({ ...k, kutu: 1, sonTekrar: null, sonrakiTekrar: bugun(), dogru: 0, yanlis: 0 })),
    tx.objectStore('gunler').clear(),
    tx.objectStore('ayarlar').delete('kazanilanRozetler'),
    tx.objectStore('ayarlar').delete('enIyiArtikel'),
  ]);
  await tx.done;
}
