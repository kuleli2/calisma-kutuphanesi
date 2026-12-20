// Çalıştır: node lux/test/parse.test.mjs
import { parseCountdown, parse } from '../www/js/parse.js';
import { nextOccurrence, nextAlert, formatRule } from '../www/js/rules.js';

const NOW = new Date(2026, 11, 22, 14, 0, 0).getTime(); // Salı 22 Aralık 2026, 14:00
let fail = 0, pass = 0;
const D = (y, mo, d, h = 9, m = 0) => new Date(y, mo - 1, d, h, m).getTime();
function eq(name, got, exp) {
  const g = JSON.stringify(got), e = JSON.stringify(exp);
  if (g === e) pass++; else { fail++; console.log(`✗ ${name}\n   beklenen: ${e}\n   gelen:    ${g}`); }
}
const once = (s) => { const r = parse(s, NOW); return r.rule && r.rule.type === 'once' ? new Date(r.rule.at).toString().slice(0, 21) : r; };
const ds = (t) => new Date(t).toString().slice(0, 21);

// tek seferlik
eq('yarın 9da dişçi', once('Yarın 9\'da dişçi'), ds(D(2026, 12, 23, 9)));
eq('yarın 9da başlık', parse('Yarın 9\'da dişçi', NOW).title, 'Dişçi');
eq('10 dakika sonra', once('10 dakika sonra çayı kapat'), ds(NOW + 600000));
eq('yarım saat sonra', once('yarım saat sonra fırın'), ds(NOW + 1800000));
eq('bir buçuk saat sonra', once('bir buçuk saat sonra çık'), ds(NOW + 90 * 60000));
eq('saat 18:30 annemi ara', once('saat 18:30 annemi ara'), ds(D(2026, 12, 22, 18, 30)));
eq('başlık annemi ara', parse('Lux, saat 18:30 annemi ara', NOW).title, 'Annemi ara');
eq('akşam 7de', once('akşam 7\'de ilaç'), ds(D(2026, 12, 22, 19)));
eq('3te toplantı (öğleden sonra)', once('3\'te toplantı'), ds(D(2026, 12, 22, 15)));
eq('sabah 8de (geçti→yarın)', once('sabah 8\'de koşu'), ds(D(2026, 12, 23, 8)));
eq('cuma 10da', once('cuma 10\'da sunum'), ds(D(2026, 12, 25, 10)));
eq('cumaya', once('cumaya rapor'), ds(D(2026, 12, 25, 9)));
eq('haftaya salı', once('haftaya salı berber'), ds(D(2026, 12, 29, 9)));
eq('31 temmuzda', once('31 temmuzda MTV son gün'), ds(D(2027, 7, 31, 9)));
eq('5 mart 2027 14:30', once('5 mart 2027 14:30 doktor'), ds(D(2027, 3, 5, 14, 30)));
eq('öbür gün', once('öbür gün öğlen yemek'), ds(D(2026, 12, 24, 12)));
eq('saat dokuzda', once('yarın saat dokuzda'), ds(D(2026, 12, 23, 9)));
eq('3 buçukta', once('yarın 3 buçukta'), ds(D(2026, 12, 23, 15, 30)));
eq('gece 11de', once('gece 11\'de ilaç'), ds(D(2026, 12, 22, 23)));

// tekrar
eq('her gün 21:00', parse('her gün saat 21:00 ilaç', NOW).rule, { type: 'daily', h: 21, m: 0 });
eq('her sabah', parse('her sabah su iç', NOW).rule, { type: 'daily', h: 9, m: 0 });
eq('her pazar 18:30', parse('her pazar 18:30 annemi ara', NOW).rule, { type: 'weekly', days: [7], h: 18, m: 30 });
eq('her pazartesi ve perşembe', parse('her pazartesi ve perşembe 8de spor', NOW).rule.days, [1, 4]);
eq('hafta içi her gün', parse('hafta içi her gün 9:15 rapor', NOW).rule, { type: 'weekly', days: [1, 2, 3, 4, 5], h: 9, m: 15 });
eq('her ayın 5i', parse('her ayın 5\'i kira', NOW).rule.day, 5);
eq('her ayın 5i başlık', parse('her ayın 5\'i kira', NOW).title, 'Kira');
eq('her ayın son günü', parse('her ayın son günü fatura', NOW).rule.day, -1);
eq('her 2 saatte bir', parse('her 2 saatte bir su iç', NOW).rule.everyMin, 120);
eq('her yıl 31 temmuz', (({ type, month, day }) => ({ type, month, day }))(parse('her yıl 31 temmuz MTV', NOW).rule), { type: 'yearly', month: 7, day: 31 });

// diğer türler
eq('not', parse('Pasaport çekmecenin en altında', NOW).kind, 'note');
eq('sayaç', parse('çay için 5 dakika sayaç', NOW), { kind: 'timer', seconds: 300, title: 'Çay' });
eq('sayaç 2', parse('sayaç 25 dakika', NOW).seconds, 1500);
eq('liste', parse('market listeme süt ve ekmek ekle', NOW), { kind: 'list', list: 'Market', items: ['Süt', 'Ekmek'] });
eq('liste 2', parse('eczaneye vitamin ekle', NOW), { kind: 'list', list: 'Eczane', items: ['Vitamin'] });
eq('not al komutu', parse('not al kombi servisi salı gelecek', NOW), { kind: 'note', title: 'Kombi servisi salı gelecek' });
eq('lux not et', parse('Lux, not et: şifre kutusu mavi', NOW).kind, 'note');
eq('not modu', parse('yarın 9da dişçi', NOW, 'note').kind, 'note');

// geri sayım
eq('geri sayım yılbaşı', [parseCountdown('yılbaşına geri sayım', NOW).title, ds(parseCountdown('yılbaşına geri sayım', NOW).at)], ['Yılbaşı', ds(D(2027, 1, 1, 0, 0))]);
eq('geri sayım tatil', [parseCountdown('tatile kadar geri sayım 15 temmuz', NOW).title, ds(parseCountdown('tatile kadar geri sayım 15 temmuz', NOW).at)], ['Tatil', ds(D(2027, 7, 15, 0, 0))]);
eq('geri sayım saatli', ds(parseCountdown('düğün 12.06.2027 saat 14 geri sayım', NOW).at), ds(D(2027, 6, 12, 14, 0)));
eq('geri sayım tarihsiz', parseCountdown('geri sayım', NOW), null);
eq('aralığa', ds(parse('31 aralığa kadar ödeme', NOW, 'reminder').rule.at), ds(D(2026, 12, 31, 9, 0)));

// kurallar
eq('haftalık sonraki', ds(nextOccurrence({ type: 'weekly', days: [7], h: 18, m: 30 }, NOW)), ds(D(2026, 12, 27, 18, 30)));
eq('aylık 31 şubatta', ds(nextOccurrence({ type: 'monthly', day: 31, h: 10, m: 0, every: 1, anchor: '2027-2' }, D(2027, 2, 1))), ds(D(2027, 2, 28, 10)));
eq('yıllık 2 yılda bir', ds(nextOccurrence({ type: 'yearly', month: 3, day: 1, h: 9, m: 0, every: 2, anchor: 2026 }, NOW)), ds(D(2028, 3, 1, 9)));
eq('aralık penceresi', ds(nextOccurrence({ type: 'interval', start: D(2026, 12, 22, 9), everyMin: 120, fromH: 9, toH: 21 }, D(2026, 12, 22, 20, 30))), ds(D(2026, 12, 23, 9)));
const a = nextAlert({ type: 'yearly', month: 12, day: 31, h: 10, m: 0, every: 1, anchor: 2026 }, [0, 1440, 10080], NOW);
eq('uyarı: önce 7 gün önceki', [ds(a.t), a.off], [ds(D(2026, 12, 24, 10)), 10080]);
eq('biçim', formatRule({ type: 'weekly', days: [1, 2, 3, 4, 5], h: 9, m: 0 }), 'Hafta içi her gün 09:00');

console.log(`\n${pass} geçti, ${fail} kaldı`);
process.exit(fail ? 1 : 0);
