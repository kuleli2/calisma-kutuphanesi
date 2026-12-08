// Listem logosu: siyah zemin üzerinde iki ton gri alışveriş filesi (taslak "K").
// Tek kaynak burası; scripts/ikonlar.mjs bütün boyutları bundan üretir.
const BODY = 'M184 206 C108 290 132 414 256 418 C380 414 404 290 328 206 Z';
const LIGHT = '#d4d8dc', DARK = '#7d848b';

/**
 * @param {{rounded?: boolean, scale?: number}} o
 *   rounded: köşeleri yuvarlat (masaüstü/tarayıcı); false = tam kare (telefon kendi maskesini uygular)
 *   scale: filenin boyutu (maskable ikonlarda güvenli alan için küçültülür)
 */
export function logoSvg({ rounded = true, scale = 1 } = {}) {
  const lw = 28, sp = 78;
  let mesh = '';
  for (let x = -520; x <= 1040; x += sp) mesh += `<path d="M${x} 0L${x + 512} 512M${x} 0L${x - 512} 512"/>`;
  const rx = rounded ? 114 : 0;
  const t = `translate(256 ${256 + 18 * scale}) scale(${scale}) translate(-256 -256)`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<defs><linearGradient id="bg" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#22272c"/><stop offset="1" stop-color="#0d0f11"/></linearGradient>
<clipPath id="cl"><path d="${BODY}"/></clipPath></defs>
<rect width="512" height="512" rx="${rx}" fill="url(#bg)"/>
<g transform="${t}" fill="none" stroke="${LIGHT}" stroke-linecap="round" stroke-linejoin="round">
<path d="M190 206 C178 90 250 84 262 150" stroke-width="${lw * 1.15}"/>
<path d="M322 206 C334 90 262 84 250 150" stroke-width="${lw * 1.15}"/>
<g clip-path="url(#cl)" stroke="${DARK}" stroke-width="${lw * 0.42}">${mesh}</g>
<path d="${BODY}" stroke-width="${lw}"/>
<path d="M176 206 H336" stroke-width="${lw * 1.3}"/>
</g></svg>`;
}
