const test = require('node:test'), a = require('node:assert'), fs = require('fs'), vm = require('vm'), M = require('../js/motor.js');
const c = vm.createContext({ Motor: M, console });
for (const f of ['taslak', 'gruplar', 'yapim', 'ayak', 'ofis', 'hazir', 'veri']) vm.runInContext(fs.readFileSync(`${__dirname}/../js/${f}.js`, 'utf8'), c);
const G = s => vm.runInContext(s, c);
const kur = () => { c.p = G("(()=>{const p=bosProje('x');p.baslangic='2026-11-10';p.ayak.ilk=2026;const t=yeniIs('i',120,0);p.isler.push(t);return p})()"); c.h = M.hesapla(c.p); };
test('yıllar proje bitişini kapsar, dönem ertesi yıl 1 Nisan - 31 Ekim', () => { kur(); a.equal(JSON.stringify(G('ayakYillar(h)')), '[2026,2027]'); a.equal(G('adimOku(p,2026,AYAK_ADIM[0]).tarih'), '2027-04-01'); a.equal(G('adimOku(p,2026,AYAK_ADIM[5]).tarih'), '2027-10-31'); });
test('ay durumu ve doluluk', () => {
  kur(); a.deepEqual([9, 10, 11].map(m => G(`ayDurum(h,2026,${m},'2026-12-24')`)), ['dis', 'gerek', 'gelecek']);
  const n = G('AYAK_KALEM.length'); let d = G("ayakDoluluk(p,h,2026,'2026-12-24')"); a.equal(d.gerek, n); a.equal(d.eksik, n);
  G("AYAK_KALEM.forEach((x,i)=>{const r=ayakYaz(p,2026,x.k); if(i%2) r.yok=true; else r.a[10]=0;})"); d = G("ayakDoluluk(p,h,2026,'2026-12-24')"); a.equal(d.eksik, 0); a.equal(d.yuzde, 100);
});
test('karbon yalnız faktörle, çalışan ortalama', () => {
  kur(); G("ayakYaz(p,2026,'mot_is').a[10]=1000;ayakYaz(p,2026,'mot_is').a[11]=500;ayakYaz(p,2026,'elektrik').a[10]=200"); let k = G('ayakKarbon(p,2026)'); a.equal(k.n, 0); a.equal(k.eksik, 2);
  G("ayakYaz(p,2026,'mot_is').faktor=2"); k = G('ayakKarbon(p,2026)'); a.equal(k.t, 3); a.equal(k.eksik, 1);
  G("ayakYaz(p,2026,'calisan').a[10]=10;ayakYaz(p,2026,'calisan').a[11]=20"); a.equal(G("ayakToplam(p,2026,AYAK_KALEM.find(x=>x.k==='calisan'))"), 15);
  const s = G('ayakSatirlar([{p,h}],2026)'); a.equal(new Set(s.map(x => x.length)).size, 1); a.equal(s[1][s[1].length - 1], '3');
});
test('uyarılar: yaklaşan, geciken, kapanan, eski yıl', () => {
  kur(); const u = t => G(`ayakUyari(p,h,'${t}')`).filter(x => x.id === 'a2026').map(x => x.on);
  a.deepEqual([...u('2027-02-01')], []); a.deepEqual([...u('2027-03-10')], [1]); a.deepEqual([...u('2027-04-05')], [0]);
  G("p.ayak.yillar[2026]={v:{},adim:{kapat:{bitti:'2027-10-20'}}}"); a.equal(G("ayakUyari(p,h,'2027-11-05').filter(x=>x.yil===2026).length"), 0);
  G('p.ayak.yillar={};p.ayak.ilk=2027'); a.equal(G("ayakUyari(p,h,'2027-04-05').filter(x=>x.yil===2026).length"), 0);
});
test('yedekten aynı döner, eski yedeğe bölüm eklenir, bozuk veri elenir', () => {
  kur(); G("ayakYaz(p,2026,'beton').a[10]=12.5;p.ayak.yillar[2026].adim.talep={tarih:'2027-04-02',bitti:''}"); const y = G('duzenle(JSON.parse(JSON.stringify(p)))'); a.deepEqual(JSON.parse(JSON.stringify(y.ayak.yillar)), JSON.parse(JSON.stringify(c.p.ayak.yillar)));
  a.ok(G("duzenle({ad:'e',isler:[]}).ayak.ilk") > 2025); a.equal(G("JSON.stringify(duzenle({ad:'e',isler:[],ayak:{yillar:{x:1,2026:{v:{beton:{a:['<b>',-5]}}}}}}).ayak.yillar[2026].v.beton.a.slice(0,3))"), '["",0,""]');
});
test('program satırları: tarihler zincir, proje bitişi değişmez, eski yıl gelmez', () => {
  kur(); const once = JSON.stringify([c.h.bit, c.h.sure]), l = G("ayakProgram(p,h,'2026-12-24')"); a.equal(l.length, 1 + 2 * 8);
  const s = l.filter(x => x.yil === 2026 && x.tur === 'adim'); a.equal(s[0].bas, '2027-04-01'); a.equal(s[1].bas, '2027-04-02'); a.equal(s[5].bit, '2027-10-31'); a.ok(l.every(x => x.bas <= x.bit && x.sure >= 0));
  a.equal(l.filter(x => x.gorunur).length, 1 + 8 + 1); a.equal(JSON.stringify([M.hesapla(c.p).bit, M.hesapla(c.p).sure]), once);
  G("p.ayak.yillar[2026]={v:{},adim:{topla:{tarih:'2027-08-01',bitti:''},belge:{tarih:'2027-06-30',bitti:''}}}"); a.ok(G("ayakProgram(p,h,'2027-08-05')").every(x => x.bas <= x.bit)); a.ok(G("ayakProgram(p,h,'2027-08-05')").find(x => x.id === 'topla2026').gec);
  G('p.ayak.ac={grup:false,y2026:true,kotu:1}'); a.equal(G("ayakProgram(p,h,'2026-12-24')").filter(x => x.gorunur).length, 1); a.equal(G('JSON.stringify(duzenle(JSON.parse(JSON.stringify(p))).ayak.ac)'), '{"grup":false,"y2026":true}');
  G('p.ayak.ilk=2030'); a.equal(G("ayakProgram(p,h,'2026-12-24')").length, 0);
});
