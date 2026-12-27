const test = require('node:test'), a = require('node:assert'), fs = require('fs'), vm = require('vm'), M = require('../js/motor.js');
const c = vm.createContext({ Motor: M, console });
for (const f of ['taslak', 'gruplar', 'yapim', 'ayak', 'ofis', 'hazir', 'veri']) vm.runInContext(fs.readFileSync(`${__dirname}/../js/${f}.js`, 'utf8'), c);
const G = s => vm.runInContext(s, c), J = s => JSON.parse(G(`JSON.stringify(${s})`));
const kur = () => { G(`p=bosProje('x');p.baslangic='2027-01-04';p.tatiller=[];p.isGunleri=[1,2,3,4,5];t=yeniIs('i',40,0);p.isler.push(t);p.kalemler.push({id:'k1',kod:'1',ad:'k',birim:'m²',miktar:100,maliyet:10,satis:12,gercek:0,isId:t.id});Object.assign(p.sozlesme,{yer:'2027-01-04',tarih:'2026-12-20',sure:30,ceza:10});h=Motor.hesapla(p)`); };
test('sözleşme sonu, uzatım ve gecikme cezası', () => {
  kur(); const s = G('sozSonu(p)'), g = J('gecikme(p,h)'); a.equal(g.son, s); a.equal(g.gun, M.gunFark(s, G('h.bit'))); a.ok(g.gun > 0); a.ok(Math.abs(g.ceza - 1200 * .001 * g.gun) < .011);
  G("p.surec.push({id:'s',tur:'Süre uzatımı',durum:'Kabul edildi',verilen:7},{id:'s2',tur:'Süre uzatımı',durum:'Bildirildi',istenen:9,verilen:9})"); a.equal(G('sozSonu(p)'), M.gunEkle(s, 7));
});
test('metraj: boş ölçü çarpılmaz, minha düşer, dönem kümülatif', () => {
  kur(); G("p.hakedisler=[{id:'h1'},{id:'h2'}];const m=(d,adet,boy,minha)=>({id:yeniId(),kalemId:'k1',donem:d,yer:'',adet,boy,en:'',yuk:2,minha});p.metraj.push(m('',2,5,false),m('',1,3,true),m('h1',1,4,false),m('h2',1,6,false))");
  a.equal(G("metrajToplam(p,'k1','')"), 14); a.equal(G("metrajToplam(p,'k1','h1')"), 8); a.equal(G("metrajToplam(p,'k1','h2')"), 20);
});
test('birim fiyat analizi', () => { const r = J("analizHesap({satirlar:[{tur:'Malzeme',miktar:2,fiyat:50},{tur:'İşçilik',miktar:.5,fiyat:200}],genel:10,kar:20})"); a.deepEqual([r.dogrudan, r.maliyet, r.fiyat], [200, 220, 264]); });
test('fiyat farkı: formül, eksik endeks, avans ve net tutar', () => {
  const o = { kalemler: [{ id: 'k', miktar: 10, satis: 100 }], hakedisler: [{ id: 'h', tarih: '2027-02-01', miktar: { k: 10 }, endeks: { a: 120, c: 110 }, kdv: 20, tevkifat: 0, teminat: 0, avans: 10, stopaj: 0, diger: 0 }], ff: { uygula: true, B: .9, kat: { a: .3, c: .7 }, temel: { a: 100, c: 100 } } };
  let s = M.hakedisHesapla(o, 0); a.ok(Math.abs(s.fark.Pn - 1.13) < 1e-9); a.equal(s.fark.An, 900); a.equal(s.ff, 105.3); a.equal(s.net, Math.round((1105.3 * 1.2 - 100) * 100) / 100);
  o.hakedisler[0].endeks = { a: 90, c: 100 }; s = M.hakedisHesapla(o, 0); a.equal(s.fark.An, 1000); a.ok(s.ff < 0);
  o.hakedisler[0].endeks = { a: 90 }; s = M.hakedisHesapla(o, 0); a.ok(s.fark.eksik); a.equal(s.ff, 0);
});
test('ilerleme, nakit ve işgücü plan toplamını korur', () => {
  kur(); const i = J("ilerleme(p,h,'2027-01-15')"); a.equal(i.plan[i.plan.length - 1], 100); a.ok(i.plan.every((x, n) => !n || x >= i.plan[n - 1])); a.ok(Math.abs(i.planYuzde - 25) < .01); a.equal(i.evYuzde, 0);
  const n = J('nakitAkisi(p,h)'); a.ok(Math.abs(n.l.reduce((x, y) => x + y.gelir, 0) - 1200) < .05); a.ok(Math.abs(n.l.reduce((x, y) => x + y.gider, 0) - 1000) < .05); a.ok(Math.abs(n.son - 200) < .05);
  G('t.kisi=5'); const k = J('kaynakHafta(p,h)'); a.equal(k.top, 200); a.equal(k.tepe, 5);
});
test('taşeron ve sipariş gideri kaleme toplanır', () => {
  kur(); G("p.taseronlar.push({id:'t',ad:'T',kalemler:[{id:'z',miktar:10,satis:30,kalemId:'k1'}],hakedisler:[{id:'q',tarih:'2027-01-20',durum:'Onaylandı',miktar:{z:4},kdv:20,tevkifat:0,teminat:5,avans:0,stopaj:0,diger:0}]});p.satinalma.push({id:'s',durum:'Teslim alındı',tutar:500,kalemId:'k1'},{id:'s2',durum:'Sipariş verildi',tutar:900,kalemId:'k1'})"); a.equal(G("kayitliGider(p,'k1')"), 620);
});
test('takvim dosyası satırları 75 baytı aşmaz ve özel karakteri kaçırır', () => { const s = G("icsMetin('Ş',[{tarih:'2027-01-05',tur:'İzin',ad:'Çok uzun; virgüllü, ' + 'ğüş'.repeat(40)}])"); a.ok(s.split('\r\n').every(x => Buffer.byteLength(x) <= 75)); a.ok(s.replace(/\r\n /g, '').includes('uzun\\; virgüllü\\, ')); a.ok(s.includes('DTEND;VALUE=DATE:20270106')); });
test('örnek proje yedekten kayıpsız döner, bozuk veri temizlenir', () => {
  G("o=ornekProje();q=duzenle(JSON.parse(JSON.stringify(o)))"); const f = [], g = (x, y, yol) => { if (x && typeof x === 'object') for (const k in x) g(x[k], y == null ? undefined : y[k], yol + '.' + k); else if (x !== '' && x !== y) f.push(yol); }; g(J('o'), J('q'), ''); a.deepEqual(f, []);
  G("b=JSON.parse(JSON.stringify(o));b.metraj.push({id:'x',kalemId:'yok'});b.hareket.push({id:'y',stokId:'yok',miktar:1});b.gunluk.push({tarih:'bozuk'});b.sozlesme.sure='abc';b.satinalma[0].kalemId='yok';d=duzenle(b)");
  a.equal(G('d.metraj.length'), G('o.metraj.length')); a.equal(G('d.hareket.length'), G('o.hareket.length')); a.equal(G('d.gunluk.length'), G('o.gunluk.length')); a.notEqual(G('d.sozlesme.sure'), 'abc'); a.equal(G('d.satinalma[0].kalemId'), '');
  a.ok(G("(()=>{const e=JSON.parse(JSON.stringify(o));for(const k of ['sozlesme','ff','nakit','metraj','analiz','gunluk','stok','hareket','taseronlar','izleme','teminat','satinalma'])delete e[k];const n=duzenle(e);return Array.isArray(n.metraj)&&!!n.sozlesme&&Array.isArray(n.teminat)})()"));
});
