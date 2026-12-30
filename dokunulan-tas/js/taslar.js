// Tornadan çıkmış taşlar: yarım profil verilir, ikizi aynalanır. Her takım kendi profilini getirebilir.
const NS = 'http://www.w3.org/2000/svg';
const ayna = p => { const y = p.map(([x, y]) => [100 - x, y]).reverse(); return 'M' + [...p, ...y].map(a => a.join(' ')).join('L') + 'Z'; };
const TABAN = [[24, 92], [24, 85], [29, 81], [31, 76]];
const SEKIL = {
  1: [ayna([...TABAN.map(([x, y]) => [x + 4, y]), [42, 66], [44, 54], [37, 51], [37, 47], [43, 45]]), 'M50 21a13.5 13.5 0 1 0 .01 0Z'],
  4: [ayna([...TABAN, [37, 68], [38, 42], [31, 37], [31, 18], [40, 18], [40, 25], [46, 25], [46, 18]])],
  3: [ayna([...TABAN, [42, 66], [44, 49], [35, 46], [35, 42], [42, 40]]), 'M50 13C40 21 34 28 36 36Q38 42 50 42Q62 42 64 36C65 31 62 26 58 21L51 31L47 28L54 17Z', 'M50 6a4.500 4.500 0 1 0 .01 0Z'],
  5: [ayna([...TABAN, [41, 66], [43, 46], [33, 43], [33, 39], [39, 37], [27, 19], [39, 26], [43, 14]]), 'M50 6a5 5 0 1 0 .01 0Z'],
  6: [ayna([...TABAN, [41, 66], [43, 46], [32, 43], [32, 39], [38, 37], [32, 21], [44, 18]]), 'M47 3H53V7H58V12H53V20H47V12H42V7H47Z'],
  2: ['M26 92V85L31 81Q31 70 41 61Q47 55 46 49Q37 55 31 56L24 52Q22 46 28 40Q35 30 38 23L36 12L45 19Q69 20 74 48Q76 66 70 81L75 85V92Z', 'M41 31a2.600 2.600 0 1 0 .01 0Z'],
};
// Hint takımı: fil ve araba kendi suretinde, ötekiler kısa ve tombul
const HINT = {
  ...SEKIL,
  1: [ayna([[27, 92], [27, 84], [36, 78], [36, 62], [42, 57]]), 'M50 34a13 13 0 1 0 .01 0Z'],
  3: ['M12 90V70Q8 60 10 50Q14 34 34 34H54Q58 22 72 23Q88 25 89 44Q90 62 84 74Q80 82 90 80L92 86Q78 94 75 82Q73 74 76 62Q70 64 66 62V90H54V72H28V90Z', 'M74 38a2.800 2.800 0 1 0 .01 0Z'],
  4: ['M20 66L26 32H74L80 66Z', 'M34 32V20H66V32Z', 'M30 60a15 15 0 1 0 .01 0Z', 'M70 60a15 15 0 1 0 .01 0Z'],
  5: [ayna([[25, 92], [25, 84], [33, 78], [38, 52], [30, 48], [30, 42], [39, 38]]), 'M50 18a12 12 0 1 0 .01 0Z'],
  6: [ayna([[22, 92], [22, 83], [30, 78], [35, 50], [25, 46], [25, 38], [34, 34], [30, 18], [41, 25], [45, 10]])],
};
// Suretsiz İslam takımı: şah büyük kubbe, vezir küçüğü, fil çift çıkıntı, at tek çıkıntı, kale yarık
const SOYUT = {
  1: ['M34 92V72Q34 56 50 50Q66 56 66 72V92Z'],
  2: ['M30 92V58Q30 36 50 34Q70 36 70 58V92Z', 'M33 54L16 38L24 28L44 40Z'],
  3: ['M28 92V58Q28 40 50 38Q72 40 72 58V92Z', 'M32 44V20Q40 14 45 22V42Z', 'M68 44V20Q60 14 55 22V42Z'],
  4: ['M24 92V28L36 20L50 42L64 20L76 28V92Z', 'M24 74H76V79H24Z'],
  5: ['M28 92V56Q28 34 50 30Q72 34 72 56V92Z', 'M42 32Q42 20 50 18Q58 20 58 32Z', 'M28 72H72V77H28Z'],
  6: ['M20 92V46Q20 18 50 13Q80 18 80 46V92Z', 'M40 18Q40 5 50 2Q60 5 60 18Z', 'M20 70H80V76H20Z', 'M34 60V44Q34 34 50 31Q66 34 66 44V60Z'],
};
// Staunton öncesi ince tornalı taşlar
const TORNA = {
  ...SEKIL,
  1: [ayna([[33, 92], [33, 86], [40, 82], [46, 70], [46, 62], [40, 60], [40, 56], [46, 54]]), 'M50 34a11 11 0 1 0 .01 0Z'],
  3: [ayna([[30, 92], [30, 86], [38, 82], [46, 66], [46, 56], [36, 54], [36, 50], [46, 48], [46, 42], [39, 40], [39, 37]]), 'M50 8Q35 22 38 36H62Q65 22 50 8Z', 'M44 24L56 18L57 22L45 28Z'],
  5: [ayna([[28, 92], [28, 86], [36, 82], [46, 66], [46, 54], [32, 52], [32, 48], [46, 46], [46, 38], [36, 36], [36, 32], [44, 30]]), 'M50 8a11 11 0 1 0 .01 0Z'],
  6: [ayna([[28, 92], [28, 86], [36, 82], [46, 66], [46, 54], [30, 52], [30, 48], [46, 46], [46, 40], [34, 38], [34, 34], [40, 32], [36, 16]]), 'M47 1H53V6H58V10H53V16H47V10H42V6H47Z'],
};
// Timur'un sefer takımı: fillerin yerinde deve
const DEVE = { ...HINT, 3: ['M14 90V66Q12 52 22 48Q28 30 38 46Q44 50 49 46Q58 28 66 48Q72 50 72 36Q72 22 80 20H92L94 28L84 31Q82 34 82 46Q82 62 74 66V90H64V68H26V90Z', 'M84 24a1.800 1.800 0 1 0 .01 0Z'] };
const TAKIM = { deve: DEVE, hint: HINT, soyut: SOYUT, torna: TORNA };
export function tasCiz(t, takim) {
  const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '-2 -4 104 104'); s.setAttribute('aria-hidden', 'true');
  const a = Math.abs(t); (TAKIM[takim] || SEKIL)[a].forEach((d, i) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); if (i && (a === 2 || (a === 3 && (takim === 'hint' || takim === 'deve')))) p.setAttribute('class', 'goz'); s.append(p); });
  return s;
}
