import { ayarlariOku, ayarlariYaz } from '../veri/db';
import { PAKETLER } from '../veri/paketler';
import { SEVIYE_ACIKLAMA, SEVIYE_KELIMELERI } from '../veri/seviyeler';
import { SEVIYELER, type Ayarlar, type Seviye } from '../veri/tipler';
import { bildir, pencereAc } from '../ui';

type Mod = 'en' | 'de' | 'ikisi';
const MODLAR: [Mod, string, string][] = [
  ['en', '🇬🇧', 'Sadece İngilizce'],
  ['de', '🇩🇪', 'Sadece Almanca'],
  ['ikisi', '🇬🇧🇩🇪', 'İkisi birden'],
];

const modu = (a: Ayarlar): Mod => (a.diller.en && a.diller.de ? 'ikisi' : a.diller.en ? 'en' : 'de');

/** Her seviyede kaç hazır kelime var (A1'e başlangıç paketleri de dahil). */
export const SEVIYE_SAYISI: Record<Seviye, number> = Object.fromEntries(
  SEVIYELER.map((s) => [s, SEVIYE_KELIMELERI.filter((k) => k.seviye === s).length + (s === 'A1' ? PAKETLER.reduce((t, p) => t + p.kelimeler.length, 0) : 0)]),
) as Record<Seviye, number>;

/** Kısa özet, ör. "🇩🇪 · A1 A2". */
export function modOzeti(a: Ayarlar): string {
  return `${MODLAR.find(([m]) => m === modu(a))![1]} · ${a.seviyeler.join(' ')}`;
}

/** Dil ve seviye seçici (Ayarlar'da ve Kutu ekranındaki pencerede kullanılır). */
export function modSeciciHtml(a: Ayarlar): string {
  return `
    <h3 class="mod-baslik">Hangi dili çalışıyorum?</h3>
    <div class="dil-modlari" role="radiogroup" aria-label="Çalışılan dil">
      ${MODLAR.map(([m, b, ad]) => `<button class="dil-mod" role="radio" data-mod="${m}" aria-checked="${modu(a) === m}"><span class="bayraklar" aria-hidden="true">${b}</span>${ad}</button>`).join('')}
    </div>
    <p class="ipucu">Her dilin ilerlemesi ayrı tutulur: İngilizcede bildiğin kelime Almancada yeniden sorulur.</p>
    <h3 class="mod-baslik">Hangi seviyeler? <small>(bir ya da birkaçını seç)</small></h3>
    <div class="seviye-secici" role="group" aria-label="Seviyeler">
      ${SEVIYELER.map((s) => `<button class="seviye-dugme" data-sev="${s}" aria-pressed="${a.seviyeler.includes(s)}"><b>${s}</b><span>${SEVIYE_ACIKLAMA[s]}</span><small>${SEVIYE_SAYISI[s]} kelime</small></button>`).join('')}
    </div>`;
}

/** Seçicinin düğmelerini bağlar; her değişiklikte ayarları kaydeder. */
export function modSeciciBagla(kok: HTMLElement, a: Ayarlar, degisti?: (a: Ayarlar) => void) {
  kok.querySelectorAll<HTMLButtonElement>('[data-mod]').forEach((b) => {
    b.onclick = async () => {
      const m = b.dataset.mod as Mod;
      a = { ...a, diller: { en: m !== 'de', de: m !== 'en' } };
      await ayarlariYaz(a);
      kok.querySelectorAll('[data-mod]').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
      degisti?.(a);
    };
  });
  kok.querySelectorAll<HTMLButtonElement>('[data-sev]').forEach((b) => {
    b.onclick = async () => {
      const s = b.dataset.sev as Seviye;
      const secili = a.seviyeler.includes(s) ? a.seviyeler.filter((x) => x !== s) : [...a.seviyeler, s];
      if (!secili.length) { bildir('En az bir seviye seçili kalmalı 🙂'); return; }
      a = { ...a, seviyeler: SEVIYELER.filter((x) => secili.includes(x)) };
      await ayarlariYaz(a);
      b.setAttribute('aria-pressed', String(secili.includes(s)));
      degisti?.(a);
    };
  });
}

/** Dil/seviye penceresini açar; kapanınca bir şey değiştiyse true döner. */
export async function modPenceresi(): Promise<boolean> {
  const a = await ayarlariOku();
  const once = modOzeti(a);
  let son = once;
  const d = pencereAc(`
    <div class="mod-pencere">
      <h2>🎯 Ne çalışıyorum?</h2>
      ${modSeciciHtml(a)}
      <div class="form-dugmeler"><button class="yesil tamam">Tamam</button></div>
    </div>`, 'mod-penceresi');
  modSeciciBagla(d, a, (y) => { son = modOzeti(y); });
  d.querySelector<HTMLButtonElement>('.tamam')!.onclick = () => d.close();
  await new Promise((r) => d.addEventListener('close', r, { once: true }));
  return son !== once;
}
