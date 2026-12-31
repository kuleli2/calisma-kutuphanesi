// Haftalık karne: pazartesiden pazara. Arşivdeki oyunlardan ve günün sorularından hesaplanır.
import { kayit, sakla, arsiv } from './kayit.js'; import { e, dugme, dinle } from './arac.js'; import { cozumle, TEMA } from './rapor.js'; import { gunAdi, gunFarki } from './gunluk.js';
export const haftaBasi = (t = Date.now()) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return gunAdi(d); };
export const oteHafta = (h, n) => { const [y, m, d] = h.split('-').map(Number); return gunAdi(new Date(y, m - 1, d + 7 * n)); };
// Pazar günü o haftanın, öteki günlerde bitmiş haftanın karnesi verilir
export const karneHaftasi = (t = Date.now()) => new Date(t).getDay() === 0 ? haftaBasi(t) : oteHafta(haftaBasi(t), -1);
const basamak = (x, l) => 5 - l.filter(y => x > y).length, ort = l => l.length ? l.reduce((a, b) => a + b, 0) / l.length : null;
export function hafta(h, oyunlar, log) {
  const icinde = g => { const f = gunFarki(h, g); return f >= 0 && f < 7; }, l = oyunlar.filter(r => icinde(gunAdi(r.t))), s = log.filter(x => icinde(x[0])), inc = l.filter(r => r.puan.length), c = inc.map(cozumle), tema = {};
  for (const x of c) for (const t of x.temalar) tema[t] = (tema[t] || 0) + 1; const puanli = l.filter(r => r.fark || !['Ece ile çalışma', 'Seviye oyunu'].includes(r.yer)), gun = new Set([...l.map(r => gunAdi(r.t)), ...s.map(x => x[0])]).size, soru = s.length * 5, dogru = s.reduce((a, x) => a + x[1], 0);
  const isabet = ort(c.map(x => x.isabet).filter(x => x !== null)), gaf = c.length ? c.reduce((a, x) => a + x.sayim.gaf, 0) / c.length : null, skor = puanli.length ? ort(puanli.map(r => r.sonuc)) : null;
  return { h, oyun: l.length, inc: inc.length, puanli: puanli.length, gun, soru, dogru, isabet: isabet === null ? null : Math.round(isabet), gaf, skor, elo: l.reduce((a, r) => a + r.fark, 0), tema,
    not: { Devam: gun ? Math.min(5, gun + (gun < 4 ? 1 : 0)) : 1, Dikkat: gaf === null ? null : basamak(gaf, [1, 2, 3.5, 5]), Taktik: soru ? 5 - [.8, .6, .45, .25].filter(y => dogru / soru < y).length : null, Sonuç: skor === null ? null : 5 - [.75, .55, .4, .2].filter(y => skor < y).length } };
}
const oran = (x, t) => (x.tema[t] || 0) / x.inc;
// Azalan ve süren hata konuları. Karşılaştırma için iki haftada da en az iki incelenmiş oyun gerekir.
export function degisim(bu, once) { const suren = Object.entries(bu.tema).filter(([t, n]) => TEMA[t] && n > 1).sort((a, b) => b[1] - a[1])[0]?.[0] || null, azalan = bu.inc > 1 && once.inc > 1 ? Object.keys(once.tema).filter(t => TEMA[t] && t !== suren && oran(once, t) >= .5 && oran(bu, t) <= oran(once, t) * .6).sort((a, b) => oran(once, b) - oran(bu, b) - oran(once, a) + oran(bu, a))[0] || null : null; return { suren, azalan }; }
export const hukmu = (bu, once) => !bu.oyun && !bu.soru ? 'karneBos' : !once.oyun && !once.soru ? 'karneIlk' : bu.isabet === null || once.isabet === null ? 'karneEksik' : bu.isabet - once.isabet >= 3 ? 'karneIyi' : once.isabet - bu.isabet >= 3 ? 'karneKotu' : 'karneAyni';
export const SUREN = t => `Hâlâ en çok takıldığın yer: ${TEMA[t].toLocaleLowerCase('tr')}.`, AZALAN = t => `Düzelttiğin bir yer var: ${TEMA[t].toLocaleLowerCase('tr')}. Fark ettim.`;
export const karneHazir = () => { const h = karneHaftasi(), ic = g => { const f = gunFarki(h, g); return f >= 0 && f < 7; }; return kayit.karne !== h && (arsiv.some(r => ic(gunAdi(r.t))) || kayit.gun.log.some(x => ic(x[0]))) ? h : null; };
const gunYaz = h => { const [y, m, d] = h.split('-').map(Number), a = new Date(y, m - 1, d), b = new Date(y, m - 1, d + 6), f = (x, oz) => x.toLocaleDateString('tr-TR', oz); return a.getMonth() === b.getMonth() ? `${a.getDate()}–${f(b, { day: 'numeric', month: 'long' })}` : `${f(a, { day: 'numeric', month: 'long' })} – ${f(b, { day: 'numeric', month: 'long' })}`; };
export function karneEkrani(O, h = karneHaftasi()) {
  if (h === karneHaftasi() && kayit.karne !== h) { kayit.karne = h; sakla(); }
  const bu = hafta(h, arsiv, kayit.gun.log), once = hafta(oteHafta(h, -1), arsiv, kayit.gun.log), d = degisim(bu, once), tur = hukmu(bu, once), ilkGun = [arsiv[0] && gunAdi(arsiv[0].t), kayit.gun.log[0]?.[0]].filter(Boolean).sort()[0], simdi = haftaBasi();
  const fark = (a, b, ek = '') => a === null || b === null || a === b ? '' : ` (geçen hafta ${b}${ek})`, sayi = x => x === null ? '–' : (Math.round(x * 10) / 10).toString().replace('.', ','), soz = [d.azalan && AZALAN(d.azalan), d.suren && SUREN(d.suren)].filter(Boolean).join(' ');
  O.koy('defter', e('header.bas', {}, e('h1', {}, 'Haftalık karne'), dugme('Deftere dön', () => O.git('defter'))), e('p.soluk', {}, `${gunYaz(h)}${h === simdi ? ', hafta sürüyor' : ''}`), O.ece(tur),
    (bu.oyun > 0 || bu.soru > 0) && [e('section', {}, e('table.karneNot', {}, e('tbody', {}, Object.entries(bu.not).map(([a, n]) => e('tr', {}, e('th', { scope: 'row' }, a), e('td', {}, { Devam: `${bu.gun} gün geldin`, Dikkat: bu.gaf === null ? 'İncelenmiş oyun yok' : `Oyun başına ${sayi(bu.gaf)} gaf`, Taktik: bu.soru ? `${bu.soru} soruda ${bu.dogru} doğru` : 'Soru çözmedin', Sonuç: bu.puanli ? `${bu.puanli} puanlı oyunda yüzde ${Math.round(bu.skor * 100)}` : 'Puanlı oyun yok' }[a]), e('td', { 'aria-label': n === null ? 'not yok' : `Not ${n}` }, n ?? '–')))))),
      e('section', {}, e('h2', {}, 'Bu hafta'), e('p', {}, bu.oyun ? `${bu.oyun} oyun${bu.isabet === null ? '' : `, ortalama isabet ${bu.isabet}${fark(bu.isabet, once.isabet)}`}. Elo’n ${bu.elo > 0 ? '+' : ''}${bu.elo}.` : 'Bu hafta oyun oynamadın.'), soz && [e(kayit.kus ? 'p' : 'p.balon', {}, soz), !kayit.kus && dinle(soz)], !soz && e('p.soluk', {}, bu.inc > 1 ? 'Tekrar eden bir hata konusu çıkmadı.' : 'Hata konularını söylemek için en az iki incelenmiş oyun gerekir.')),
      d.suren && e('section', {}, e('h2', {}, 'Haftanın ödevi'), O.odev(d.suren))],
    e('div.sira', {}, dugme('Önceki hafta', () => karneEkrani(O, oteHafta(h, -1)), '', { disabled: !ilkGun || gunFarki(h, ilkGun) >= 0 }), dugme('Sonraki hafta', () => karneEkrani(O, oteHafta(h, 1)), '', { disabled: h >= simdi })), e('p.soluk', {}, 'Notlar 5 üzerinden. Dikkat notu gaf sayısına bakar, güçlü rakiplere karşı düşmesi olağandır.'));
}
