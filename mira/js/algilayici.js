// Telefonun eğim algılayıcısı. Son bir saniyenin okumaları tutulur. Algılayıcı yoksa null, izin yoksa {izin: false} döner.
// Bazı tarayıcılar izni yalnız bir dokunuşun ardından sorar.
export async function egimAc(ver) {
  if (!('DeviceOrientationEvent' in window)) return null;
  if (typeof DeviceOrientationEvent.requestPermission === 'function') { try { if (await DeviceOrientationEvent.requestPermission() !== 'granted') return { izin: false }; } catch { return { izin: false }; } }
  const son = []; const al = o => { if (o.beta == null || o.gamma == null) return; const t = performance.now(); son.push({ t, b: o.beta, g: o.gamma }); while (son.length && son[0].t < t - 1000) son.shift(); ver?.(o.beta, o.gamma); };
  addEventListener('deviceorientation', al); return { izin: true, son, var: () => son.length > 0 && performance.now() - son.at(-1).t < 1500, kapat: () => removeEventListener('deviceorientation', al) };
}
// Dokunuşun sarsıntısı girmesin diye dokunmadan hemen önceki okumaların ortalaması; oynama da döner.
export function sakin(son, f, t = performance.now()) { let l = son.filter(x => x.t < t - 80 && x.t > t - 800); if (l.length < 3) l = son.slice(-10); const v = l.map(f), o = v.reduce((a, b) => a + b, 0) / v.length; return v.length ? { o, oynama: Math.sqrt(v.reduce((a, b) => a + (b - o) ** 2, 0) / v.length) } : null; }
// Telefonun kendi eksenlerinde yukarı yön
export const yukari = (b, g) => { const r = Math.PI / 180; return [-Math.cos(b * r) * Math.sin(g * r), Math.sin(b * r), Math.cos(b * r) * Math.cos(g * r)]; };
export function egim([x, y, z]) { const d = 180 / Math.PI; if (Math.abs(z) > .75) return { yatay: true, x: Math.asin(x) * d, y: Math.asin(y) * d, top: Math.acos(Math.min(1, Math.abs(z))) * d }; const a = Math.atan2(x, y) * d, k = Math.round(a / 90) * 90; return { yatay: false, a: a - k, k }; }
