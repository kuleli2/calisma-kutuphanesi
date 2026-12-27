const test = require('node:test'), a = require('node:assert'), fs = require('fs'), vm = require('vm'), M = require('../js/motor.js');
const c = vm.createContext({ Motor: M, console });
for (const f of ['taslak', 'gruplar', 'yapim', 'ayak', 'ofis', 'hazir', 'veri']) vm.runInContext(fs.readFileSync(`${__dirname}/../js/${f}.js`, 'utf8'), c);
const G = s => vm.runInContext(s, c);
const kontrol = p => { const h = M.hesapla(p); a.equal(h.hata, null); a.equal(h.uyarilar.length, 0); for (const b of ['tasarim', 'izin']) for (const r of p[b]) { const t = p.isler.find(x => x.id === r.gorev); a.ok(t && t.kayit === b && t.ad === r.ad); } return h; };
const kur = (g, n, m) => G(`(()=>{const p=bosProje('x');p.tip='${g}';p.nitelik='${n}';p.model='${m}';taslakUygula(p);return p})()`);
test('360 birleşimin hepsinde bağlantılar tam, döngü yok, adlar tekil', () => {
  let say = 0;
  for (const g of Object.keys(G('GRUP'))) for (const n of Object.keys(G('NITELIK'))) for (const m of Object.keys(G('MODEL'))) {
    const ad = [g, n, m].join('/'), T = G(`taslakUret('${g}','${n}','${m}')`), hep = [...T.tasarim, ...T.izin], an = hep.map(x => x[0]); say++;
    a.equal(new Set(an).size, an.length, ad); a.equal(new Set(hep.map(x => x[1])).size, hep.length, ad + ': aynı ad');
    let bag = 2 + new Set(T.basla.split(' ')).size;
    for (const o of T.basla.split(' ')) a.ok(an.includes(o), ad + ' basla ' + o);
    for (const x of hep) { a.equal(x.length, 6, ad + x[1]); a.ok(Number.isInteger(x[3])); for (const o of x[4].split(' ').filter(Boolean)) { bag++; a.ok(an.includes(o.split(':')[0]) || o.startsWith('YAPIM'), ad + ' ' + o); } }
    const p = kur(g, n, m); kontrol(p); const Y = (n === 'yeni' || n === 'ilave') && G('YAPIM')[g];
    if (Y) { const X = Y.filter(x => x[0]), on = X.flatMap(x => x[3].split(' ').filter(o => o && o !== '*')), nk = X.map(x => x[0]); for (const o of on) a.ok(nk.includes(o.split(':')[0]), o); const j = X.findIndex(x => x[3] === '*'), dolu = new Set([...on.filter(o => !/:S/.test(o)).map(o => o.split(':')[0])]), son = X.slice(0, j).filter(x => !dolu.has(x[0])); bag += on.length + son.length; }
    a.equal(p.isler.reduce((k, t) => k + t.oncul.length, 0), bag, ad + ': bağlantı kaybolmuş');
    c.q = p; const y = G('duzenle(JSON.parse(JSON.stringify(q)))'); a.deepEqual(JSON.parse(JSON.stringify(y.isler)), JSON.parse(JSON.stringify(p.isler))); a.deepEqual([y.tip, y.nitelik, y.model], [g, n, m]);
  }
  a.equal(say, 360);
});
test('hastane: ön izin mimari projeden, mimari ruhsattan önce; ruhsat işe başlamadan önce', () => {
  const p = kur('saglik', 'yeni', 'kamu'), s = kontrol(p).son, z = ad => s[p.isler.find(t => t.ad === ad).id];
  a.ok(z('Mimari avan proje').bit < z('Sağlık Bakanlığı ön izni (avan proje)').bas); a.ok(z('Sağlık Bakanlığı ön izni (avan proje)').bit < z('Mimari ruhsat projesi').bas);
  a.ok(z('Medikal gaz projesi').bit < z('Yapı ruhsatı').bas); a.ok(z('Yapı kullanma izin belgesi (iskân)').bit < z('Hastane ruhsatı ve faaliyet izin belgesi').bas);
});
test('eski proje tipi yeni gruba çevrilir', () => { for (const [e, n] of [['icmekan', 'basit'], ['yeni', 'yeni'], ['constructor', 'yeni']]) { c.e = { ad: 'e', isler: [], tip: e }; const p = G('duzenle(e)'); a.equal(p.nitelik, n); a.equal(p.tip, e === 'constructor' ? '' : 'idari'); } });
test('izin uzayınca proje bitişi kayar, silinince zincir kopmaz', () => {
  const p = c.q = kur('idari', 'yeni', 'ozel'), once = kontrol(p), t = p.isler.find(x => x.ad === 'Yapı ruhsatı'); t.sure += 10; const s = kontrol(p); a.equal(s.sure, once.sure + 10); t.sure -= 10;
  c.id = t.id; G('isleriKaldir(q,[id])'); const y = kontrol(p), im = p.isler.find(x => x.ad === 'İşe başlama'); a.ok(!p.izin.some(r => r.ad === 'Yapı ruhsatı')); a.ok(y.son[im.id].bas > y.bas); a.equal(y.sure, once.sure - 22);
  G('taslakUygula(q)'); a.ok(p.izin.some(r => r.ad === 'Yapı ruhsatı')); kontrol(p);
  G('isleriKaldir(q,q.izin.map(r=>r.gorev))'); a.ok(!p.isler.some(x => x.ad === 'Resmî İzinler')); kontrol(p);
});
test('eski sürüm kaydı programa taşınır', () => {
  c.e = { ad: 'e', baslangic: '2027-01-04', tatiller: [], isler: [{ id: 'kaaaa', ad: 'Kazı', sure: 2, seviye: 0, oncul: [] }], izin: [{ id: 'kbbbb', ad: 'Ruhsat', basvuru: '2027-01-04', beklenen: '2027-01-15', isId: 'kaaaa', durum: 'Başvuruldu' }] };
  const p = G('duzenle(e)'), h = kontrol(p); a.equal(p.izin[0].durum, 'Başvuruldu'); a.equal(h.son[p.izin[0].gorev].bit, '2027-01-15'); a.equal(h.son.kaaaa.bas, '2027-01-18');
});
test('örnek proje sağlam', () => { kontrol(G('ornekProje()')); });
test('hastane yapım işleri: sıra doğru, süre taslağa yakın, eski projede sonradan bölünür', () => {
  const p = kur('saglik', 'yeni', 'kamu'), h = kontrol(p), z = ad => h.son[p.isler.find(t => t.ad.startsWith(ad)).id], y = z('Yapım işleri');
  a.ok(y.ozet); a.ok(Math.abs(y.sure - 600) < 10, 'süre ' + y.sure); a.ok(z('Radye').bit < z('Sismik izolatör montajı').bas); a.ok(z('Sismik izolatör montajı').bit < z('Betonarme').bas); a.ok(z('Medikal gaz boruları').bas < z('Asma tavan').bas && z('Medikal gaz boruları').bit < z('Asma tavan').bit);
  a.ok(y.bit <= z('Yapım tamamlandı').bas || y.bit === z('Yapım tamamlandı').bas); a.equal(G('yapimBol')(p), 0);
  c.q = G(`(()=>{const p=bosProje('x');p.tip='saglik';const b=yeniIs('Başla',0,0),y=yeniIs(YAPIM_ADI,600,0),t=yeniIs('Bitti',0,0);y.oncul=[{id:b.id,tip:'FS',fark:0}];t.oncul=[{id:y.id,tip:'FS',fark:0}];p.isler.push(b,y,t);return p})()`);
  a.equal(G('yapimBol(q)'), G("yapimSayi('saglik')")); const s = kontrol(c.q); a.ok(s.son[c.q.isler.at(-1).id].bas >= s.son[c.q.isler[1].id].bit); a.equal(G('yapimBol(q)'), 0);
  c.q = kur('konut', 'yeni', 'ozel'); a.equal(G('yapimBol(q)'), 0);
});
test('hastane yapım işleri: gruplar özet, uzun siparişler montajdan önce biter, hiçbir iş teslimden sonraya kalmaz', () => {
  const p = kur('saglik', 'yeni', 'kamu'), s = kontrol(p).son, z = ad => s[p.isler.find(t => t.ad.startsWith(ad)).id], son = z('Şantiyenin toplanması');
  a.equal(G("YAPIM.saglik.length - yapimSayi('saglik')"), 12); a.ok(z('Mekanik işler').ozet && z('Test ve teslim').ozet);
  for (const [t, m] of [['Tedarik: sismik', 'Sismik izolatör montajı'], ['Tedarik: cephe', 'Dış cephe kaplaması'], ['Tedarik: asansörler', 'Asansör rayları'], ['Tedarik: trafo', 'Jeneratör montajı'], ['Tedarik: özel', 'Kapılar']]) a.ok(z(t).bit < z(m).bas, t);
  const y = p.isler.findIndex(t => t.ad === 'Yapım işleri'); for (let i = y + 1; p.isler[i].seviye > p.isler[y].seviye; i++) a.ok(s[p.isler[i].id].bit <= son.bit, p.isler[i].ad);
});
test('kaba yapı katlara bölünür: toplam süre ve bitiş değişmez, sınır dışı sayı reddedilir', () => {
  for (const [b, k] of [[2, 9], [0, 2], [0, 60], [9, 1]]) { const p = c.q = kur('saglik', 'yeni', 'ozel'), once = kontrol(p), e = once.son[p.isler.find(t => t.ad === 'Betonarme kaba yapı').id], d = once.son[p.isler.find(t => t.ad === 'Tuğla duvar').id].bas;
    a.equal(G(`kabaBol(q,${b},${k})`), b + k); const h = kontrol(p), i = p.isler.findIndex(t => t.ad === 'Betonarme kaba yapı'), o = h.son[p.isler[i].id]; a.ok(o.ozet); a.equal(h.sure, once.sure); a.equal(o.bas, e.bas); a.equal(o.bit, e.bit); a.equal(h.son[p.isler.find(t => t.ad === 'Tuğla duvar').id].bas, d);
    a.equal(p.isler[i + 1].ad, b ? `${b}. bodrum kat betonarme` : 'Zemin kat betonarme'); a.equal(p.isler.slice(i + 1, i + 1 + b + k).reduce((x, t) => x + t.sure, 0), 175); a.equal(G('kabaBol(q,1,5)'), 0); }
  c.q = kur('saglik', 'yeni', 'ozel'); for (const x of ['-1,5', '0,1', '0,61', '1.5,4', '0,NaN']) a.equal(G(`kabaBol(q,${x})`), 0, x);
});
