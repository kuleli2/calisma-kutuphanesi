import { Konum, nereden, nereye, yaz } from './kurallar.js'; import { Tahta, bekle, sakin } from './tahta.js'; import * as an from './anlati.js'; import { mac, izlet } from './mac.js'; import { kayit, oku, sakla, sifirla } from './kayit.js'; import { YOL } from './yol.js';
const $ = i => document.getElementById(i), kok = document.documentElement;
oku(); const tahta = new Tahta($('tahta')); let son = null;
const TAS = { saglam: 'Taş sağlam', yarim: 'Taş yarım', catlak: 'Taş çatlak', rakipte: 'Taş rakipte kaldı', yok: 'Taşsız geçtin' };

function durum(d) {
  const s = $('durum'); if (d === null) { son = null; s.textContent = ''; $('hamle').textContent = ''; return; }
  if (d.hamle) $('hamle').textContent = 'Son hamle ' + d.hamle; if (d.niyet) $('hamle').textContent = 'Uzandığı hamle ' + d.niyet;
  if ('dusunuyor' in d) kok.classList.toggle('dusunuyor', d.dusunuyor);
  if ('hak' in d) s.textContent = `Söz hakkı ${d.hak} · Güven ${d.guven}/3`; if ('fisilti' in d) s.textContent = `Sen oynuyorsun · Fısıltı ${d.fisilti}`;
}
const o = {
  anlat: an.anlat, sec: an.sec, satir: an.yazSatir, metniSil: an.metniSil,
  sahne: s => { $('sahne').innerHTML = s; }, // yalnız depodaki sabit çizimler
  diz: (f, ters, kural) => tahta.kur(new Konum(f, kural), ters),
  ders: async d => { an.yazSatir(d.soz); for (;;) { const k = new Konum(d.fen, d.kural); tahta.kur(k, false); an.dugmeSil(); const h = await tahta.iste(), y = yaz(h); await tahta.oyna(h); if (y === d.hedef) { await bekle(450); return; } an.yazSatir(d.yanlis); await bekle(700); } },
  // Direnip kaybedene oyunun kırıldığı an gösterilir. soz(oynanan, iyi) → [önce, sonra]
  kirilma: async (r, ters, soz) => { if (!r.kirilma) return; await o.izlet({ ...r.kirilma, hamleler: r.kirilma.once, ters, hizli: true }); const [a, b] = soz(o.adlandir(r.kirilma.oynanan), o.adlandir(r.kirilma.iyi)); await an.anlat(a); o.goster(r.kirilma.iyi); await an.anlat(b); o.goster(null); },
  suren: a => kayit.mac?.ad === a, mac: t => mac(tahta, t, durum),
  izlet: async t => { if (t.hizli || t.basla) { const k = new Konum(t.fen, t.kural), n = t.hizli ? t.hamleler.length : t.basla; for (const y of t.hamleler.slice(0, n)) k.oyna(k.bul(y)); tahta.kur(k, t.ters); son = k; for (const y of t.hamleler.slice(n)) { await bekle(t.ara); await tahta.oyna(k.bul(y)); } } else son = await izlet(tahta, t); },
  adlandir: y => { const h = son.bul(y); return h ? son.soyle(h) : y; },
  goster: y => { tahta.temiz(); if (y) { const h = son.bul(y); tahta.isaret('niyet', nereden(h), nereye(h)); } },
  tasVer: (no, t) => { kayit.taslar[no] = t; sakla(); an.yazSatir(TAS[t] + '.'); }, tavsiyeEkle: n => { kayit.tavsiye.push(n); sakla(); },
  bulKare: async (ad, yanlis) => { const kare = 'abcdefgh'.indexOf(ad[0]) + (ad[1] - 1) * 8; for (;;) { const k = await new Promise(r => { tahta.dokun = r; }); tahta.dokun = null; if (k === kare) { tahta.isaret('secili', k); await bekle(500); return; } an.yazSatir(yanlis); } },
  birTas: () => new Promise(r => { const b = tahta.konum.t; tahta.dokun = k => { if (b[k] <= 0 || b[k] === 6) return; tahta.dokun = null; tahta.isaret('secili', k); r(k); }; }),
  dagit: async tutulan => { for (const [k, d] of [...tahta.tas].sort(() => Math.random() - .5)) { if (Math.abs(tahta.konum.t[k]) === 6) continue; if (k === tutulan) { d.classList.add('ilk'); continue; } d.classList.add('ucan'); d.style.setProperty('--x', (Math.random() * 240 - 120) + '%'); if (!sakin()) await bekle(45); } await bekle(500); },
  bosalt: async () => { for (const d of tahta.tas.values()) d.classList.add('ucan'); await bekle(600); tahta.kur(null, false); },
  karart: async tema => { $('perde').classList.add('kapali'); await bekle(sakin() ? 50 : 900); kok.dataset.tema = tema; an.metniSil(); tahta.kur(null); $('sahne').replaceChildren(); setTimeout(() => $('perde').classList.remove('kapali'), 150); },
  uzat: async () => { $('tahta').classList.add('rihtim'); await bekle(sakin() ? 50 : 1800); },
};
async function yuru() {
  document.body.dataset.ekran = 'oyun';
  // Kaldırılmış bir adımda kalan kayıt, elindeki son taşın bölümünden sürer
  if (kayit.adim !== 'son' && !YOL.some(x => x.id === kayit.adim)) kayit.adim = YOL.findLast(x => kayit.taslar[x.no])?.id || 'ev';
  let i = kayit.adim === 'son' ? YOL.length : Math.max(0, YOL.findIndex(x => x.id === kayit.adim));
  for (; i < YOL.length; i++) {
    kayit.adim = YOL[i].id; sakla(); const a = YOL[i], m = await a.yukle(); $('tahta').classList.remove('rihtim'); durum(null);
    if (a.tur === 'gecis') { if (i && !tahta.konum && YOL[i - 1].tur === 'bolum') baslik((await YOL[i - 1].yukle()).bilgi); await m.gec(o); }
    else { an.metniSil(); baslik(m.bilgi); sakla(); await m.oyna(o); }
  }
  kayit.adim = 'son'; sakla(); durum(null); an.metniSil(); an.yazSatir('Deneme sürümü burada bitiyor. Aradaki bölümler sırayla ekleniyor.');
  const say = Object.values(kayit.taslar); an.yazSatir(`Yanındaki taşlar: ${say.filter(x => x === 'saglam').length} sağlam, ${say.filter(x => x === 'catlak').length} çatlak, ${say.filter(x => x === 'yarim').length} yarım.`);
  if (await an.sec(['Gemiyi yeniden oyna', 'Ana ekran']) === 0) { kayit.adim = 'gemi'; sakla(); return yuru(); } ana();
}
const yolda = () => !!kayit.mac || !['ev', 'son'].includes(kayit.adim);
function baslik(b) { tahta.takim = b.takim; kok.dataset.tema = b.tema; $('ad').textContent = b.ad; $('yer').textContent = b.yer + ', ' + b.yil; }
function ana() {
  document.body.dataset.ekran = 'ana'; kok.dataset.tema = 'ev'; const var_ = yolda();
  $('devam').hidden = !var_; $('basla').textContent = var_ ? 'Baştan başla' : 'Başla'; $('basla').className = var_ ? '' : 'ana'; $('kural').checked = kayit.ayar.dokunma; $('zorluk').value = kayit.ayar.zorluk;
}
$('devam').onclick = () => yuru(); $('basla').onclick = () => { if (yolda() && !$('eminim').open) { $('eminim').showModal(); return; } sifirla(); yuru(); };
$('evet').onclick = () => { $('eminim').close(); sifirla(); yuru(); }; $('hayir').onclick = () => $('eminim').close();
$('kural').onchange = e => { kayit.ayar.dokunma = e.target.checked; sakla(); }; $('zorluk').onchange = e => { kayit.ayar.zorluk = e.target.value; sakla(); }; $('geri').onclick = () => location.reload();
addEventListener('unhandledrejection', () => { an.metniSil(); an.yazSatir('Bir şey ters gitti. Oyun son hamlede kayıtlı.'); an.dugmeler([{ ad: 'Yeniden aç', ana: true, is: () => location.reload() }]); });
ana(); if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === '127.0.0.1')) navigator.serviceWorker.register('sw.js');
