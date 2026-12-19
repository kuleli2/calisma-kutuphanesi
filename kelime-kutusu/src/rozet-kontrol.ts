import { kazanildi, ozetCikar, ROZETLER, type Ozet } from './istatistik';
import { gorunum } from './leitner';
import { ayarlariOku, degerOku, degerYaz, tumGunler, tumKelimeler } from './veri/db';
import { bildir, konfeti } from './ui';

export async function ozetGetir(): Promise<Ozet> {
  const [k, g, rekor, ayar] = await Promise.all([tumKelimeler(), tumGunler(), degerOku('enIyiArtikel', 0), ayarlariOku()]);
  return ozetCikar(k.map((x) => gorunum(x, ayar.diller)), g, rekor);
}

/** Yeni kazanılan rozetleri kaydeder ve kutlar. */
export async function rozetKontrol(): Promise<void> {
  try {
    const o = await ozetGetir();
    const eski = new Set(await degerOku<string[]>('kazanilanRozetler', []));
    const yeni = ROZETLER.filter((r) => kazanildi(r, o) && !eski.has(r.id));
    if (!yeni.length) return;
    await degerYaz('kazanilanRozetler', [...eski, ...yeni.map((r) => r.id)]);
    yeni.forEach((r, i) => setTimeout(() => {
      bildir(`🏅 Yeni rozet: ${r.simge} ${r.ad}!`, 3000);
      konfeti(window.innerWidth / 2, window.innerHeight * 0.7, [r.simge, '⭐', '✨']);
    }, 1200 + i * 3200));
  } catch { /* rozet hatası uygulamayı bozmasın */ }
}
