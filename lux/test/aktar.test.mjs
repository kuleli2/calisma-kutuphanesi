// node test/aktar.test.mjs
import { snapshot, stamp, pack, unpack, merge, cleanIncoming, safeId } from '../www/js/aktar.js';

let pass = 0, fail = 0;
const eq = (name, a, b) => {
  const ok = JSON.stringify(a) === JSON.stringify(b);
  if (ok) pass++; else { fail++; console.log('✗', name, '\n  beklenen', JSON.stringify(b), '\n  çıkan   ', JSON.stringify(a)); }
};
const clone = (x) => JSON.parse(JSON.stringify(x));
const base = () => ({ items: [], countdowns: [], notes: [], lists: [], projects: [], tasks: [], deleted: {} });

// iz ve damga
const s = base();
s.projects.push({ id: 'p1', name: 'Hastane' });
let snap = stamp(new Map(), s, 1000);
eq('ilk damga', s.projects[0].u, 1000);
snap = stamp(snap, s, 2000);
eq('değişmeyene dokunulmaz', s.projects[0].u, 1000);
s.projects[0].name = 'Hastane A';
snap = stamp(snap, s, 3000);
eq('değişene yeni damga', s.projects[0].u, 3000);
s.projects = [];
snap = stamp(snap, s, 4000);
eq('silinen işaretlenir', s.deleted.p1, 4000);

// iki cihaz: telefon ve bilgisayar aynı yerden başlar
const start = base();
start.projects.push({ id: 'p1', name: 'Depo', u: 100 });
start.tasks.push({ id: 't1', pid: 'p1', text: 'Teklif iste', u: 100 }, { id: 't2', pid: 'p1', text: 'Ruhsat', u: 100 });
const tel = clone(start), pc = clone(start);
let st = snapshot(tel), sp = snapshot(pc);
// telefonda: t1 güncellendi, t3 eklendi
tel.tasks[0].done = true; tel.tasks.push({ id: 't3', pid: 'p1', text: 'Saha ziyareti' });
st = stamp(st, tel, 500);
// bilgisayarda: t2 silindi, t4 eklendi
pc.tasks = pc.tasks.filter((t) => t.id !== 't2'); pc.tasks.push({ id: 't4', pid: 'p1', text: 'Hakediş' });
sp = stamp(sp, pc, 600);
const r1 = merge(pc, tel);
eq('birleşim: işler', r1.state.tasks.map((t) => t.id).sort(), ['t1', 't3', 't4']);
eq('birleşim: telefondaki işaret geldi', r1.state.tasks.find((t) => t.id === 't1').done, true);
eq('birleşim özeti', r1.stats, { added: 1, updated: 1, removed: 0 });
const r2 = merge(tel, pc);
eq('ters yön aynı sonuç', r2.state.tasks.map((t) => t.id).sort(), ['t1', 't3', 't4']);
eq('ters yön silme', r2.stats.removed, 1);

// silinmiş kayıt eski hâliyle geri gelmez, ama sonradan değiştirilmişse kalır
const a = base(); a.tasks.push({ id: 'x', text: 'eski', u: 10 });
const b = base(); b.deleted = { x: 20 };
eq('eski kayıt dirilmez', merge(a, b).state.tasks.length, 0);
a.tasks[0].u = 30;
eq('silmeden sonra değişen kalır', merge(a, b).state.tasks.length, 1);
eq('kalan kaydın silme izi temizlenir', merge(a, b).state.deleted.x, undefined);

// aynı metni iki kez yapıştırmak bir şey değiştirmez
const twice = merge(r1.state, tel);
eq('tekrar yapıştırma', twice.stats, { added: 0, updated: 0, removed: 0 });

// aynı adlı başlık iki cihazda ayrı açıldıysa tek başlık olur
const m1 = base(); m1.projects.push({ id: 'pa', name: 'Örnek Şantiye', u: 1 }); m1.tasks.push({ id: 'ta', pid: 'pa', text: 'Zemin', u: 1 });
const m2 = base(); m2.projects.push({ id: 'pb', name: 'örnek şantiye ', u: 2 }); m2.tasks.push({ id: 'tb', pid: 'pb', text: 'Ruhsat', u: 2 });
const mm = merge(m1, m2).state;
eq('aynı adlı başlık birleşir', mm.projects.map((p) => p.id), ['pa']);
eq('işleri yereldeki başlığa bağlanır', mm.tasks.map((t) => t.pid), ['pa', 'pa']);

// metne çevirme
const big = base();
for (let i = 0; i < 200; i++) big.tasks.push({ id: 'k' + i, pid: 'p', text: `Türkçe iş ${i}: şantiye, ölçü, ğüşiöç`, u: i });
const txt = await pack(big, 1);
const back = await unpack('Buyur:\n' + txt.slice(0, 40) + '\n' + txt.slice(40) + '\n');
eq('metin geri açılır (araya satır girse de)', back.tasks.length, 200);
eq('Türkçe harfler korunur', back.tasks[5].text, 'Türkçe iş 5: şantiye, ölçü, ğüşiöç');
let err = '';
try { await unpack(txt.slice(0, txt.length / 2)); } catch (e) { err = e.message; }
eq('yarım metin hata verir', /eksik|bozuk/.test(err), true);
console.log(`metin uzunluğu (200 iş): ${txt.length} karakter`);

// dışarıdan gelen kayıtların denetimi
eq('Lux kimlikleri geçerli', ['alisveris', 'timer:mabc12', 'cd:mabc12', 'p:mabc12', 't:mabc12', 'mabc12x'].every(safeId), true);
eq('geçersiz kimlikler', ['', 'a"b', 'a<b', "a'b", 'a b', 'x'.repeat(81), 5, null, '__proto__'].some(safeId), false);
const kirli = cleanIncoming({ v: 1, at: 1, notes: [{ id: 'n1', text: 'kalır' }, { id: 'a"b', text: 'atılır' }, null], tasks: 'dizi değil',
  lists: [{ id: 'l1', name: 'Pazar', items: [{ id: 'i1', t: 'elma' }, { id: 'a<b', t: 'x' }] }],
  countdowns: [{ id: 'c1', at: 5 }, { id: 'c2', at: 'yarın' }], items: [{ id: 'h1', alerts: 'x', rule: { type: 'bilinmeyen' } }], deleted: { n9: 3, 'a"b': 3, n8: 'x' } });
eq('yalnız geçerli notlar', kirli.notes.map((n) => n.id), ['n1']);
eq('dizi olmayan alan boşalır', kirli.tasks, []);
eq('liste maddeleri denetlenir', kirli.lists[0].items.map((i) => i.id), ['i1']);
eq('tarihsiz geri sayım alınmaz', kirli.countdowns.map((c) => c.id), ['c1']);
eq('bozuk uyarı ve kural düzelir', [kirli.items[0].alerts, kirli.items[0].rule], [[0], null]);
eq('silme izleri denetlenir', kirli.deleted, { n9: 3 });
eq('sağlam veri değişmeden geçer', cleanIncoming(clone({ v: 1, at: 7, ...start })), { v: 1, at: 7, ...start });

console.log(`\n${pass} geçti, ${fail} kaldı`);
process.exit(fail ? 1 : 0);
