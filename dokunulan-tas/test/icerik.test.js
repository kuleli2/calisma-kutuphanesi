import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs';
import { Konum, yaz } from '../js/kurallar.js'; import { temizle } from '../js/kayit.js'; import { MAC } from '../bolumler/22-gemi.js'; import { MAC as HINT, DERSLER, bugday } from '../bolumler/01-dort-kol.js'; import { MASA } from '../bolumler/00-ev.js'; import { OYUN } from '../js/kayitlar.js'; import { YOL, yolu } from '../js/yol.js';
test('gemi kaydı kurallara uygun, kritik an gerçek konum', () => {
  const k = new Konum(MAC.fen); MAC.hamleler.forEach((y, n) => { const h = k.bul(y); assert.ok(h, y);
    const c = MAC.kritik[n]; if (c) { assert.equal(k.fen().split(' ')[0], '2r3k1/6p1/p2P4/8/4P3/B2n4/2p3PP/5RK1'); const q = k.kopya(); for (const z of [c.niyet, ...c.sonra]) { assert.ok(q.bul(z), z); q.oyna(q.bul(z)); } }
    k.oyna(h); });
  assert.ok(Object.keys(MAC.kritik).every(n => MAC.hamleler[n]));
});
test('kalıptan bölümler: konumlar oynanır, metinler tam', async () => {
  const ORTAK = ['oneri', 'erken', 'olmaz', 'fisilti', 'donus'], SOZ = ['sor', 'vazgec', 'ayni', 'red', 'kabul', 'parlak', 'otur', 'bikti'];
  for (const y of YOL) { const { veri: v, bilgi } = await y.yukle(); if (!v) continue; const a = y.id; assert.equal(v.no, y.no, a); assert.equal(bilgi.no, y.no, a); assert.equal(v.kirilma('X', 'Y').length, 2);
    for (const m of [v.mac, { ...v.mac, hamleler: [], oturdu: true, ...v.yan.mac, metin: { ...v.mac.metin, ...v.yan.mac.metin } }]) {
      const k = new Konum(m.fen, m.kural); assert.ok(!k.sahta(-k.sira), a); assert.equal(k.bitti(), null, a); for (const h of m.hamleler) { assert.ok(k.bul(h), a + h); k.oyna(k.bul(h)); }
      for (const x of [...ORTAK, ...(m.sinir ? ['sinir'] : []), ...(m.oturdu ? [] : m.seyirci ? ['bikti'] : SOZ)]) assert.ok(m.metin[x]?.length, a + ' ' + x); if (!m.oturdu && !m.seyirci) for (const x of ['sor', 'red', 'kabul', 'otur', 'bikti']) assert.ok(Array.isArray(m.metin[x]), a + x);
      if (!m.oturdu) assert.ok(m.usta && (m.seyir || m.hamleler.length), a); }
    for (const x of ['kazandi', 'berabere', 'direndi', 'cabuk', 'terk']) assert.ok(v.sonuc[x]?.length, a + x); for (const x of ['giris', 'kapanis', 'gercek']) assert.ok(v[x].length, a + x); for (const x of ['giris', 'kazan', 'kayip']) assert.ok(v.yan[x].length, a + x); }
});
test('bütün gerçek kayıtlar ve kritik anlar kurala uygun', async () => {
  for (const [ad, h] of Object.entries(OYUN)) { const k = new Konum(); for (const y of h.split(' ')) { assert.ok(k.bul(y), ad + y); k.oyna(k.bul(y)); } }
  for (const y of YOL) { const { veri: v } = await y.yukle(); if (!v) continue; const m = v.mac, k = new Konum(m.fen, m.kural);
    m.hamleler.forEach((h, n) => { for (const c of [m.kritik?.[n]]) if (c) { assert.equal(k.sira, m.ben, y.id); const q = k.kopya(); for (const z of [c.niyet, ...c.sonra]) { assert.ok(q.bul(z), y.id + z); q.oyna(q.bul(z)); } assert.ok(c.susmak || c.dogru?.length, y.id); for (const z of c.dogru) assert.ok(k.bul(z) && z !== c.niyet, y.id + z); assert.equal(q.sira === m.ben || !!q.bitti(), true, y.id); } k.oyna(k.bul(h)); });
    for (const n of Object.keys(m.kritik || {})) assert.ok(m.hamleler[n], y.id); for (const n of Object.keys(m.araSoz || {})) assert.ok(m.hamleler[n], y.id + n); }
});
test('eski kayıt taşınır', () => { assert.equal(temizle({ adim: 2 }).adim, 'gemi'); assert.equal(temizle({ adim: 'hint' }).adim, 'hint'); assert.equal(temizle({ adim: '<b>' }).adim, 'ev'); });
test('Dört Kol: dersler ve konumlar eski kurala uygun', () => {
  for (const d of DERSLER) assert.ok(new Konum(d.fen, 'eski').bul(d.hedef), d.hedef);
  const k = new Konum(HINT.fen, 'eski'); assert.ok(k.hamleler().length > 10); assert.equal(k.bitti(), null); assert.equal(new Konum('8/8/2k3n1/8/8/8/1R6/R3K3 w - - 0 1', 'eski').bitti(), null);
  assert.equal(bugday(4), '8'); assert.equal(bugday(64), '9.223.372.036.854.775.808');
});
test('dedenin masası geçerli', () => { const k = new Konum(MASA); assert.ok(k.hamleler().length); assert.ok(!k.sahta(-1)); });
test('bozuk kayıt ayıklanır', () => {
  assert.deepEqual(temizle('x'), temizle(null)); const r = temizle({ adim: -3, taslar: { 22: '<img>', 4: 'saglam' }, tavsiye: ['a', 5], ayar: { dokunma: 1 }, mac: { ad: 'gemi', hamleler: ['zz'], kayip: [] } });
  assert.deepEqual(r, { adim: 'ev', taslar: { 4: 'saglam' }, tavsiye: [5], ayar: { dokunma: false, zorluk: 'kolay', ses: true, yol: 'tarih' }, mac: null });
});
test('her parça internetsiz listede ve yolda', async () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8'); for (const d of ['bolumler', 'gecisler']) for (const f of readdirSync(new URL(`../${d}`, import.meta.url))) assert.ok(sw.includes(`${d}/${f}`), f);
  for (const [, f] of sw.match(/KABUK = \[([^;]*)\]/)[1].matchAll(/'([^'$]+\.\w+)'/g)) assert.ok(readFileSync(new URL('../' + f, import.meta.url)).length, f);
  for (const y of YOL) { const m = await y.yukle(); assert.equal(typeof (y.tur === 'bolum' ? m.oyna : m.gec), 'function'); }
});

test('taş rehberi kural motoruyla aynı gidişi gösterir', async () => {
  const { gidis } = await import('../js/rehber.js');
  for (const kural of ['yeni', 'eski']) for (const [t, h] of [[1, 'P'], [2, 'N'], [3, 'B'], [4, 'R'], [5, 'Q'], [6, 'K']]) {
    const alt = t === 1 ? 'k7/8/8/8/8/8/3P4/7K w - - 0 1' : t === 6 ? 'k7/8/8/8/3K4/8/8/8 w - - 0 1' : `8/7k/8/8/3${h}4/8/8/6K1 w - - 0 1`.replace('/7k/', '/8/').replace('8/8/8/8', '8/8/7k/8');
    const k = new Konum(alt, kural), y = t === 1 ? 1 : 3, bas = 'd' + (y + 1);
    const var_ = new Set(k.hamleler().map(yaz).filter(x => x.startsWith(bas)).map(x => [x.charCodeAt(2) - 100, y + 1 - +x[3]].join()).filter(x => x.split(',').every(n => Math.abs(n) <= 2)));
    const g = new Set(gidis(t, kural === 'eski').map(x => x.join())); assert.deepEqual([...g].sort(), [...var_].sort(), kural + h);
  }
});

test('ses ayarı saklanır, varsayılan açık', () => { assert.equal(temizle({}).ayar.ses, true); assert.equal(temizle({ ayar: { ses: false } }).ayar.ses, false); assert.equal(temizle({ ayar: { ses: 'x' } }).ayar.ses, true); });
test('rövanş her bölümden kurulabilir', async () => {
  const { rovansMaci, rakipAdi, kalan } = await import('../gecisler/rovans.js');
  for (const y of YOL) if (y.no && y.no < 30) { const m = await y.yukle(), t = rovansMaci(m), k = new Konum(t.fen, t.kural); assert.ok(rakipAdi(m).length > 1 && !k.bitti(), y.id); assert.ok(Math.abs(t.ben) === 1 && t.metin.oneri, y.id); }
  assert.deepEqual(kalan({ 5: 'rakipte', 12: 'rakipte', 3: 'saglam', 30: 'rakipte' }), [5, 12]);
});
test('bütün bölümler sırayla, final taşsız da açılır', async () => {
  assert.deepEqual(yolu('tarih').filter(x => x.no).map(x => x.no), Array.from({ length: 30 }, (_, i) => i + 1)); const z = yolu('rivayet'); assert.deepEqual(z.filter(x => x.no).map(x => x.no).sort((a, b) => a - b), Array.from({ length: 38 }, (_, i) => i + 1));
  for (const p of [yolu('tarih'), z]) for (let i = 1; i < p.length; i++) assert.notEqual(p[i].tur, p[i - 1].tur, p[i].id); assert.equal(new Set(YOL.map(x => x.id)).size, YOL.length);
  const { hazirlik } = await import('../bolumler/30-yarim-kalan-oyun.js'); assert.equal(hazirlik({}).fisilti, 1); assert.equal(hazirlik(Object.fromEntries(Array.from({ length: 29 }, (_, i) => [i + 1, 'saglam']))).fisilti, 5);
});

test('her konuşanın portresi var', async () => {
  const { yuz } = await import('../js/yuzler.js'); const eksik = new Set();
  for (const f of readdirSync(new URL('../bolumler', import.meta.url))) { const no = +f.slice(0, 2), s = readFileSync(new URL('../bolumler/' + f, import.meta.url), 'utf8'); for (const [, a] of s.matchAll(/\['([^':\n]{2,28}): '/g)) if (!yuz(a, no)) eksik.add(no + ':' + a); for (const [, u, r] of s.matchAll(/sozler\('([^']*)', '([^']*)'/g)) for (const a of [u, r]) if (a && !yuz(a, no)) eksik.add(no + ':' + a); }
  assert.deepEqual([...eksik], []); assert.equal(yuz('constructor', 1), null);
});

test('kemer kuralı: piyonun koruduğu taş alınamaz; deve üç bir sıçrar', async () => {
  const { DERS: d } = await import('../bolumler/33-mimarin-tahtasi.js'), k = new Konum(d.fen, 'kemer'), l = k.hamleler().map(yaz); assert.ok(!l.includes('b2b6')); assert.ok(l.includes(d.hedef));
  const q = new Konum('6k1/8/8/2p5/3n4/8/8/3R2K1 w - - 0 1', 'kemer'); assert.ok(!q.bul('d1d4')); assert.ok(new Konum('6k1/8/8/2p5/3n4/8/8/3R2K1 w - - 0 1').bul('d1d4'));
  const t = new Konum('7k/8/8/8/3r4/8/8/K1B5 w - - 0 1', 'timur'); assert.ok(t.bul('c1d4')); assert.deepEqual(t.hamleler().map(yaz).filter(x => x.startsWith('c1')).sort(), ['c1b4', 'c1d4', 'c1f2']);
});
