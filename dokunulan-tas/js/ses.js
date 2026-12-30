// Taş sesi cihazda üretilir; ses dosyası indirilmez. Malzeme döneme göre değişir.
import { kayit } from './kayit.js';
// f: tok ses, s: sönme süresi, t: tıkırtı süzgeci, g: tıkırtı gücü
const BEZ = { f: 105, s: .07, t: 700, g: .25 }, AHSAP = { f: 215, s: .055, t: 2300, g: .5 }, DELIK = { f: 270, s: .035, t: 1500, g: .7 }, AGIR = { f: 165, s: .08, t: 1700, g: .5 };
const MALZEME = { hint: BEZ, iran: BEZ, abbasi: BEZ, bagdat: BEZ, konak: BEZ, endulus: BEZ, gemi: DELIK, dolap: DELIK, madrid: AGIR, divan: AGIR, opera: AGIR, petersburg: AGIR, ev: AGIR };
let c, gurultu;
function vur(m, an, guc) {
  const o = c.createOscillator(), a = c.createGain(), n = c.createBufferSource(), s = c.createBiquadFilter(), b = c.createGain(), f = m.f * (.96 + Math.random() * .08);
  o.frequency.setValueAtTime(f * 1.5, an); o.frequency.exponentialRampToValueAtTime(f, an + .02); a.gain.setValueAtTime(guc, an); a.gain.exponentialRampToValueAtTime(.0008, an + m.s * 2); o.connect(a).connect(c.destination); o.start(an); o.stop(an + m.s * 2 + .01);
  n.buffer = gurultu; s.type = 'bandpass'; s.frequency.value = m.t; s.Q.value = .8; b.gain.setValueAtTime(guc * m.g * 2, an); b.gain.exponentialRampToValueAtTime(.0008, an + m.s); n.connect(s).connect(b).connect(c.destination); n.start(an); n.stop(an + m.s + .01);
}
// Tarayıcı sesi ancak bir dokunuştan sonra açar
export function sesAc() {
  if (!kayit.ayar.ses) return; const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A) return;
  try { if (!c) { c = new A(); gurultu = c.createBuffer(1, c.sampleRate * .2, c.sampleRate); const d = gurultu.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (c.state !== 'running') c.resume().catch(() => {}); } catch { c = null; }
}
export function tasSesi(aldi) {
  if (!c || !kayit.ayar.ses || c.state !== 'running' || document.hidden) return; const m = MALZEME[document.documentElement.dataset.tema] || AHSAP, t = c.currentTime + .005;
  if (aldi) { vur({ ...m, f: m.f * 1.35 }, t, .2); vur(m, t + .075, .34); } else vur(m, t, .3);
}
