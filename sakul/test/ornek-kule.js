/* Uydurma deneme çizimi: 48 x 24 m baza (bodrum, zemin, 1. kat) üstünde iki kule (cm).
   uret('tek')  kuleler tek planda yan yana; uret('ayri') her kulenin kendi paftası var, kat sayıları farklı. */
module.exports = tur => {
  const o = [], P = (...a) => o.push(a.join('\n')); let ox = 0, oy = 0; const X = x => ((x + ox) * 100).toFixed(2), Y = y => ((y + oy) * 100).toFixed(2);
  const line = (l, a, b, c, d) => P(0, 'LINE', 8, l, 10, X(a), 20, Y(b), 11, X(c), 21, Y(d));
  const poly = (l, p) => { P(0, 'LWPOLYLINE', 8, l, 90, p.length, 70, 1); p.forEach(q => P(10, X(q[0]), 20, Y(q[1]))); };
  const kutu = (l, a, b, c, d) => poly(l, [[a, b], [c, b], [c, d], [a, d]]), yazi = (x, y, t, h = .25) => P(0, 'TEXT', 8, 'YAZI', 10, X(x), 20, Y(y), 40, h * 100, 1, t);
  const kolon = (l, a, b, c, d, r) => { for (let x = 0; x <= 48; x += 8) for (let y = 0; y <= 24; y += 8) { const u = Math.min(47.7, Math.max(.3, x)), v = Math.min(23.7, Math.max(.3, y)); if (u > a && u < c && v > b && v < d) kutu(l, u - r, v - r, u + r, v + r); } };
  // dış duvar halkası, pencereler, orta duvar
  const bina = (a, b, c, d, ad, pen = true) => { kutu('DUVAR', a, b, c, d); kutu('DUVAR', a + .25, b + .25, c - .25, d - .25); if (pen) for (let x = a + 2; x + 2 < c; x += 4) for (const y of [b, d - .25]) for (const e of [0, .125, .25]) line('PENCERE', x, y + e, x + 1.8, y + e);
    line('DUVAR', a + .25, (b + d) / 2, c - .25, (b + d) / 2); line('DUVAR', a + .25, (b + d) / 2 + .1, c - .25, (b + d) / 2 + .1); yazi((a + c) / 2, (3 * b + d) / 4, ad); yazi((a + c) / 2, (b + 3 * d) / 4, 'KORİDOR'); };
  const at = (x, y, t, f, b = 18) => { ox = x; oy = y; f(); yazi(b, -4, t, .5); };
  P(0, 'SECTION', 2, 'ENTITIES');
  const tam = (ad, pen) => () => { bina(0, 0, 48, 24, ad, pen); kolon('KOLON', -1, -1, 49, 25, .25); }, K1 = [0, 0, 16.3, 24], K2 = [31.7, 0, 48, 24], kule = k => () => { bina(...k, 'SALON'); kolon('KOLON', k[0] - .1, k[1] - .1, k[2] + .1, k[3] + .1, .25); };
  at(0, 0, 'BODRUM KAT PLANI', tam('OTOPARK', false)); at(70, 0, 'ZEMİN KAT PLANI', tam('LOBİ', true)); at(140, 0, '1. KAT PLANI', tam('AÇIK OFİS', true));
  if (tur === 'tek') at(210, 0, '2-6. KAT PLANI', () => { kule(K1)(); kule(K2)(); });
  else { at(210, 0, 'KULE 1 2-6. KAT PLANI', kule(K1), 2); at(280, 0, 'KULE 2 2-9. KAT PLANI', kule(K2), 34); }
  // kalıp planı: 60 cm kolon, 30 cm kiriş (çift çizgi), kiriş boyutu yazılı
  at(0, -60, 'ZEMİN KAT TAVANI KALIP PLANI', () => { kolon('ST_KOLON', -1, -1, 49, 25, .3); const X1 = [.3, 8, 16, 24, 32, 40, 47.7], Y1 = [.3, 8, 16, 23.7];
    Y1.forEach(y => { for (let i = 0; i < 6; i++) for (const s of [-.15, .15]) line('ST_KIRIS', X1[i] + .3, y + s, X1[i + 1] - .3, y + s); }); X1.forEach(x => { for (let i = 0; i < 3; i++) for (const s of [-.15, .15]) line('ST_KIRIS', x + s, Y1[i] + .3, x + s, Y1[i + 1] - .3); });
    yazi(4, 8.4, 'K101 30/70', .2); yazi(12, 8.4, 'K102 30/70', .2); yazi(4, 4, 'D101 d=18', .2); });
  const kot = [-4, 0, 5, 9.5, 12.8, 16.1, 19.4, 22.7, 26]; if (tur !== 'tek') kot.push(29.3, 32.6, 35.9); const ky = (x, z) => yazi(x, z, z ? (z > 0 ? '+' : '-') + Math.abs(z).toFixed(2) : '±0.00');
  at(70, -80, 'A-A KESİTİ', () => { kot.forEach(z => { line('DUVAR', 0, z, 48, z); ky(49, z); }); line('DUVAR', 0, -4, 0, kot[kot.length - 1]); line('DUVAR', 48, -4, 48, kot[kot.length - 1]); });
  at(140, -80, 'GÜNEY GÖRÜNÜŞÜ', () => { kot.filter(z => z >= 0).forEach(z => { line('DUVAR', 0, z, 48, z); ky(49, z); }); line('DUVAR', 0, 0, 0, kot[kot.length - 1]); kot.slice(1, -1).forEach(z => { for (let x = 2; x < 14; x += 4) kutu('PENCERE', x, z + .6, x + 1.8, z + 2.4); }); });
  P(0, 'ENDSEC', 0, 'EOF'); return o.join('\n') + '\n';
};
