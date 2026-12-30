// Portreler: tükenmez kalemle çizilmiş gibi. Ece'nin beş ifadesi var; rakipler birkaç özellikten kurulur.
const SAC = ['#23232b', '#5a3a28', '#b5652f', '#9a9da3'], TEN = ['#f3d3bd', '#d9a883', '#8a5a3f'], UST = ['#2f4a7a', '#6d7f3f', '#c79a2b', '#8c3b3b', '#7a4e86', '#3d6b70', '#e6e8ec'];
const C = '#1c2850';
const cizgi = (d, w = 2, f = 'none') => `<path d="${d}" fill="${f}" stroke="${C}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const IF = {
  ciddi: { kas: 'M41 47Q48 45 55 47M65 47Q72 45 79 47', goz: [2.6, 0], agiz: 'M54 80H66' },
  imali: { kas: 'M41 49Q48 48 55 50M65 45Q72 39 80 44', goz: [2.6, 1], agiz: 'M53 80Q61 82 68 76' },
  bikkin: { kas: 'M41 48H55M65 48H79', goz: [2.4, 2], agiz: 'M54 81Q60 78 66 81' },
  saskin: { kas: 'M41 42Q48 37 55 42M65 42Q72 37 79 42', goz: [3.2, 0], agiz: 'M57 80a3.4 4 0 1 0 6.8 0a3.4 4 0 1 0 -6.8 0' },
  gulen: { kas: 'M41 46Q48 42 55 46M65 46Q72 42 79 46', goz: [0, 0], agiz: 'M51 77Q60 86 69 77Q60 79 51 77Z' },
};
function ece(ifade, { cerceve, atki } = {}) {
  const f = IF[ifade] || IF.ciddi, [gr, kapak] = f.goz, cc = cerceve ? '#b3261e' : C;
  const goz = x => gr ? `<circle cx="${x + (ifade === 'imali' ? 2 : 0)}" cy="${61 + (kapak ? 1 : 0)}" r="${gr}" fill="${C}"/>` + (kapak ? `<path d="M${x - 9} 60Q${x} ${kapak > 1 ? 58 : 55} ${x + 9} 60L${x + 8} 53Q${x} 49 ${x - 8} 53Z" fill="${TEN[0]}"/>` + cizgi(`M${x - 7} ${kapak > 1 ? 59.5 : 58.5}H${x + 7}`, 1.8) : '') : cizgi(`M${x - 5} 62Q${x} 57 ${x + 5} 62`, 2.2);
  return `<path d="M30 60Q26 24 60 23Q94 24 90 60Q92 78 84 88H36Q28 78 30 60Z" fill="#4a2f25"/>
<path d="M46 20Q44 6 60 6Q77 6 75 20Q74 29 60 29Q47 29 46 20Z" fill="#4a2f25"/>${cizgi('M50 16Q58 9 69 15M52 23Q62 27 71 20M55 12Q64 18 60 25', 1.4)}
<path d="M31 6L88 25" stroke="#e0a526" stroke-width="4.5"/><path d="M31 6L35 7.4" stroke="#d98080" stroke-width="4.5"/><path d="M88 25L94 27" stroke="${C}" stroke-width="1.6"/>
<path d="M14 121Q16 96 47 91H73Q104 96 106 121Z" fill="#46618f" stroke="${C}" stroke-width="2"/><path d="M50 84V94Q60 103 70 94V84Z" fill="${TEN[0]}"/>${cizgi('M50 92Q60 104 70 92', 1.6)}
${atki ? `<path d="M40 88Q60 104 80 88L84 98Q60 113 36 98Z" fill="#b3261e" stroke="${C}" stroke-width="1.8"/><path d="M68 100L80 97L84 120H71Z" fill="#b3261e" stroke="${C}" stroke-width="1.8"/>${cizgi('M48 93L46 103M60 97V108M72 93L75 103M70 110L83 107', 1.2)}` : cizgi('M47 93Q46 104 52 112M73 93Q74 104 68 112', 1.6)}
<path d="M37 54Q36 88 60 92Q84 88 83 54Q82 32 60 31Q38 32 37 54Z" fill="${TEN[0]}" stroke="${C}" stroke-width="2"/>
<path d="M35 60Q30 28 60 26Q91 28 85 60Q83 47 73 38Q60 49 41 46Q37 51 35 60Z" fill="#4a2f25"/>${cizgi('M73 38Q66 33 58 32M41 46Q47 36 57 34M85 60Q90 66 87 76M35 60Q31 68 34 77', 1.5)}
<g fill="#fff" fill-opacity=".55" stroke="${cc}" stroke-width="2.2"><circle cx="48" cy="61" r="10.5"/><circle cx="72" cy="61" r="10.5"/></g><path d="M58.5 60Q60 57.5 61.5 60M37.5 60L34 58M82.5 60L86 58" fill="none" stroke="${cc}" stroke-width="2.2"/>${cerceve ? '' : '<path d="M33 55.500L38.5 57V63L33 61Z" fill="#e8e3d2" stroke="#1c2850" stroke-width=".80"/>'}
${goz(48)}${goz(72)}${cizgi(f.kas, 2.4)}${cizgi('M60 66Q57 72 61 72.5', 1.6)}${cizgi(f.agiz, 2.2, ifade === 'gulen' ? '#fff' : ifade === 'saskin' ? '#7d3a3a' : 'none')}
<g fill="#c98d6d"><circle cx="43" cy="75" r=".90"/><circle cx="47" cy="76.5" r=".90"/><circle cx="73" cy="76" r=".90"/><circle cx="77" cy="74.5" r=".90"/></g>`;
}
function kisi([sac, sr, tn, gozluk, sakal, ust], tohum) {
  const S = SAC[sr], T = TEN[tn], n = [...tohum].reduce((a, c) => a + c.charCodeAt(0), 0), en = n % 3, arka = { uzun: `<path d="M30 58Q26 24 60 23Q94 24 90 58L94 98H26Z" fill="${S}"/>`, topuz: `<circle cx="60" cy="21" r="12" fill="${S}"/>`, at: `<path d="M80 34Q106 40 97 82Q90 74 88 58Z" fill="${S}"/>` }[sac] || '';
  const on = { kel: '', kisa: `<path d="M36 52Q32 27 60 26Q88 27 84 52Q80 42 74 40Q60 44 45 40Q39 43 36 52Z" fill="${S}"/>`, yan: `<path d="M36 54Q31 25 62 25Q90 28 84 54Q82 42 77 39Q58 41 46 33Q42 43 36 54Z" fill="${S}"/>`, uzun: `<path d="M35 64Q31 26 60 26Q89 26 85 64Q82 44 60 36Q39 44 35 64Z" fill="${S}"/>`, topuz: `<path d="M36 54Q33 27 60 27Q87 27 84 54Q78 40 60 38Q42 40 36 54Z" fill="${S}"/>`, at: `<path d="M36 55Q32 26 60 26Q88 26 84 55Q80 43 70 37Q52 47 40 44Q37 49 36 55Z" fill="${S}"/>` }[sac];
  const y = 58 + en;
  return `${arka}<path d="M16 121Q18 97 46 92H74Q102 97 104 121Z" fill="${UST[ust]}" stroke="${C}" stroke-width="2"/><path d="M50 84V94Q60 102 70 94V84Z" fill="${T}"/>${ust === 6 ? cizgi('M50 92L60 106L70 92', 1.6) : cizgi('M49 92Q60 103 71 92', 1.6)}
<path d="M37 52Q${35 + en} 86 60 91Q${85 - en} 86 83 52Q82 31 60 30Q38 31 37 52Z" fill="${T}" stroke="${C}" stroke-width="2"/>
${sakal === 'sakal' ? `<path d="M37 60Q38 90 60 93Q82 90 83 60Q80 74 72 73Q60 69 48 73Q40 74 37 60Z" fill="${S}"/>` : ''}${on}${sac === 'kel' ? cizgi('M37 56Q35 50 38 45M83 56Q85 50 82 45', 5).replaceAll(C, S) + cizgi('M50 35Q56 33 60 34', 1.2) : ''}
<circle cx="49" cy="${y}" r="2.5" fill="${C}"/><circle cx="71" cy="${y}" r="2.5" fill="${C}"/>${cizgi(['M43 50Q49 47 55 50M65 50Q71 47 77 50', 'M43 51L55 49M65 49L77 51', 'M43 49Q49 46 55 50M65 50Q71 46 77 49'][n % 3], 2.4)}${cizgi('M60 62Q56 70 61 70.5', 1.6)}
${gozluk ? `<g fill="#fff" fill-opacity=".40" stroke="${C}" stroke-width="1.8"><rect x="40" y="${y - 7}" width="17" height="14" rx="4"/><rect x="63" y="${y - 7}" width="17" height="14" rx="4"/></g>${cizgi(`M57 ${y - 1}H63`, 1.8)}` : ''}
${sakal === 'biyik' ? `<path d="M46 77Q53 70 60 74Q67 70 74 77Q67 78 60 76.500Q53 78 46 77Z" fill="${S}"/>` : ''}${cizgi(['M53 80H67', 'M53 79Q60 83 67 79', 'M54 80Q62 82 67 78'][(n >> 1) % 3], 2)}`;
}
// Beyaz tişört, kırmızı yazı
export function tisort(no) {
  const s = document.createElement('div'); s.className = 'tisort'; s.setAttribute('role', 'img'); s.setAttribute('aria-label', `Tişört: Benim Elom ${+no}`);
  s.innerHTML = `<svg viewBox="0 0 120 112" aria-hidden="true"><path d="M42 8Q60 22 78 8L99 16L117 42L99 55L93 47V106H27V47L21 55L3 42L21 16Z" fill="#fff" stroke="${C}" stroke-width="2.4" stroke-linejoin="round"/><path d="M42 8Q60 30 78 8" fill="none" stroke="${C}" stroke-width="1.8"/><path d="M93 47V34M27 47V34M34 99Q38 84 33 74M87 98Q84 88 88 78" fill="none" stroke="#b9c3d4" stroke-width="1.6" stroke-linecap="round"/><text x="60" y="46" class="tyazi">BENİM ELOM</text><text x="60" y="80" class="tno">${+no}</text></svg>`; return s;
}
const BOS = `<path d="M34 118V52Q34 40 46 40H78Q90 40 90 52V118" fill="none" stroke="${C}" stroke-width="3"/><path d="M34 60H90M34 76H90" stroke="${C}" stroke-width="2.4"/><path d="M26 92H98L102 104H22Z" fill="#c9b79a" stroke="${C}" stroke-width="2.4" stroke-linejoin="round"/><path d="M32 86Q60 80 92 86L94 93H30Z" fill="#46618f" stroke="${C}" stroke-width="2" stroke-linejoin="round"/>`;
export function yuz(kim, ifade = 'ciddi', ek = {}) {
  const s = document.createElement('div'); s.className = 'yuz';
  const ic = kim === 'bos' ? BOS : kim === 'ece' ? ece(ifade, ek) : kisi(kim.yuz, kim.id);
  s.innerHTML = `<svg viewBox="0 0 120 120" aria-hidden="true">${ic}</svg>`; return s; // yalnız bu dosyadaki sabitlerden kurulur
}
