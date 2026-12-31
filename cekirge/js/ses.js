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
// Sesli okuma: cihazda yüklü Türkçe seslerin en temizi, yoksa tarayıcının sunduğu. Ayarlardan başka ses seçilebilir. Okunan yalnız oyunun kendi metnidir.
const deger = v => (v.localService ? 8 : 0) + (/natural|neural|premium|enhanced|gelişmiş|üst düzey/i.test(v.name) ? 4 : 0) + (/google|siri/i.test(v.name) ? 2 : 0) + (/yelda|emel|filiz|seda|female|kadın/i.test(v.name) ? 1 : /tolga|cem\b|ahmet|\bmale|erkek/i.test(v.name) ? -1 : 0);
export const sesler = () => (globalThis.speechSynthesis?.getVoices() || []).filter(v => /^tr\b/i.test(v.lang)).sort((a, b) => deger(b) - deger(a));
export const turkceSes = () => { const l = sesler(); return l.find(v => v.voiceURI === kayit.ayar.okuyan) || l[0] || null; };
export const sesVar = () => 'speechSynthesis' in globalThis;
export const sus = () => { if (sesVar()) speechSynthesis.cancel(); };
// Kendiliğinden okuma internetteki sesi ancak kullanıcı onu ayarlardan seçtiyse kullanır. Hız ve ton bozulmaz; oynanınca ses hışırdar.
export function oku(metin, { zorla = false, bitince } = {}) { const v = sesVar() ? turkceSes() : null; if (!sesVar() || !zorla && !(kayit.ayar.konus && v && (v.localService || v.voiceURI === kayit.ayar.okuyan))) return false; sus(); const u = new SpeechSynthesisUtterance(metin.replace(/[“”]/g, '').replace(/…/g, '.')); if (v) u.voice = v; u.lang = 'tr-TR'; u.onend = u.onerror = () => bitince?.(); speechSynthesis.speak(u); return true; }
