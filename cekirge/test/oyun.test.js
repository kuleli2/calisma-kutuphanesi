import test from 'node:test'; import assert from 'node:assert/strict'; import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { Konum, yaz } from '../js/kurallar.js'; import { bak } from '../js/isci.js'; import { neden, takas, kareEk } from '../js/neden.js'; import { basamak, anlik, glicko, performans, hedefBul, kalitePuani, kazanma, basamakla } from '../js/seviye.js';
import { eslesme, baslat, turBitir, cetvel, benimMac, TURNUVALAR, kademeAcik, giderToplam, BASAMAK } from '../js/turnuva.js'; import { RAKIPLER } from '../js/rakipler.js'; import { temizle, para, kayit, yedekten, ESYA, oku, sakla, oyunlar, oyunAc, sonOyun, yeniOyun, oyunSil, dolu, YER, arsiv, arsivle, yedek, ARSIV_SINIR } from '../js/kayit.js';
import { SOZ, soz } from '../js/ece.js'; import { TEMA, cozumle, beyazca, duzelt } from '../js/rapor.js'; import { ACILISLAR, acilisAdi, kitapHamlesi } from '../js/acilis.js'; import { ders, DERSLER } from '../js/ders.js'; import { farkSoz } from '../js/grafik.js'; import { yanMasalar } from '../js/gezinti.js'; import { ornekAcilis } from '../js/acilis.js'; import { dizi } from '../js/incele.js'; import { Uci } from '../js/uci.js'; import { SAHNE, KUSLUK } from '../js/hikaye.js';
import { parcala, sesAdi } from '../js/ecesesi.js'; import { KAYIT } from '../js/seslist.js'; import { metinler } from '../araclar/ses-metin.mjs';
const kur = s => { const k = new Konum(); for (const y of s.split(' ')) k.oyna(k.bul(y)); return k; };
const say = (k, d) => d ? k.hamleler().reduce((a, h) => { k.oyna(h); a += say(k, d - 1); k.geri(); return a; }, 0) : 1;
test('kurallar: hamle sayımı', () => { assert.equal(say(new Konum(), 3), 8902); assert.equal(say(new Konum('r3k2r/p1ppqpb1/bn2pnp1/3PN2/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1'.replace('3PN2/', '3PN3/')), 2), 2039); });
const acikla = (s, y) => { const k = kur(s), o = bak(k), h = k.bul(y); k.oyna(h); const n = bak(k), c = n.iyi ? k.bul(n.iyi) : 0; k.geri(); return neden(k, { h, iyi: k.bul(o.iyi), c, en: o.puan, p: -n.puan }); };
test('hatanın adı doğru konuyor', () => {
  assert.equal(acikla('e2e4 e7e5 f1c4 b8c6 d1h5', 'g8f6').tema, 'mat-yedin'); assert.match(acikla('e2e4 e7e5 f1c4 b8c6 d1h5', 'g8f6').metin, /tek hamlede/);
  assert.equal(acikla('e2e4 e7e5 f1c4 b8c6 d1h5 g8f6', 'd2d3').tema, 'mat-kacti'); assert.equal(acikla('e2e4 e7e5 g1f3 b8c6 f1c4 h7h6', 'f3e5').tema, 'asili'); assert.equal(acikla('e2e4 e7e5 g1f3 b8c6 f1b5 a7a6', 'd2d3').tema, 'asili');
  assert.equal(takas(kur('e2e4 d7d5'), 35), 0); assert.equal(kareEk(28, 'de'), 'e4’te'); assert.equal(kareEk(45, 'e'), 'f6’ya');
});
test('doğru vezir fedası gaf sayılmaz', () => {
  const l = ders('thomas').hamleler, ham = []; for (let i = 0; i <= l.length; i++) { const k = new Konum(); l.slice(0, i).forEach(y => k.oyna(k.bul(y))); ham.push(i < 18 ? { puan: 0, iyi: '' } : bak(k, { dugum: 40000, sure: 5000 })); }
  const t = duzelt(ham, l), c = cozumle({ hamleler: l, puan: beyazca(t), iyi: t.map(x => x.iyi), ben: 1 }), f = c.h[20]; assert.equal(f.y, 'h5h7'); assert.ok(f.kayip < 9, 'kayıp ' + f.kayip); assert.equal(c.sayim.gaf, 0);
});
test('seviye hesapları tutarlı', () => {
  assert.ok(basamak(300) < basamak(900) && basamak(900) < basamak(1600)); assert.ok(kalitePuani(3.5) > kalitePuani(8)); assert.ok(anlik(Array(60).fill(1), 2300) === 2300, 'güçlü oyuncu ölçek tavanına çekilmez'); assert.ok(kazanma(0) === 50);
  const g = glicko(1500, 200, [{ puan: 1400, sapma: 30, sonuc: 1 }, { puan: 1550, sapma: 100, sonuc: 0 }, { puan: 1700, sapma: 300, sonuc: 0 }]); assert.equal(g.puan, 1464); assert.ok(Math.abs(g.sapma - 151.4) < .2, 'Glickman’ın kendi örneği'); // glicko.net belgesindeki sonuç
  let o = { puan: 800, sapma: 220 }; for (let i = 0; i < 40; i++) o = glicko(o.puan, o.sapma, [{ puan: o.puan, sonuc: i % 2 }]); assert.ok(Math.abs(o.puan - 800) < 90 && o.sapma < 80); assert.ok(glicko(800, 50, [{ puan: 800, sonuc: 1 }]).puan - 800 < 12);
  assert.equal(performans([1000, 1200], 1), 1100); assert.equal(performans([1000], 1), 1800); assert.equal(hedefBul(836), 1000); assert.equal(hedefBul(960), 1200);
  assert.equal(anlik([], 700), 700); assert.ok(Math.abs(anlik([40], 700) - 700) < 80, 'tek hamle puanı uçurmaz');
  const k = kur('e2e4 e7e5'); for (let i = 0; i < 8; i++) { const r = basamakla(k, i, { sure: 200 }); assert.ok(k.hamleler().includes(r.hamle)); }
});
test('turnuva: herkes herkesle bir kez, cetvel tamam', () => {
  for (const n of [4, 6, 8]) { const g = new Set(); for (const t of eslesme(n)) { assert.equal(new Set(t.flat()).size, n); for (const [a, b] of t) g.add([a, b].sort().join()); } assert.equal(g.size, n * (n - 1) / 2); const b = eslesme(n).flat().filter(c => c[0] === 0).length; assert.ok(Math.abs(b * 2 - n + 1) <= 3, 'renk dengesi ' + b); }
  for (const x of TURNUVALAR) for (const p of [300, 900, 1900]) { const t = baslat(x.id, p); assert.equal(t.oyuncular.length, x.n); assert.equal(new Set(t.oyuncular.map(o => o.id)).size, x.n); while (!t.bitti) { if (x.id === 'reykjavik' && t.tur === x.n - 2) assert.equal(benimMac(t).rakip.id, 'koray'); assert.ok(benimMac(t).rakip.puan >= BASAMAK[x.kademe].bant[0] - 50); turBitir(t, 1); } const c = cetvel(t); assert.equal(c[0].i, 0); assert.equal(c.reduce((a, o) => a + o.p, 0), x.n * (x.n - 1) / 2); }
  assert.ok(!kademeAcik(1, 900, [0])); assert.ok(!kademeAcik(1, 400, [2])); assert.ok(kademeAcik(1, 600, [1])); assert.equal(giderToplam(TURNUVALAR[0]), 0, 'parasız kalan hep oynayabilir');
});
test('kayıt: bozuk ve kötü niyetli veri ayıklanır, sağlam veri aynen döner', () => {
  for (const v of [null, 5, 'x', [], { puan: 'a', para: -5, mac: { tur: 'ece', hamleler: ['<img>'] }, esya: ['__proto__', 'constructor'], istat: { '<b>': 1 }, turnuva: { id: 'cay' }, raporlar: [{}], hatalar: [{ fen: '<script>' }] }]) { const t = temizle(v); assert.ok(t.para >= 0 && t.puan >= 100); assert.equal(t.mac, null); assert.equal(t.turnuva, null); assert.deepEqual([t.esya, t.raporlar, t.hatalar], [[], [], []]); assert.deepEqual(t.istat, {}); }
  const v = temizle({ basladi: true, puan: 900, esya: ['ceviz'], tahta: 'ceviz', turnuva: { ...baslat('ankara', 900), dosya: true, cay: false }, mac: { tur: 'turnuva', ben: -1, hamleler: ['e2e4'], guc: 900, sure: [1000, 2000], ek: 5000, geri: 0, ipucu: 0, kayip: [1.5] } }); assert.ok(v.turnuva.dosya && v.mac); assert.deepEqual(temizle(JSON.parse(JSON.stringify(v))), v); assert.equal(yedekten({ surum: 2 }), false);
  kayit.para = 5; assert.equal(para(-10, 'deneme'), -5); assert.equal(kayit.para, 0);
});
test('üç ayrı oyun: yeni oyun eskisini bozmaz, silinen gider, eski kayıt okunur', () => {
  const D = {}; globalThis.localStorage = { getItem: a => D[a] ?? null, setItem: (a, v) => { D[a] = String(v); }, removeItem: a => { delete D[a]; } };
  D['cekirge-1'] = JSON.stringify({ surum: 1, basladi: true, puan: 914, ayar: { ses: false } }); assert.equal(oku().puan, 914, 'önceki sürümün kaydı');
  yeniOyun(2); assert.deepEqual([kayit.basladi, kayit.puan, kayit.ayar.ses], [false, 600, false]); assert.equal(sonOyun().puan, 914, 'boş bırakılan yeni oyun açılmaz');
  yeniOyun(2); kayit.basladi = true; kayit.puan = 500; sakla(); assert.equal(oku().puan, 500); assert.equal(JSON.parse(D['cekirge-1']).puan, 914); oyunAc(1); assert.equal(kayit.puan, 914); assert.equal(oku().puan, 914);
  assert.ok(yedekten({ surum: 1, basladi: true, puan: 1500 }, 3)); assert.equal(kayit.puan, 1500); assert.ok(!yedekten({ surum: 1 }, 2)); assert.deepEqual(oyunlar().map(x => x.k.puan), [914, 500, 1500]); assert.equal(oyunlar().length, YER);
  oyunSil(2); assert.deepEqual(oyunlar().map(x => dolu(x.k)), [true, false, true]); oyunSil(3); assert.equal(sonOyun().puan, 914); yeniOyun(1); assert.ok(!dolu(oku())); D['cekirge-1'] = '{bozuk'; D['cekirge-secili'] = '99'; assert.ok(!dolu(oku()));
  delete globalThis.localStorage;
});
test('arşiv: eski raporlar taşınır, oyunlar karışmaz, yedekle gider gelir, bozuk satır atılır', () => {
  const D = {}; let sinir = 1e9; globalThis.localStorage = { getItem: a => D[a] ?? null, setItem: (a, v) => { const o = Object.entries(D).reduce((n, [x, y]) => n + (x === a ? 0 : y.length), 0); if (o + String(v).length > sinir) throw new Error('dolu'); D[a] = String(v); }, removeItem: a => { delete D[a]; } };
  const r = (t, ek) => ({ t, ben: 1, rakip: 'Defne', rakipPuan: 900, yer: 'Puanlı oyun', sonuc: 1, neden: 'mat', hamleler: ['e2e4', 'e7e5'], puan: [20, 30, 25], iyi: ['e2e4', '', 'g1f3'], fark: 8, isabet: null, ...ek });
  D['cekirge-1'] = JSON.stringify({ surum: 1, basladi: true, puan: 800, raporlar: [r(1), r(2)] }); oku(); assert.deepEqual(arsiv, [r(1), r(2)]); assert.equal(JSON.parse(D['cekirge-1']).raporlar.length, 0); oku(); assert.deepEqual(arsiv, [r(1), r(2)], 'ikinci açılışta aynı');
  arsivle(r(3, { puan: [], iyi: [] })); const y = JSON.parse(JSON.stringify(yedek())); yeniOyun(2); assert.equal(arsiv.length, 0); kayit.basladi = true; arsivle(r(9)); oyunAc(1); assert.deepEqual(arsiv.map(x => x.t), [1, 2, 3]); assert.deepEqual(arsiv[2].puan, []);
  assert.ok(yedekten(y, 3)); assert.deepEqual(arsiv.map(x => x.t), [1, 2, 3]); oyunSil(3); assert.equal(D['cekirge-1-3-arsiv'], undefined);
  D['cekirge-1-arsiv'] = JSON.stringify([null, 5, [1, 1, '<b>', 1, 'x', 1, 'mat', 'e2e5', '', '', 0], [4, -1, 'A', 1, 'x', 1, 'mat', 'e2e4', '1 2 3', 'e2e4 -', 0], [5, 1, 'A', 1, 'x', 0, 'mat', 'e2e4', '', '', 0, null]]); oyunAc(1); assert.deepEqual(arsiv.map(x => x.t), [5]);
  for (let i = 0; i < ARSIV_SINIR + 20; i++) arsivle(r(100 + i)); assert.equal(arsiv.length, ARSIV_SINIR); sinir = Object.values(D).join('').length + 50; for (let i = 0; i < 30; i++) kayit.defter.push({ a: 'x'.repeat(50), m: 5, t: 1 }); sakla(); assert.equal(JSON.parse(D['cekirge-1']).defter.length, 30, 'yer dolunca ilerleme kaydı öncelikli'); assert.ok(arsiv.length < ARSIV_SINIR); assert.equal(arsiv.at(-1).t, 100 + ARSIV_SINIR + 19);
  delete globalThis.localStorage;
});
test('Stockfish dili: puan, mat ve sıra', async () => {
  const y = [], u = new Uci(s => y.push(s)); u.satir('uciok'); const a = u.sor({ hamleler: ['e2e4'] }, { git: 'nodes 10' }), b = u.sor({ hamleler: [] }, { elo: 1500, git: 'movetime 5' }); await new Promise(r => setTimeout(r, 5)); assert.equal(y.filter(s => s.startsWith('go')).length, 1, 'ikinci soru birincinin bitmesini bekler');
  u.satir('info depth 3 score cp 20 lowerbound nodes 5'); u.satir('info depth 3 score mate 2 nodes 9'); u.satir('bestmove e7e5'); assert.deepEqual(await a, { iyi: 'e7e5', puan: 29997 }); await new Promise(r => setTimeout(r, 5)); assert.ok(y.includes('setoption name UCI_Elo value 1500')); u.satir('info score mate -1'); u.satir('bestmove a2a3'); assert.equal((await b).puan, -29998);
});
test('hikâye: küslük, tişört, yer tutucular', () => {
  for (let i = 1; i <= KUSLUK.length; i++) { assert.ok(SAHNE['kus' + i] && SAHNE['baris' + i]); } const izin = new Set(['puan', 'hedef', 'hedefEski', 'kalan']); for (const [ad, l] of Object.entries(SAHNE)) for (const [, s] of l) for (const m of s.matchAll(/\{(\w+)\}/g)) assert.ok(izin.has(m[1]), ad + ' ' + m[1]);
  const t = temizle({ basladi: true, puan: 836, tisort: { no: 836, hedef: 1000 }, dolap: [{ no: 1, hedef: 'x' }, { no: 700, hedef: 800 }], kus: { no: 2, kalan: 3 }, mac: { tur: 'serbest', rakip: 'yok', hamleler: [] } }); assert.deepEqual([t.tisort, t.dolap, t.kus, t.mac], [{ no: 836, hedef: 1000 }, [{ no: 700, hedef: 800 }], { no: 2, kalan: 3 }, null]);
});
test('yan masalar: aynı turun öteki eşleşmeleri, sen ve rakibin yok', () => {
  for (const x of TURNUVALAR) { const t = baslat(x.id, 900), r = benimMac(t).rakip.id, y = yanMasalar(t, r); assert.equal(y.length, x.n / 2 - 1); assert.ok(!y.flat().includes(RAKIPLER.find(z => z.id === r).ad)); assert.equal(new Set(y.flat()).size, x.n - 2); assert.ok(Array.isArray(x.bilgi) && x.bilgi.length); }
  assert.equal(new Set(yanMasalar(null, RAKIPLER[0].id).flat()).size, 6); for (let i = 0; i < 60; i++) { const o = ornekAcilis(() => i / 60); assert.equal(dizi(o.hamleler).gecmis.length, o.hamleler.length); }
});
test('üstünlük sözü iki taraf için de doğru', () => {
  assert.equal(farkSoz(20, 1), 'Kimse önde değil, durum denk.'); assert.equal(farkSoz(300, 1), 'Sen öndesin, bir at ya da fil kadar.'); assert.equal(farkSoz(300, -1), 'Rakip önde, bir at ya da fil kadar.'); assert.equal(farkSoz(-700, -1), 'Sen öndesin, bir kaleden fazla.'); assert.equal(farkSoz(-29990, 1), 'Rakip mat ediyor.');
});
test('içerik tamam', () => {
  for (const a of Object.keys(TEMA)) assert.ok(SOZ[a]?.length && DERSLER.length, a); for (const l of Object.values(SOZ)) assert.ok(l.some(s => s[0] !== '*')); for (let i = 0; i < 60; i++) assert.ok(!/^\*/.test(soz('masa'))); for (let i = 0; i < 40; i++) assert.ok(!SOZ.masa.filter(s => s[0] === '*').includes('*' + soz('masa', { yas: false })));
  for (const a of ACILISLAR) { const k = new Konum(); for (const y of a.h) { const h = k.bul(y); assert.ok(h !== undefined, a.ad + ' ' + y); k.oyna(h); } } assert.equal(acilisAdi('e2e4 e7e5 g1f3 b8c6 f1b5'.split(' ')), 'İspanyol Açılışı'); assert.equal(kitapHamlesi([], ['Londra']), 'd2d4');
  for (const r of RAKIPLER) for (const s of r.sever) assert.ok(ACILISLAR.some(a => a.ad.startsWith(s)), r.id + ' ' + s);
  const kok = new URL('..', import.meta.url), sw = readFileSync(new URL('sw.js', kok), 'utf8'); for (const f of readdirSync(new URL('js', kok))) assert.ok(sw.includes(`'${f.slice(0, -3)}'`), f); assert.ok(existsSync(new URL('ikon-192.png', kok)) && ESYA.ceviz);
  for (const f of readdirSync(new URL('js', kok))) assert.ok(!/https?:\/\/(?!www\.w3\.org)/.test(readFileSync(new URL('js/' + f, kok), 'utf8')), f + ' dış adres içeriyor');
});
test('Ece sesi: her sabit söz ve oyundan kurulan her cümle kayıtlarla karşılanır', () => {
  const l = metinler(), ad = new Set(l.map(x => x.ad)), var_ = x => ad.has(sesAdi(x)); assert.equal(ad.size, l.length); const olur = s => assert.ok(parcala(s, var_), s);
  for (const [t, a] of Object.entries(SOZ)) for (const s of a) for (const n of ['', ' Vezirin f7’de karşılıksız gidiyor.', ' Rakip c7’ye gelip kaleni ve şahını aynı anda vuruyor.', ' e5’teki vezir alınabiliyordu.', ' f3’teki atın artık korunmuyor; bu hamle korumayı bozdu.', ' d4’te iki taşa birden vuran bir hamle vardı.', ' Bu hamleden sonra 4 hamlede mat geliyor.', ' 3 hamlede mat vardı.']) olur(s.replace(/^\*/, '') + n);
  for (const a of Object.values(SAHNE)) for (const [k, s] of a) if (k === 'Ece') olur(s.replace(/\{\w+\}/g, 847));
  for (const s of ['12. Sen: Axf7+. Gaf. Atın f7’de daha ucuz bir taşa gidiyor. Doğrusu: Kfe1. Geridesin.', '3. Ece: e4. En iyi. Durum dengede.', '9. Deneme: O-O. Hata. Şah yürüyünce rok hakkı gitti. Cevabı: Vxd8+. Mat oluyorsun.', 'Burada Vxf7+ oynamıştın. Vezirin f7’de karşılıksız gidiyor. Sıra yine sende.', 'Doğrusu Af3. Bunu silmiyorum, yine soracağım.', 'Tamam, ben söyleyeyim: atı f3’e sürmek.', 'Af3 oynamak vardı: atı f3’e sürmek. Senin hamlen Vh5.', 'Hayır. O gün de böyle düşünmüştün, sorun orada. Oynayacak taş: at.']) olur(s);
  for (const r of RAKIPLER) assert.equal(parcala(r.selam, var_), null); // rakipler onun sesiyle konuşmaz
});
test('Ece sesi: listedeki her kaydın dosyası var, fazlası yok', () => {
  const d = readdirSync(new URL('../ses/', import.meta.url)).filter(x => x.endsWith('.mp3')).map(x => x.slice(0, -4)).sort(); assert.deepEqual([...KAYIT].sort(), d); assert.deepEqual(d, metinler().map(x => x.ad).sort());
});
