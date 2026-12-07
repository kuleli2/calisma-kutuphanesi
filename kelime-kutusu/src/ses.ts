import { efektAyarla } from './efekt';

/** Web Speech API ile sesli okuma. Ses yoksa ya da hata olursa sessizce atlar. */
export type Dil = 'tr' | 'en' | 'de';

const DIL_KODU: Record<Dil, string[]> = { tr: ['tr-TR', 'tr'], en: ['en-GB', 'en-US', 'en'], de: ['de-DE', 'de'] };

let acik = true;
let hiz = 0.9;

export function sesAyarla(sesAcik: boolean, sesHizi: number) {
  acik = sesAcik;
  efektAyarla(sesAcik);
  hiz = Math.min(1.5, Math.max(0.5, sesHizi));
  if (!acik) sus();
}

const destek = () => typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;

function sesBul(dil: Dil): SpeechSynthesisVoice | undefined {
  const sesler = speechSynthesis.getVoices();
  for (const kod of DIL_KODU[dil]) {
    const k = kod.toLowerCase();
    const uygun = sesler.filter((v) => v.lang.replace('_', '-').toLowerCase().startsWith(k));
    if (uygun.length) return uygun.find((v) => v.localService) ?? uygun[0];
  }
  return undefined;
}

/** Bu dilde ses var mı? (Bazı tarayıcılar listeyi geç doldurur; bilinmiyorsa true.) */
export function sesVarMi(dil: Dil): boolean {
  if (!destek()) return false;
  const sesler = speechSynthesis.getVoices();
  return sesler.length === 0 || !!sesBul(dil);
}

/** Metni okur; bitince (ya da okunamazsa) çözülür. */
export function oku(metin: string, dil: Dil): Promise<void> {
  return new Promise((coz) => {
    if (!acik || !destek() || !metin) return coz();
    try {
      const u = new SpeechSynthesisUtterance(metin);
      u.lang = DIL_KODU[dil][0];
      const v = sesBul(dil);
      if (v) u.voice = v;
      u.rate = hiz;
      u.pitch = 1.05;
      const bitti = () => { clearTimeout(t); coz(); };
      // Bazı cihazlarda "end" hiç gelmez: en geç birkaç saniyede devam et.
      const t = setTimeout(coz, 1500 + metin.length * 160);
      u.onend = bitti;
      u.onerror = bitti;
      speechSynthesis.speak(u);
    } catch {
      coz();
    }
  });
}

export function sus() {
  try { if (destek()) speechSynthesis.cancel(); } catch { /* yok say */ }
}

// Ses listesini erkenden yükle (Chrome listeyi geç verir).
if (destek()) {
  try { speechSynthesis.getVoices(); speechSynthesis.addEventListener?.('voiceschanged', () => speechSynthesis.getVoices()); } catch { /* yok say */ }
}
