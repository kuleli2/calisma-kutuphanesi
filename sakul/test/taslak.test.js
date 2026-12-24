const test = require('node:test'), a = require('node:assert'), fs = require('fs'), vm = require('vm'), M = require('../js/motor.js');
const c = vm.createContext({ Motor: M, console });
for (const f of ['taslak', 'veri']) vm.runInContext(fs.readFileSync(`${__dirname}/../js/${f}.js`, 'utf8'), c);
const G = s => vm.runInContext(s, c);
const kontrol = p => { const h = M.hesapla(p); a.equal(h.hata, null); a.equal(h.uyarilar.length, 0); for (const b of ['tasarim', 'izin']) for (const r of p[b]) { const t = p.isler.find(x => x.id === r.gorev); a.ok(t && t.kayit === b && t.ad === r.ad); } return h; };
test('taslaklarda her öncül var, döngü yok', () => {
  for (const [k, T] of Object.entries(G('TASLAK'))) {
    const an = [...T.tasarim, ...T.izin].map(x => x[0]); a.equal(new Set(an).size, an.length);
    let bag = T.basla.split(' ').length + 2;
    for (const x of [...T.tasarim, ...T.izin]) { a.equal(x.length, 6); for (const o of x[4].split(' ').filter(Boolean)) { bag++; a.ok(an.includes(o.split(':')[0]) || o.startsWith('YAPIM'), k + ' ' + o); } }
    const p = G(`(()=>{const p=bosProje('x');taslakUygula(p,'${k}');return p})()`); kontrol(p);
    a.equal(p.isler.reduce((n, t) => n + t.oncul.length, 0), bag, k + ': bağlantı kaybolmuş');
    c.q = p; const y = G('duzenle(JSON.parse(JSON.stringify(q)))'); a.deepEqual(JSON.parse(JSON.stringify(y.isler)), JSON.parse(JSON.stringify(p.isler))); a.equal(y.izin.length, p.izin.length);
  }
});
test('izin uzayınca proje bitişi kayar, silinince zincir kopmaz', () => {
  const p = c.q = G(`(()=>{const p=bosProje('x');taslakUygula(p,'yeni');return p})()`), once = kontrol(p), t = p.isler.find(x => x.ad === 'Yapı ruhsatı'); t.sure += 10; const s = kontrol(p); a.equal(s.sure, once.sure + 10); t.sure -= 10;
  c.id = t.id; G('isleriKaldir(q,[id])'); const y = kontrol(p), im = p.isler.find(x => x.ad === 'İşe başlama'); a.ok(!p.izin.some(r => r.ad === 'Yapı ruhsatı')); a.ok(y.son[im.id].bas > y.bas); a.equal(y.sure, once.sure - 22);
  G("taslakUygula(q,'yeni')"); a.ok(p.izin.some(r => r.ad === 'Yapı ruhsatı')); kontrol(p);
  G('isleriKaldir(q,q.izin.map(r=>r.gorev))'); a.ok(!p.isler.some(x => x.ad === 'Resmî İzinler')); kontrol(p);
});
test('eski sürüm kaydı programa taşınır', () => {
  c.e = { ad: 'e', baslangic: '2027-01-04', tatiller: [], isler: [{ id: 'kaaaa', ad: 'Kazı', sure: 2, seviye: 0, oncul: [] }], izin: [{ id: 'kbbbb', ad: 'Ruhsat', basvuru: '2027-01-04', beklenen: '2027-01-15', isId: 'kaaaa', durum: 'Başvuruldu' }] };
  const p = G('duzenle(e)'), h = kontrol(p); a.equal(p.izin[0].durum, 'Başvuruldu'); a.equal(h.son[p.izin[0].gorev].bit, '2027-01-15'); a.equal(h.son.kaaaa.bas, '2027-01-18');
});
test('örnek proje sağlam', () => { kontrol(G('ornekProje()')); });
