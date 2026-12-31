// Fotoğraf listesi ve yeni fotoğraf alma.
import { e, svg, dugme, bildir, pencere, sor, alanGir } from './arac.js'; import * as depo from './depo.js'; import { exifOku, odak, mercekAdi } from './exif.js'; import { tarihYaz } from './bicim.js';
const ENCOK = 3200;

// Dosyayı açar, küçültür, kamera bilgisini okur. Hiçbir yere kaydetmez.
export async function resimAc(dosya) {
  if (!dosya) return null; if (dosya.type && !dosya.type.startsWith('image/')) throw new Error('Bu dosya fotoğraf değil.'); if (dosya.size > 80e6) throw new Error('Dosya çok büyük (en fazla 80 MB).');
  const x = exifOku(await dosya.arrayBuffer()), u = URL.createObjectURL(dosya), r = new Image(); r.src = u;
  try { await r.decode(); } catch { URL.revokeObjectURL(u); throw new Error('Fotoğraf açılamadı. JPG olarak kaydedip yeniden dene.'); }
  const o = Math.min(1, ENCOK / Math.max(r.naturalWidth, r.naturalHeight)), w = Math.round(r.naturalWidth * o), h = Math.round(r.naturalHeight * o); if (Math.min(w, h) < 200) { URL.revokeObjectURL(u); throw new Error('Fotoğraf ölçü almak için çok küçük.'); }
  const t = e('canvas', { width: w, height: h }), c = t.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(r, 0, 0, w, h); URL.revokeObjectURL(u); return { t, w, h, x, od: odak(x, r.naturalWidth, r.naturalHeight), kam: mercekAdi(x, r.naturalWidth, r.naturalHeight) };
}
export async function fotoAl(dosya, ek = {}) {
  const a = await resimAc(dosya); if (!a) return null; const { t, w, h, x, od, kam } = a, tanim = kam ? depo.ayar().kameralar.find(k => k.kam === kam) : null;
  // Yeniden kaydedilen kopyada konum ve cihaz bilgisi kalmaz.
  const b = await new Promise(ok => t.toBlob(ok, 'image/jpeg', .92)); if (!b) throw new Error('Fotoğraf işlenemedi, bellek yetmemiş olabilir.');
  const f = depo.fotoDuzelt({ id: depo.kimlik(), ad: 'Fotoğraf ' + new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }), yer: '', tarih: x.tarih || new Date().toISOString(), olusma: Date.now(), w, h, f35: od.f35, fGuven: od.fGuven, fBilgi: od.bilgi, kam, tanim, ref: null, olculer: [], ozet: '', ...ek });
  const k = e('canvas', { width: Math.round(w * 480 / Math.max(w, h)), height: Math.round(h * 480 / Math.max(w, h)) }); k.getContext('2d').drawImage(t, 0, 0, k.width, k.height); t.width = 0;
  await depo.fotoYaz(f, b, await new Promise(ok => k.toBlob(ok, 'image/jpeg', .8))); navigator.storage?.persist?.().catch(() => {}); return f.id;
}
const al = async (is, git) => { const b = e('div', { class: 'bekle', role: 'status' }, 'Fotoğraf hazırlanıyor'); document.body.append(b); try { const id = await is(); if (id) git('foto/' + id); } catch (h) { bildir(h.name === 'QuotaExceededError' ? 'Telefonda yer kalmamış, fotoğraf kaydedilemedi.' : h.message); } finally { b.remove(); } };
export const sec = (git, cek) => { const g = e('input', { type: 'file', accept: 'image/*', capture: cek ? 'environment' : null, hidden: true, onchange: () => { al(() => fotoAl(g.files[0]), git); g.remove(); } }); document.body.append(g); g.click(); };
export const ornek = git => al(async () => { const y = await fetch('ornek/cephe.jpg'); if (!y.ok) throw new Error('Örnek fotoğraf yüklenemedi.'); return fotoAl(new File([await y.blob()], 'cephe.jpg', { type: 'image/jpeg' }), { ad: 'Örnek cephe', ornek: true }); }, git);
export const paylasilan = git => al(async () => { const c = await caches.open('mira-gelen'), y = await c.match('gelen'); if (!y) return null; await c.delete('gelen'); return fotoAl(new File([await y.blob()], 'gelen', { type: y.headers.get('content-type') || 'image/jpeg' })); }, git);

// Soldaki mira: rakamlar gerçek mirada olduğu gibi yerden yukarı büyür.
function cetvel() {
  const D = 96, k = e('div', { class: 'cetvel', 'aria-hidden': 'true' }), ciz = () => { const h = k.clientHeight, n = Math.ceil(h / D) + 1; if (+k.dataset.n === n) return; k.dataset.n = n; const s = svg('svg', { width: 44, height: n * D });
    for (let i = 0; i < n; i++) { const y = (n - 1 - i) * D, c = D / 10, r = i % 20 < 10 ? 'k' : 's', q = (a, b, w, t) => s.append(svg('rect', { x: a, y: y + b * c, width: w, height: t * c, class: r })); q(0, 5, 9, 5); q(9, 5, 13, 1); q(9, 7, 13, 1); q(9, 9, 13, 1); q(22, 4, 13, 1); q(22, 2, 13, 1); q(22, 0, 13, 1); s.append(svg('text', { x: 14, y: y + 4 * c, class: r + 'y', 'text-anchor': 'middle' }, String(i).padStart(2, '0'))); }
    k.replaceChildren(s); }; new ResizeObserver(ciz).observe(k); return k;
}

export async function liste(ekran, git) {
  const f = await depo.fotolar(), grup = new Map(); for (const x of f) { const k = x.yer || ''; grup.has(k) ? grup.get(k).push(x) : grup.set(k, [x]); }
  const url = [], kart = x => { const r = e('img', { alt: '', width: 96, height: 96, loading: 'lazy' }); depo.kucuk(x.id).then(b => { if (b) { const u = URL.createObjectURL(b); url.push(u); r.src = u; } });
    return e('li', {}, e('button', { type: 'button', class: 'foto', onclick: () => git('foto/' + x.id) }, r, e('span', {}, e('b', {}, x.ad), e('small', {}, x.ref ? x.ozet || 'Ölçü alınmadı' : 'Ölçek girilmedi'), e('small', { class: 'soluk' }, tarihYaz(x.tarih)))), dugme('', async () => { if (await sor('Fotoğrafı sil', `“${x.ad}” ve üzerindeki bütün ölçüler silinecek. Geri alınamaz.`, 'Sil', true)) { await depo.fotoSil(x.id); git('', true); } }, { class: 'ikon', simge: 'sil', etiket: x.ad + ' sil' })); };
  ekran.replaceChildren(e('div', { class: 'giris' }, cetvel(), e('div', { class: 'sutun' },
    e('header', { class: 'tepe' }, e('h1', {}, 'Mira'), dugme('', () => git('ayar'), { class: 'ikon', simge: 'ayar', etiket: 'Ayarlar' })),
    dugme('Fotoğraf çek', () => sec(git, true), { class: 'dugme ana buyuk', simge: 'foto' }), dugme('Galeriden seç', () => sec(git), { class: 'dugme genis', simge: 'galeri' }),
    f.length ? [...grup].map(([y, l]) => e('section', {}, e('h2', {}, y || (grup.size > 1 ? 'Yeri yazılmamış' : 'Fotoğraflar')), e('ul', { class: 'fotolar' }, l.map(kart)))) :
      e('section', { class: 'bos' }, e('p', {}, 'Fotoğrafta ölçüsünü bildiğin bir şey olsun: enini metreyle ölçtüğün bir pencere, o yoksa duvara yapıştırılmış bir A4 kâğıt. Mira aynı yüzeydeki öbür uzunlukları ve alanları bundan hesaplar.')),
    f.some(x => x.ornek) ? null : e('section', { class: 'ornek' }, e('img', { src: 'ornek/kucuk.jpg', alt: 'Üzerinde kâğıt, pencere ve kapı olan bir cephe', width: 640, height: 400 }), e('div', {}, e('h2', {}, 'Örnek cephede dene'), e('p', {}, 'Pencerenin eni 120 cm. Köşelerini işaretle, enini yaz, sonra kapıyı ölç. Gerçeği 90 × 210 cm; ne kadar şaştığını gör.'), dugme('Örneği aç', () => ornek(git)))),
    dugme('İyi ölçü nasıl alınır?', nasil, { class: 'bag', simge: 'soru' }), depo.ayar().kameralar.length ? null : dugme('Telefonunun kamerasını tanıt', () => git('tanit'), { class: 'bag', simge: 'foto' }))));
  return () => url.forEach(u => URL.revokeObjectURL(u));
}

export const nasil = () => pencere('İyi ölçü nasıl alınır?', () => [
  e('ol', { class: 'adimlar' },
    e('li', {}, e('b', {}, 'Bildiğin ölçü ne kadar büyükse sonuç o kadar iyi. '), 'Örnek cephede kâğıtla 1 metrede ±7 cm, pencerenin eniyle ±1,5 cm, hem eni hem boyuyla ±0,7 cm çıkıyor.'),
    e('li', {}, e('b', {}, 'Aynı yüzey. '), 'Ölçek hangi duvardaysa yalnız o duvar ölçülür. Öne çıkan saksı, geriye çekilmiş pencere ya da yan duvar yanlış çıkar. İçeri girintili bir şeyin derinliğini ölçünün ayarından yazabilirsin.'),
    e('li', {}, e('b', {}, 'Ana kamera, 1x. '), 'Geniş açı kenarları büker. Fotoğrafı kırpma; WhatsApp’tan gelen fotoğrafta kamera bilgisi silinmiş olur, hata payı büyür.'),
    e('li', {}, e('b', {}, 'Telefonunu tanıt. '), 'Bir kapıyı birkaç açıdan çekersin, Mira kameranın gerçek odağını öğrenir. Tek kenarını bildiğin ölçülerde pay küçülür. Ayarlar’da.'),
    e('li', {}, e('b', {}, 'Büyüteçle oturt. '), 'Noktayı koyup parmağını yavaş oynat. İki parmakla yakınlaştır.'),
    e('li', {}, e('b', {}, 'Bir uzunluğu elle ölç, karşılaştır. '), 'Ölçünün altına gerçeğini yazarsan farkı görürsün, istersen hesaba da katılır.')),
  e('p', {}, '± değeri köşe, kamera ve işaret hatalarından hesaplanır; yaklaşık yüzde 95 güvenlidir. Yüzeyin düz olmamasını ve yanlış yüzeyi bilemez. Sipariş, imalat ve hakediş ölçüsünü metreyle doğrula.')]);
