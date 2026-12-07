import { bugun, gunEkle, ogrenildi } from './leitner';
import type { GunKaydi, Kelime } from './veri/tipler';

const aktif = (g: GunKaydi) => g.tekrar > 0 || g.oyun > 0;

/**
 * Günlük seri: bugüne (bugün henüz çalışılmadıysa düne) kadar kesintisiz çalışılan gün sayısı.
 */
export function seriHesapla(gunler: GunKaydi[], gun: string = bugun()): { mevcut: number; enUzun: number; bugunYapildi: boolean } {
  const aktifler = new Set(gunler.filter(aktif).map((g) => g.tarih));
  const bugunYapildi = aktifler.has(gun);
  let mevcut = 0;
  let t = bugunYapildi ? gun : gunEkle(gun, -1);
  while (aktifler.has(t)) { mevcut++; t = gunEkle(t, -1); }
  let enUzun = 0, uzunluk = 0, onceki = '';
  for (const tarih of [...aktifler].sort()) {
    uzunluk = onceki && gunEkle(onceki, 1) === tarih ? uzunluk + 1 : 1;
    enUzun = Math.max(enUzun, uzunluk);
    onceki = tarih;
  }
  return { mevcut, enUzun, bugunYapildi };
}

export interface Ozet {
  toplamKelime: number;
  ogrenilen: number;
  usta: number;
  toplamTekrar: number;
  toplamDogru: number;
  seri: number;
  enUzunSeri: number;
  altin: number;
  oyun: number;
  ozel: number;
  artikelRekor: number;
  tamamlananUnite: number;
  kutular: [number, number, number, number, number];
}

export function ozetCikar(kelimeler: Kelime[], gunler: GunKaydi[], artikelRekor: number, gun: string = bugun()): Ozet {
  const s = seriHesapla(gunler, gun);
  const topla = (f: (g: GunKaydi) => number) => gunler.reduce((t, g) => t + f(g), 0);
  const uniteler = new Map<string, Kelime[]>();
  for (const k of kelimeler) uniteler.set(k.unite, [...(uniteler.get(k.unite) ?? []), k]);
  const kutular: Ozet['kutular'] = [0, 0, 0, 0, 0];
  for (const k of kelimeler) if (k.sonTekrar) kutular[k.kutu - 1]++;
  return {
    toplamKelime: kelimeler.length,
    ogrenilen: kelimeler.filter(ogrenildi).length,
    usta: kelimeler.filter((k) => k.kutu === 5).length,
    toplamTekrar: topla((g) => g.tekrar),
    toplamDogru: topla((g) => g.dogru),
    seri: s.mevcut,
    enUzunSeri: Math.max(s.enUzun, s.mevcut),
    altin: topla((g) => g.altin),
    oyun: topla((g) => g.oyun),
    ozel: kelimeler.filter((k) => k.ozel).length,
    artikelRekor,
    tamamlananUnite: [...uniteler.values()].filter((l) => l.length >= 5 && l.every(ogrenildi)).length,
    kutular,
  };
}

export interface Rozet {
  id: string;
  simge: string;
  ad: string;
  aciklama: string;
  /** [şu an, hedef] */
  ilerleme: (o: Ozet) => [number, number];
}

const r = (id: string, simge: string, ad: string, aciklama: string, deger: (o: Ozet) => number, hedef: number): Rozet =>
  ({ id, simge, ad, aciklama, ilerleme: (o) => [Math.min(deger(o), hedef), hedef] });

export const ROZETLER: Rozet[] = [
  r('ilk-adim', '🐣', 'İlk Adım', 'İlk kartını tekrar et', (o) => o.toplamTekrar, 1),
  r('seri-3', '🔥', 'Ateşli Başlangıç', '3 gün üst üste çalış', (o) => o.enUzunSeri, 3),
  r('seri-7', '🚀', 'Bir Hafta!', '7 gün üst üste çalış', (o) => o.enUzunSeri, 7),
  r('seri-30', '🌟', 'Seri Yıldızı', '30 gün üst üste çalış', (o) => o.enUzunSeri, 30),
  r('ogren-10', '📗', 'Kelime Avcısı', '10 kelime öğren (3. kutu)', (o) => o.ogrenilen, 10),
  r('ogren-50', '📘', 'Kelime Kâşifi', '50 kelime öğren', (o) => o.ogrenilen, 50),
  r('ogren-100', '📙', 'Kelime Ustası', '100 kelime öğren', (o) => o.ogrenilen, 100),
  r('usta-20', '🧠', 'Süper Hafıza', '20 kelimeyi 5. kutuya çıkar', (o) => o.usta, 20),
  r('tekrar-100', '💯', 'Yüz Tekrar', '100 kart tekrar et', (o) => o.toplamTekrar, 100),
  r('altin-1', '🪙', 'Altın Avcısı', 'Bir altın kartı bil', (o) => o.altin, 1),
  r('altin-10', '💰', 'Hazine Sandığı', '10 altın kartı bil', (o) => o.altin, 10),
  r('oyun-5', '🎮', 'Oyuncu', '5 oyun bitir', (o) => o.oyun, 5),
  r('oyun-25', '🕹️', 'Oyun Ustası', '25 oyun bitir', (o) => o.oyun, 25),
  r('artikel-15', '🦸', 'Artikel Kahramanı', 'der·die·das turunda 15 doğru yap', (o) => o.artikelRekor, 15),
  r('yazar-1', '✍️', 'Kelime Yazarı', 'Defterine kendi kelimeni ekle', (o) => o.ozel, 1),
  r('yazar-10', '📝', 'Sözlükçü', 'Defterine 10 kelime ekle', (o) => o.ozel, 10),
  r('unite-1', '🏆', 'Ünite Şampiyonu', 'Bir ünitenin tüm kelimelerini öğren', (o) => o.tamamlananUnite, 1),
];

export const kazanildi = (rz: Rozet, o: Ozet) => { const [a, b] = rz.ilerleme(o); return a >= b; };
