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
export function tasCiz(t) {
  const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '-2 -4 104 104'); s.setAttribute('aria-hidden', 'true');
  const a = Math.abs(t); SEKIL[a].forEach((d, i) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); if (a === 2 && i) p.setAttribute('class', 'goz'); s.append(p); });
  return s;
}
