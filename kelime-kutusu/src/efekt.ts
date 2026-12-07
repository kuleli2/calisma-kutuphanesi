/** Küçük, sentezlenmiş ses efektleri (dosya yok, internet gerekmez). Ses kapalıysa ya da desteklenmiyorsa sessiz. */
let ctx: AudioContext | null = null;
let acik = true;

export function efektAyarla(sesAcik: boolean) { acik = sesAcik; }

function baglam(): AudioContext | null {
  if (!acik) return null;
  try {
    ctx ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function nota(frekans: number, baslangic: number, sure: number, tur: OscillatorType = 'sine', ses = 0.18) {
  const c = baglam();
  if (!c) return;
  const t = c.currentTime + baslangic;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = tur;
  o.frequency.setValueAtTime(frekans, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(ses, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + sure);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + sure + 0.02);
}

export const efekt = {
  pop: () => { const f = 500 + Math.random() * 300; nota(f, 0, 0.12, 'triangle', 0.12); },
  dogru: () => { nota(660, 0, 0.14); nota(880, 0.1, 0.22); },
  yanlis: () => { nota(300, 0, 0.18, 'triangle', 0.12); nota(220, 0.12, 0.25, 'triangle', 0.12); },
  altin: () => [784, 988, 1175, 1568].forEach((f, i) => nota(f, i * 0.08, 0.3, 'sine', 0.14)),
  acil: () => { nota(220, 0, 0.12, 'square', 0.05); nota(440, 0.08, 0.15, 'triangle', 0.1); },
};
