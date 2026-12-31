// Kalk, dolaş: hamleni yaptıktan sonra salonda gezersin. Oyun yardımı içermez; yan masalar başka oyunlardır.
import { e, dugme } from './arac.js'; import { Tahta } from './tahta.js'; import { ornekAcilis } from './acilis.js'; import { rakip, RAKIPLER } from './rakipler.js'; import { dizi } from './incele.js';
const SALON = ['Saatler aynı anda tıklıyor. Kimse konuşmuyor, sandalyeler konuşuyor.', 'Hakem masaların arasında ayakkabısını gıcırdatmadan yürümeye çalışıyor. Olmuyor.', 'Pencerenin önünde iki kişi biten oyunlarını parmakla havada yeniden oynuyor.', 'Çay ocağında sıra var. Sıradaki üç kişinin üçü de tahtasına bakıyor.', 'Biri hamlesini yazmayı unutmuş. Hakem kalemi gösteriyor, sesi çıkmıyor.', 'Duvarda eşleşme listesi asılı. Köşesi, bakanların parmağından kararmış.', 'Kapının yanında bir baba, çocuğunun masasını buradan görmeye çalışıyor.', 'Bir masada şah devrildi. El sıkıştılar, ikisi de aynı yere baktı.', 'Koridorda biri kendi kendine “kale oraya gitmeyecekti” diyor.', 'Boş bir masada taşlar dizili duruyor. Dönüp bir atı düzeltiyorsun.'];
const ECE = ['Ece uzaktan parmağını dudağına götürdü. Tur sırasında konuşmak yasak.', 'Ece başını kaldırmadı. Bulmaca çözüyor. Üç dakikadır aynı sayfada, demek ki zor.', 'Ece sana su uzattı. Tahtayı sormadı, yüzüne baktı, yetti.', 'Ece saate baktı, sonra sana. Kaşının biri kalktı.', 'Ece defterine bir şey yazıyor. Uzanıp bakacaktın, kapattı.', 'Ece yan masadaki oyuna bakıyor. Yüzünden kimin kazandığı belli.'];
const KUSKEN = ['Ece’nin her zamanki sandalyesi boş.', 'Seyirci sırasına baktın. Bakmayacaktın.'];
const biri = l => l[Math.floor(Math.random() * l.length)];
// masalar: aynı turdaki öteki eşleşmeler [[ad, ad]]; bilgi: turnuvanın yeriyle ilgili sözler
export function gezinti({ masalar, bilgi, kus, takim, tahtaAdi, kapaninca }) {
  const saat = e('p.gezSaat', { role: 'status' }), soz = e('p.gezSoz', { 'aria-live': 'polite' }), yer = e('div.gezTahta'), torba = {};
  const cek = (ad, l) => { if (!torba[ad]?.length) torba[ad] = [...l].sort(() => Math.random() - .5); return torba[ad].pop(); };
  const yan = () => { const [a, b] = cek('masa', masalar), o = ornekAcilis(), kutu = e('div#tahta', { role: 'img', 'aria-label': `Yan masa: ${o.ad}` }); kutu.dataset.tahta = tahtaAdi; yer.replaceChildren(kutu); const t = new Tahta(kutu); t.takim = takim; t.kur(dizi(o.hamleler)); kutu.inert = true; soz.textContent = `${a} ile ${b}. Tahtada ${o.ad} var.`; };
  const cevre = () => { yer.replaceChildren(); soz.textContent = cek('salon', [...SALON, ...bilgi]); };
  const d = e('dialog.gezinti', { 'aria-label': 'Salonda dolaşıyorsun' }, e('h2', {}, 'Salondasın'), saat, yer, soz, e('div.sira', {}, dugme('Yan masa', yan), dugme('Çevre', cevre), dugme('Ece', () => { yer.replaceChildren(); soz.textContent = kus ? biri(KUSKEN) : cek('ece', ECE); })), e('div.sira', {}, dugme('Masaya dön', () => d.close(), 'ana')));
  d.addEventListener('close', () => { d.remove(); kapaninca(); }); document.body.append(d); d.showModal(); cevre();
  return { kapat: () => { if (d.open) d.close(); }, saat: s => { saat.textContent = s; } };
}
// Turnuvada o turun gerçek eşleşmeleri, puanlı oyunda salondaki başka oyuncular
export function yanMasalar(t, rakipId) {
  if (t) return t.turlar[t.tur].filter(c => !c.includes(0)).map(c => c.map(i => rakip(t.oyuncular[i].id).ad));
  const l = RAKIPLER.filter(r => r.id !== rakipId && r.id !== 'koray').sort(() => Math.random() - .5); return [[l[0].ad, l[1].ad], [l[2].ad, l[3].ad], [l[4].ad, l[5].ad]];
}
