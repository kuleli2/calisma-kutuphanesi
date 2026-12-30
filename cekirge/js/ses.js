// Taş sesi cihazda üretilir; ses dosyası indirilmez. 
import { kayit } from './kayit.js';
const m = { f: 215, s: .055, t: 2300, g: .5 }; // f tok ses, s sönme, t tıkırtı süzgeci, g tıkırtı gücü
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
  if (!c || !kayit.ayar.ses || c.state !== 'running' || document.hidden) return; const t = c.currentTime + .005;
  if (aldi) { vur({ ...m, f: m.f * 1.35 }, t, .2); vur(m, t + .075, .34); } else vur(m, t, .3);
}
// Saat uyarısı: iki kısa tık
export function saatSesi() { if (!c || !kayit.ayar.ses || c.state !== 'running') return; const t = c.currentTime; vur({ f: 620, s: .03, t: 3000, g: .3 }, t, .12); vur({ f: 620, s: .03, t: 3000, g: .3 }, t + .12, .12); }
// Sesli okuma: önce cihazda yüklü Türkçe ses, yoksa tarayıcının sunduğu Türkçe ses. Okunan yalnız oyunun kendi metnidir.
const sesler = () => (globalThis.speechSynthesis?.getVoices() || []).filter(v => /^tr\b/i.test(v.lang));
export const turkceSes = () => sesler().find(v => v.localService) || sesler()[0] || null;
export const sesVar = () => 'speechSynthesis' in globalThis;
export const sus = () => { if (sesVar()) speechSynthesis.cancel(); };
export function oku(metin, { zorla = false, bitince } = {}) { if (!sesVar() || !zorla && !(kayit.ayar.konus && turkceSes()?.localService)) return false; sus(); const u = new SpeechSynthesisUtterance(metin.replace(/[“”]/g, '')), v = turkceSes(); if (v) u.voice = v; u.lang = 'tr-TR'; u.rate = 1.08; u.pitch = 1.12; u.onend = u.onerror = () => bitince?.(); speechSynthesis.speak(u); return true; }
