/* Bağımsız SVG grafikleri. Tek eksen, en çok iki seri, üzerine gelince değer; tablo her sayfada ayrıca var. */
'use strict';
const GR_REN = ['var(--g1)', 'var(--g2)'];
function guzelUst(m) { if (m <= 0) return 1; const b = 10 ** Math.floor(Math.log10(m)); return [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map(x => x * b).find(x => x >= m * (1 - 1e-9)); }
const kisaPara = x => { const a = Math.abs(x); return a >= 1e9 ? sf(x / 1e9, 1) + ' mr' : a >= 1e6 ? sf(x / 1e6, 1) + ' mn' : a >= 1e3 ? sf(x / 1e3, 0) + ' bin' : sf(x, 0); };
/* s: {ad, d:[sayı|null], tur:'cizgi'|'cubuk'} */
function grafik({ et, s, bicim, eksen, ust, ozet, bugunIdx, ipucu }) {
  const G = 760, Y = 250, sol = 58, sag = 14, us = 12, alt = 30, n = et.length, hep = s.flatMap(x => x.d).filter(x => x != null), mx = ust || guzelUst(Math.max(0, ...hep)), mnh = Math.min(0, ...hep), mn = mnh < 0 ? -guzelUst(-mnh) : 0;
  const w = (G - sol - sag) / n, X = i => sol + w * (i + .5), YY = v => us + (Y - us - alt) * (1 - (v - mn) / (mx - mn)), cub = s.filter(x => x.tur === 'cubuk'), kb = Math.min(22, w * .72 / Math.max(1, cub.length));
  const ad = (mx - mn) / 4; let g = '';
  for (let i = 0; i < 5; i++) { const v = mn + ad * i, y = YY(v); g += `<path class="iz" d="M${sol} ${y}H${G - sag}"/><text x="${sol - 8}" y="${y + 4}" text-anchor="end">${(eksen || bicim)(v)}</text>`; }
  if (mn < 0) g += `<path class="sifir" d="M${sol} ${YY(0)}H${G - sag}"/>`;
  const adim = Math.max(1, Math.ceil(n / 12)); et.forEach((e, i) => { if (i % adim === 0) g += `<text x="${X(i)}" y="${Y - 9}" text-anchor="middle">${K(e)}</text>`; });
  if (bugunIdx >= 0) g += `<path class="simdi" d="M${X(bugunIdx)} ${us}V${Y - alt}"/>`;
  s.forEach((x, j) => {
    const r = GR_REN[j];
    if (x.tur === 'cubuk') { const c = cub.indexOf(x); x.d.forEach((v, i) => { if (!v) return; const y0 = YY(0), y1 = YY(v), h = Math.abs(y0 - y1), x0 = X(i) - kb * cub.length / 2 + c * kb + 1, q = Math.min(4, h, (kb - 2) / 2), b = kb - 2; g += v > 0 ? `<path fill="${r}" d="M${x0} ${y0}V${y1 + q}q0 ${-q} ${q} ${-q}h${b - 2 * q}q${q} 0 ${q} ${q}V${y0}z"/>` : `<rect fill="${r}" x="${x0}" y="${y0}" width="${b}" height="${h}"/>`; }); }
    else { let d = '', son = -1; x.d.forEach((v, i) => { if (v == null) return; d += (d ? 'L' : 'M') + X(i).toFixed(1) + ' ' + YY(v).toFixed(1); son = i; }); if (d) g += `<path d="${d}" fill="none" stroke="${r}" stroke-width="2" stroke-linejoin="round"/>${son >= 0 ? `<circle cx="${X(son)}" cy="${YY(x.d[son])}" r="4.5" fill="${r}" stroke="var(--yuz)" stroke-width="2"/>` : ''}`; }
  });
  et.forEach((e, i) => { g += `<rect class="tut" x="${sol + w * i}" y="${us}" width="${w}" height="${Y - us - alt}" data-ip="${K(`${ipucu ? ipucu(i) : e}\n` + s.map(x => `${x.ad}: ${x.d[i] == null ? '–' : bicim(x.d[i])}`).join('\n'))}"/>`; });
  return `<figure class="grafik">${s.length > 1 ? `<figcaption>${s.map((x, j) => `<span><i class="${x.tur}" style="background:${GR_REN[j]}"></i>${K(x.ad)}</span>`).join('')}</figcaption>` : ''}<svg viewBox="0 0 ${G} ${Y}" role="img" aria-label="${K(ozet)}">${g}</svg></figure>`;
}
document.addEventListener('pointermove', e => { const t = e.target.closest && e.target.closest('[data-ip]'), k = document.getElementById('ipucu'); if (!k) return; if (!t) { k.hidden = true; return; } k.textContent = t.dataset.ip; k.hidden = false; k.style.left = Math.min(e.clientX + 14, innerWidth - k.offsetWidth - 8) + 'px'; k.style.top = Math.max(8, e.clientY - k.offsetHeight - 10) + 'px'; });
