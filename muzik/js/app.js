import * as D from './depo.js';
import { RENK, sure, sureYazi, mb, dosyaAdi, sesMi, adSirasi, olc, deger, karistir, komsu, bolum, satirlar, zamanli, dizeNo, dizeSuresi, yedekYap, yedekOku } from './hesap.js';
import { albumDosyasi, albumAc, zipMi, temizAd, uzanti } from './paylas.js';
import { kazancOku, yuksekMi, vokalKalan } from './vokal.js';
import { eksikBoy, modelIndir, ayirma, ekranKarti } from './karaoke.js';
import { resim, manzara, kucult, HAZIR, SICAK, hazirAl } from './resim.js';
import { halka, yorunge, cizgi, cubuk, tane } from './cizim.js';

const $ = id => document.getElementById(id), ses = $('ses');
const IK = { nota: 'M9 5l11-2v12.5a3 3 0 1 1-1.6-2.65V6.9l-7.8 1.42v9.18a3 3 0 1 1-1.6-2.65z', geri: 'M15.5 4 7.5 12l8 8 1.6-1.6L10.7 12l6.4-6.4z', asagi: 'M4 8.5l8 8 8-8L18.400 6.900 12 13.300 5.600 6.900z', arti: 'M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7z', menu: 'M12 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm0 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm0 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  oynat: 'M7 4l14 8-14 8z', dur: 'M6 4h4v16H6zM14 4h4v16h-4z', once: 'M5 5h3v14H5zM20 5v14L9 12z', sonra: 'M16 5h3v14h-3zM4 5v14l11-7z', tut: 'M5 8h14v2H5zm0 6h14v2H5z',
  karis: 'M16 3l5 4-5 4V8h-1.500L7.500 18H3v-2h3.400L13.400 6H16zM3 6h4.500l2 2.900-1.300 1.700L6.400 8H3zM16 13l5 4-5 4v-3h-2.500l-2.200-3.100 1.200-1.800L14.500 16H16z', tekrar: 'M17 2l4 4-4 4V7H6v5H4V5h13zM7 22l-4-4 4-4v3h11v-5h2v7H7z', tek: 'M17 2l4 4-4 4V7H6v5H4V5h13zM7 22l-4-4 4-4v3h11v-5h2v7H7zM11 9h2v6h-2z' };
const ikon = ad => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(s.namespaceURI, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', IK[ad]); s.append(p); return s; };
// Kullanıcıdan gelen yazılar hep metin olarak eklenir, HTML olarak yorumlanmaz.
const h = (tag, oz = {}, ...c) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(oz)) if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'o') e.style.setProperty('--o', v); else if (v === true) e.setAttribute(k, ''); else if (v !== false && v != null) e.setAttribute(k, v); e.append(...c.flat().filter(x => x != null && x !== false)); return e; };
const ik = (ad, etiket, fn, sinif = '') => h('button', { class: 'ik ' + sinif, 'aria-label': etiket, onclick: fn }, ikon(ad));
const dug = (yazi, fn, sinif = '') => h('button', { class: 'd ' + sinif, type: 'button', onclick: fn }, yazi);
const yor = a => { const c = h('canvas', { 'aria-hidden': 'true' }); c.ciz = () => yorunge(c, RENK[a.renk], a.sira.length, a.sira.indexOf(simdi)); return c; };
const isik = renk => h('i', { class: 'isik', o: RENK[renk] || RENK[0] });
const al = (k, v) => { try { if (v === undefined) return localStorage.getItem('muzigim.' + k); localStorage.setItem('muzigim.' + k, v); } catch { return null; } };
let bz; const bildir = m => { $('bildirim').textContent = m; $('bildirim').classList.add('var'); clearTimeout(bz); bz = setTimeout(() => $('bildirim').classList.remove('var'), 4500); };

let albumler = [], sarkilar = new Map(); const kapaklar = new Map(); // albüm kimliği → resmin adresi
async function kapakYukle(id) { let y = null; try { const b = await D.dosya('kapak:' + id); if (b) y = URL.createObjectURL(b); } catch { /* okunamayan kapak atlanır */ } const e = kapaklar.get(id); if (e) URL.revokeObjectURL(e); y ? kapaklar.set(id, y) : kapaklar.delete(id); }
const albumu = id => albumler.find(a => a.sira.includes(id));

/* ---------- pencere ---------- */
const pen = $('pencere');
const kapa = () => pen.close();
function pencere(baslik, ...ic) { $('bildirim').classList.remove('var'); pen.replaceChildren(h('h2', { tabindex: '-1' }, baslik), ...ic.flat()); if (!pen.open) pen.showModal(); pen.scrollTop = 0; }
pen.addEventListener('click', e => { if (e.target === pen) kapa(); });
const alan = (ad, el) => h('label', { class: 'al' }, ad, el);
function sor(baslik, metin, evet, fn) { const hata = h('p', { class: 'hata' }), b = dug(evet, async () => { b.disabled = true; try { await fn(); kapa(); } catch { hata.textContent = 'Silinemedi, tekrar dene.'; b.disabled = false; } }, 'sil'); pencere(baslik, h('p', { class: 'soluk' }, metin), hata, h('div', { class: 'sira' }, b, dug('Vazgeç', kapa))); }

function albumPen(a, sonra) {
  const ad = h('input', { id: 'aAd', maxlength: 120, autocomplete: 'off', value: a?.ad || '' }), yil = h('input', { id: 'aYil', inputmode: 'numeric', maxlength: 4, autocomplete: 'off', value: a ? a.yil : new Date().getFullYear() }), hata = h('p', { class: 'hata' });
  const sec = a ? a.renk : albumler.length % RENK.length, adlar = ['Mavi', 'Turuncu', 'Sarı', 'Pembe', 'Turkuaz', 'Kırmızı', 'Beyaz', 'Yeşil'];
  const renk = h('fieldset', {}, h('legend', {}, 'Işığın rengi'), h('div', { class: 'renk' }, RENK.map((_, i) => h('label', {}, h('input', { type: 'radio', name: 'renk', value: i, checked: i === sec, 'aria-label': adlar[i] }), isik(i)))));
  const kaydet = async e => { e.preventDefault(); if (!ad.value.trim()) { hata.textContent = 'Albüme bir ad yaz.'; ad.focus(); return; }
    const y = { ...(a || { id: D.kimlik(), sira: [], zaman: Date.now() }), ad: ad.value.trim(), yil: yil.value.replace(/\D/g, ''), renk: +renk.querySelector(':checked').value };
    try { await D.yaz('album', y); } catch { hata.textContent = 'Kaydedilemedi, tekrar dene.'; return; }
    if (a) Object.assign(a, y); else albumler.push(y); kapa(); goster(); calarYaz(); if (sonra) sonra(y); };
  pencere(a ? 'Albümü düzenle' : 'Yeni albüm', h('form', { onsubmit: kaydet }, alan('Ad', ad), alan('Yıl', yil), renk, hata, h('div', { class: 'sira' }, h('button', { class: 'd dolu' }, 'Kaydet'), dug('Vazgeç', kapa),
    a && dug('Albümü sil', () => sor('Albüm silinsin mi?', a.sira.length ? `“${a.ad}” ve içindeki ${a.sira.length} şarkı bu uygulamadan silinecek. Telefonundaki asıl dosyalara dokunulmaz.` : `“${a.ad}” silinecek.`, 'Evet, sil', async () => {
      await D.sil(a.sira, a, true); if (a.sira.includes(simdi)) durdur(); a.sira.forEach(x => sarkilar.delete(x)); albumler = albumler.filter(x => x !== a); await kapakYukle(a.id); location.hash = ''; goster(); }), 'sil')))); ad.focus();
}
function sarkiPen(s) {
  const a = albumu(s.id), ad = h('input', { id: 'sAd', maxlength: 200, autocomplete: 'off', value: s.ad }), soz = h('textarea', { id: 'sSoz', maxlength: 50000 }), hata = h('p', { class: 'hata' }), yer = h('select', { id: 'sAlb' }, albumler.map(x => h('option', { value: x.id, selected: x === a }, x.ad))); soz.value = s.soz || '';
  const enstG = h('input', { type: 'file', accept: 'audio/*,.mp3,.m4a,.wav', id: 'enstSec', hidden: true }), enst = h('span', {}, dug('Sözsüz kayıt ekle', () => enstG.click()), enstG), enstSil = dug('Sözsüz kaydı kaldır', () => enstKoy(null), 'sil'); enstSil.hidden = true; D.dosya('muzik:' + s.id).then(b => { enstSil.hidden = !b; }).catch(() => {});
  const enstKoy = async f => { try { if (f) await sureBul(f); } catch { hata.textContent = 'Bu ses dosyası açılamadı.'; return; } try { await D.ekYaz('muzik', s.id, f); } catch { hata.textContent = 'Kaydedilemedi, yer kalmamış olabilir.'; return; } const k = adresler.get('k:' + s.id); if (k && !(mod === 'k' && simdi === s.id)) { URL.revokeObjectURL(k); adresler.delete('k:' + s.id); } enstSil.hidden = !f; hata.textContent = ''; bildir(f ? 'Sözsüz kayıt eklendi, karaokede kullanılacak' : 'Sözsüz kayıt kaldırıldı'); };
  enstG.onchange = () => { const f = enstG.files[0]; enstG.value = ''; if (f) enstKoy(f); };
  const kaydet = async e => { e.preventDefault(); const y = { ...s, ad: ad.value.trim() || s.ad, soz: soz.value }, b = albumler.find(x => x.id === yer.value);
    const as = a.sira.filter(x => x !== s.id), bs = b === a ? null : [...b.sira, s.id];
    try { await D.islem(['sarki', 'album'], 'readwrite', t => { t.objectStore('sarki').put(y); if (bs) { t.objectStore('album').put({ ...a, sira: as }); t.objectStore('album').put({ ...b, sira: bs }); } }); } catch { hata.textContent = 'Kaydedilemedi, tekrar dene.'; return; }
    Object.assign(s, { ad: y.ad, soz: y.soz }); if (bs) { a.sira = as; b.sira = bs; if (s.id === simdi) kuyrukKur(); } kapa(); goster(); calarYaz(); };
  pencere('Şarkı', h('form', { onsubmit: kaydet }, alan('Ad', ad), alan('Albüm', yer), alan('Sözler', soz), h('p', { class: 'soluk', id: 'enstYazi' }, 'Karaoke için sözsüz kaydın varsa ekle; en temiz sonucu o verir.'), h('div', { class: 'sira' }, enst, enstSil), hata, h('div', { class: 'sira' }, h('button', { class: 'd dolu' }, 'Kaydet'), dug('Vazgeç', kapa),
    dug('Şarkıyı sil', () => sor('Şarkı silinsin mi?', `“${s.ad}” bu uygulamadan silinecek. Telefonundaki asıl dosyaya dokunulmaz.`, 'Evet, sil', async () => { const y = { ...a, sira: a.sira.filter(x => x !== s.id) }; await D.sil([s.id], y); if (simdi === s.id) durdur(); a.sira = y.sira; sarkilar.delete(s.id); if (simdi) kuyrukKur(); goster(); }), 'sil'))));
}

/* ---------- ekleme ---------- */
const sureBul = b => new Promise((res, rej) => { const a = new Audio(), u = URL.createObjectURL(b), z = setTimeout(() => bit(rej), 15000); const bit = (f, v) => { clearTimeout(z); a.onloadedmetadata = a.onerror = null; a.removeAttribute('src'); a.load(); URL.revokeObjectURL(u); f(v); }; a.preload = 'metadata'; a.onloadedmetadata = () => bit(res, Number.isFinite(a.duration) ? a.duration : 0); a.onerror = () => bit(rej); a.src = u; });
const yerHatasi = async (e, b) => { const k = await D.kalanYer(); return e?.name === 'QuotaExceededError' || (k !== null && b.size > k) ? `yer yetmedi (dosya ${mb(b.size)}${k !== null ? `, kalan ${mb(k)}` : ''})${/wav|flac/i.test(b.type) ? '. MP3 hâlini dene' : ''}` : 'kaydedilemedi'; };
async function ekle(a, liste) { // liste: {blob, ad, soz, kaynak}
  try { await navigator.storage?.persist?.(); } catch { /* izin verilmezse de çalışır */ }
  let tamam = 0; const sorun = [];
  for (const [i, x] of liste.entries()) {
    bildir(`Ekleniyor: ${i + 1} / ${liste.length}`); let sn;
    try { const b = await x.blob(); if (!b) throw 0; try { sn = await sureBul(b); } catch { sorun.push(`${x.ad}: bu ses dosyası açılamadı`); continue; }
      const s = { id: D.kimlik(), ad: x.ad.slice(0, 200), soz: x.soz || '', sure: sn, kaynak: x.kaynak || '', zaman: x.zaman };
      try { await D.sarkiEkle(s, b, { ...a, sira: [...a.sira, s.id] }); } catch (e) { sorun.push(`${x.ad}: ${await yerHatasi(e, b)}`); continue; }
      a.sira.push(s.id); sarkilar.set(s.id, s); tamam++; if (simdi && albumu(simdi) === a) kuyrukKur(); goster(); olcumSirasi();
    } catch { sorun.push(`${x.ad}: dosya okunamadı`); }
  }
  if (sorun.length) pencere(tamam ? `${tamam} şarkı eklendi, ${sorun.length} tanesi eklenemedi` : 'Şarkı eklenemedi', sorun.map(m => h('p', {}, m)), h('div', { class: 'sira' }, dug('Tamam', kapa, 'dolu')));
  else bildir(`${tamam} şarkı eklendi`);
}
function dosyaSec(a) { const g = h('input', { type: 'file', multiple: true, accept: 'audio/*,.mp3,.m4a,.wav,.aac,.ogg,.opus,.flac', hidden: true, id: 'dosyaSec' }); $('dosyaSec')?.remove(); document.body.append(g); g.onchange = () => { const l = [...g.files]; g.remove(); if (l.length) ekle(a, l.map(f => ({ blob: async () => f, ad: dosyaAdi(f.name) }))); }; g.click(); }
/* klasörden ekleme: seçilen klasör hatırlanır, sonraki sefer yalnız yeni şarkılar listelenir. Klasöre hiçbir şey yazılmaz. */
async function klasorTara(k, yol = '', d = 0, l = []) {
  for await (const x of k.values()) { if (l.length >= 3000) break; if (x.kind === 'directory') { if (d < 5 && !x.name.startsWith('.')) try { await klasorTara(x, yol ? `${yol}/${x.name}` : x.name, d + 1, l); } catch { /* izin verilmeyen alt klasör atlanır */ } } else if (sesMi(x.name)) try { l.push({ f: await x.getFile(), yol }); } catch { /* okunamadı */ } }
  return l;
}
async function klasorSec(a, yeniden = false) {
  if (!window.showDirectoryPicker) { // eski tarayıcı
    const g = h('input', { type: 'file', multiple: true, webkitdirectory: '', hidden: true, id: 'klasorSec' }); $('klasorSec')?.remove(); document.body.append(g);
    g.onchange = () => { const l = [...g.files].filter(f => sesMi(f.name, f.type)).map(f => { const y = (f.webkitRelativePath || '').split('/'); return { f, yol: y.slice(1, -1).join('/'), kok: y.length > 1 ? y[0] : '' }; }); g.remove(); klasorPen(a, l, l[0]?.kok || 'Klasör', false); }; g.click(); return;
  }
  let k = null; try { if (!yeniden) { k = await D.dosya('klasor'); if (k && await k.queryPermission({ mode: 'read' }) !== 'granted' && await k.requestPermission({ mode: 'read' }) !== 'granted') k = null; } } catch { k = null; }
  try { if (!k) { k = await window.showDirectoryPicker({ id: 'muzik', mode: 'read', startIn: 'music' }); D.hamYaz('klasor', k).catch(() => {}); } }
  catch (e) { if (e.name !== 'AbortError') bildir('Klasör açılamadı. “Şarkı ekle” ile dosyaları seçebilirsin.'); return; }
  bildir('Klasöre bakılıyor'); try { await klasorPen(a, await klasorTara(k), k.name, true); } catch { await D.hamYaz('klasor', null).catch(() => {}); bildir('Klasör okunamadı, taşınmış olabilir. Yeniden seç.'); }
}
async function klasorPen(a, l, ad, secilir) {
  const boylar = new Set(); for (const id of sarkilar.keys()) { const b = await D.dosya(id); if (b) boylar.add(b.size); } // aynı boydaki ses dosyası zaten eklenmiş sayılır
  const yeni = l.filter(x => x.f.size && !boylar.has(x.f.size)).sort((x, y) => y.f.lastModified - x.f.lastModified), baska = secilir && dug('Başka klasör', () => { kapa(); klasorSec(a, true); });
  if (!yeni.length) return pencere(ad, h('p', { class: 'soluk' }, l.length ? 'Bu klasördeki şarkıların hepsi zaten burada.' : 'Bu klasörde ses dosyası bulunamadı.'), h('div', { class: 'sira' }, dug('Tamam', kapa, 'dolu'), baska));
  const hedef = h('select', { id: 'kAlb' }, albumler.map(x => h('option', { value: x.id }, x.ad)), h('option', { value: '' }, `Yeni albüm: ${ad}`)); hedef.value = a ? a.id : '';
  const kut = yeni.map(x => { const g = h('input', { type: 'checkbox', onchange: () => say() }); return { x, g, el: h('label', { class: 'sec' }, g, h('span', {}, dosyaAdi(x.f.name), h('small', {}, [x.yol, mb(x.f.size)].filter(Boolean).join(', ')))) }; });
  const ekleB = dug('Ekle', async () => {
    const s = kut.filter(k => k.g.checked).map(k => k.x).sort((x, y) => adSirasi(x.f.name, y.f.name)); if (!s.length) return; ekleB.disabled = true; let b = albumler.find(x => x.id === hedef.value);
    if (!b) { b = { id: D.kimlik(), ad: ad.slice(0, 120), yil: String(new Date().getFullYear()), renk: albumler.length % RENK.length, sira: [], zaman: Date.now() }; try { await D.yaz('album', b); } catch { ekleB.disabled = false; bildir('Kaydedilemedi, yer kalmamış olabilir.'); return; } albumler.push(b); }
    kapa(); git(b); await ekle(b, s.map(x => ({ blob: async () => x.f, ad: dosyaAdi(x.f.name) })));
  }, 'dolu'), hepsi = dug('Hepsini seç', () => { const v = kut.some(k => !k.g.checked); for (const k of kut) k.g.checked = v; say(); });
  function say() { const s = kut.filter(k => k.g.checked); ekleB.disabled = !s.length; ekleB.textContent = s.length ? `${s.length} şarkıyı ekle, ${mb(s.reduce((t, k) => t + k.x.f.size, 0))}` : 'Ekle'; hepsi.textContent = s.length === kut.length ? 'Seçimi kaldır' : 'Hepsini seç'; }
  pencere(ad, h('p', { class: 'soluk' }, `${yeni.length} yeni şarkı, en yenisi üstte. Eklenenler uygulamaya kopyalanır, klasördekiler yerinde kalır.`), alan('Hangi albüme', hedef), h('div', { class: 'sira' }, hepsi, baska), h('div', { class: 'liste' }, kut.map(k => k.el)), h('div', { class: 'sira yapis' }, ekleB, dug('Vazgeç', kapa))); say();
}
async function ilmekPen() {
  const il = await D.ilmek(); let l = []; try { l = il ? await il.sarkilar() : []; } catch { l = []; }
  const alinan = new Set([...sarkilar.values()].map(s => s.kaynak)); const yeni = l.filter(x => !alinan.has('ilmek:' + x.id));
  if (!yeni.length) { il?.kapat(); return pencere('İlmek’ten aktar', h('p', { class: 'soluk' }, l.length ? 'İlmek’teki sesli şarkıların hepsi zaten burada.' : 'Bu tarayıcıda İlmek’e yüklenmiş sesli şarkı bulunamadı. İlmek’i başka bir tarayıcıda kullanıyorsan bu uygulamayı da orada aç.'), h('div', { class: 'sira' }, dug('Tamam', kapa, 'dolu'))); }
  const hedef = h('select', { id: 'iAlb' }, h('option', { value: '' }, 'Yeni albüm: İlmek'), albumler.map(a => h('option', { value: a.id }, a.ad)));
  const kut = yeni.map(x => { const g = h('input', { type: 'checkbox', checked: true }); return { x, g, el: h('label', { class: 'sec' }, g, h('span', {}, String(x.title || 'Adsız şarkı'))) }; });
  pencere('İlmek’ten aktar', h('p', { class: 'soluk' }, 'Şarkılar sözleriyle kopyalanır. İlmek’teki kayıtların yerinde kalır, bu yüzden telefonda iki kat yer tutar.'), alan('Hangi albüme', hedef), h('div', { class: 'sira' }), kut.map(k => k.el), h('div', { class: 'sira' }, dug('Aktar', async () => {
    const sec = kut.filter(k => k.g.checked).map(k => k.x); if (!sec.length) return; let a = albumler.find(q => q.id === hedef.value);
    if (!a) { a = { id: D.kimlik(), ad: 'İlmek', yil: '', renk: albumler.length % RENK.length, sira: [], zaman: Date.now() }; try { await D.yaz('album', a); } catch { return bildir('Albüm kaydedilemedi, tekrar dene.'); } albumler.push(a); }
    kapa(); location.hash = 'a-' + a.id; await ekle(a, sec.map(x => ({ blob: () => il.ses(x.audio), ad: String(x.title || 'Adsız şarkı'), soz: typeof x.lyrics === 'string' ? x.lyrics : '', kaynak: 'ilmek:' + x.id }))); il.kapat(); }, 'dolu'), dug('Vazgeç', kapa)));
}

/* ---------- yedek ---------- */
async function menuPen() {
  const k = await D.kalanYer(), durum = h('p', { class: 'hata', role: 'status' });
  const g = h('input', { type: 'file', hidden: true, id: 'yedekSec' }); g.onchange = async () => { const f = g.files[0]; if (!f) return; durum.textContent = 'Geri yükleniyor…';
    try { if (await zipMi(f)) { await albumAl(await albumAc(f)); return; } const y = await yedekOku(f), var_ = new Set(sarkilar.keys()); let n = 0;
      for (const a of y.albumler) { let m = albumler.find(x => x.id === a.id); if (!m) { m = { ...a, sira: [] }; await D.yaz('album', m); albumler.push(m); }
        for (const id of a.sira) if (!var_.has(id)) { const { sarki, blob } = y.sarkilar.find(x => x.sarki.id === id); await D.sarkiEkle(sarki, blob, { ...m, sira: [...m.sira, id] }); m.sira.push(id); sarkilar.set(id, sarki); n++; } }
      for (const r of y.resimler) if (sarkilar.has(r.id) || albumler.some(a => a.id === r.id)) { if (!await D.dosya(r.cins + ':' + r.id)) { await D.ekYaz(r.cins, r.id, r.blob); if (r.cins === 'kapak') await kapakYukle(r.id); } } resimTur++;
      goster(); olcumSirasi(); durum.textContent = n ? `${n} şarkı geri yüklendi.` : 'Yedekteki şarkıların hepsi zaten burada.';
    } catch (e) { goster(); durum.textContent = e?.name === 'QuotaExceededError' ? 'Yer yetmedi; bir kısmı yüklenmiş olabilir.' : e?.message || 'Geri yüklenemedi.'; } g.value = ''; };
  pencere('Aktar ve yedekle', h('p', { class: 'soluk' }, 'Şarkıların yalnızca bu telefonda durur. Tarayıcı verisi silinirse kaybolur; ara ara yedek al.', k !== null ? ` Kalan yer: ${mb(k)}.` : ''), durum, h('div', { class: 'sira' }, dug('Klasörden ekle', () => klasorSec(null)), dug('İlmek’ten şarkı aktar', ilmekPen), dug('Yedeği indir', async () => {
    if (!sarkilar.size) { durum.textContent = 'Yedeklenecek şarkı yok.'; return; } durum.textContent = 'Yedek hazırlanıyor…';
    try { const l = [...sarkilar.values()], f = []; for (const s of l) f.push(await D.dosya(s.id)); const rs = []; for (const { id } of [...albumler, ...l]) { const blob = await D.dosya('resim:' + id); if (blob) rs.push({ id, blob, cins: 'resim' }); for (const cins of ['kapak', 'muzik']) { const k = await D.dosya(cins + ':' + id); if (k) rs.push({ id, blob: k, cins }); } } const t = new Date(), u = URL.createObjectURL(yedekYap(albumler, l, f, rs)), p = n => String(n).padStart(2, '0');
      const b = h('a', { href: u, download: `tini-yedek-${t.getFullYear()}-${p(t.getMonth() + 1)}-${p(t.getDate())}.muzigim` }); document.body.append(b); b.click(); b.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e5); durum.textContent = 'Yedek İndirilenler klasörüne kaydediliyor.';
    } catch { durum.textContent = 'Yedek alınamadı.'; } }), dug('Yedek ya da albüm dosyası aç', () => g.click()), dug('Kapat', kapa)), g);
}

async function albumAl(y) { // paylaşılan albüm yeni albüm olarak eklenir; daha önce alınan şarkılar atlanır
  const var_ = new Set([...sarkilar.values()].flatMap(s => [s.kaynak, 'paylasim:' + s.id])), l = y.sarkilar.filter(s => !var_.has(s.kaynak)); if (!l.length) return pencere('Albüm zaten burada', h('p', { class: 'soluk' }, `“${y.ad}” içindeki şarkıların hepsi daha önce eklenmiş.`), h('div', { class: 'sira' }, dug('Tamam', kapa, 'dolu')));
  const a = { id: D.kimlik(), ad: y.ad, yil: y.yil, renk: RENK[y.renk] ? y.renk : 0, sira: [], zaman: Date.now() }; await D.yaz('album', a); albumler.push(a); if (y.kapak) try { await D.kapakYaz(a.id, await kucult(y.kapak)); await kapakYukle(a.id); } catch { /* bozuk kapak albümü engellemez */ }
  kapa(); git(a); await ekle(a, l.map(s => ({ blob: async () => s.blob, ad: s.ad, soz: s.soz, zaman: s.zaman, kaynak: s.kaynak })));
}

/* ---------- paylaşma ve kapak ---------- */
const indir = (b, ad) => { const u = URL.createObjectURL(b), e = h('a', { href: u, download: ad }); document.body.append(e); e.click(); e.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e5); };
async function paylasPen(a) {
  const durum = h('p', { class: 'hata', role: 'status' }, 'Albüm dosyası hazırlanıyor…'), dg = h('div', { class: 'sira' }, dug('Kapat', kapa)); pencere('Albümü paylaş', h('p', { class: 'soluk' }, `“${a.ad}” tek dosya olur: şarkılar, sözler ve kapak. Alan kişi bu uygulamada açabilir; uygulaması yoksa dosyanın içinden şarkıları çıkarıp dinler.`), durum, dg);
  try {
    const l = a.sira.map(x => sarkilar.get(x)), s = []; for (const x of l) { const b = await D.dosya(x.id); if (!b) throw new Error(`“${x.ad}” dosyası bulunamadı.`); s.push(b); }
    const z = await albumDosyasi(a, l, s, await D.dosya('kapak:' + a.id)), ad = temizAd(a.ad) + '.zip', f = new File([z], ad, { type: 'application/zip' }), sarki = s.map((b, i) => new File([b], `${String(i + 1).padStart(2, '0')} - ${temizAd(l[i].ad)}.${uzanti(b.type)}`, { type: b.type || 'audio/mpeg' }));
    const olur = x => { try { return !!navigator.canShare?.({ files: x }); } catch { return false; } }, gonder = x => async () => { try { await navigator.share({ files: x, title: a.ad }); } catch (e) { if (e.name !== 'AbortError') durum.textContent = 'Telefon bu paylaşımı kabul etmedi. Dosyayı indirip WhatsApp ya da e-postadan ekle.'; } };
    durum.textContent = `Hazır: ${ad}, ${mb(z.size)}`; const g = []; if (olur([f])) g.push(dug('Albüm dosyasını gönder', gonder([f]), 'dolu')); g.push(dug('Albüm dosyasını indir', () => { indir(z, ad); durum.textContent = 'İndirilenler klasörüne kaydediliyor. Oradan WhatsApp, e-posta ya da Drive ile gönderebilirsin.'; }, g.length ? '' : 'dolu')); if (sarki.length <= 10 && olur(sarki)) g.push(dug('Şarkıları ayrı ayrı gönder', gonder(sarki))); dg.prepend(...g);
  } catch (e) { durum.textContent = e?.message || 'Albüm dosyası hazırlanamadı.'; }
}
const galeri = sec => [h('h3', {}, 'Hazır görseller'), h('div', { class: 'galeri' }, HAZIR.map(([ad, yazi]) => h('button', { type: 'button', onclick: () => sec(ad) }, h('img', { src: `resim/${ad}-k.webp`, alt: '', loading: 'lazy', width: 220, height: 220 }), h('small', {}, yazi)))), h('small', { class: 'kay' }, 'Fotoğraflar NASA ve StockSnap, tablolar Chicago Sanat Enstitüsü arşivinden; telifsiz.')];
function kapakPen(a) {
  const hata = h('p', { class: 'hata', role: 'status' }), g = h('input', { type: 'file', accept: 'image/*', hidden: true, id: 'kapakSec' });
  const koy = async al => { hata.textContent = 'Hazırlanıyor…'; let b = null; if (al) try { b = await kucult(await al()); } catch { hata.textContent = 'Bu görsel açılamadı. Başka bir görsel dene.'; return; } try { await D.kapakYaz(a.id, b); } catch { hata.textContent = 'Kaydedilemedi, telefonda yer kalmamış olabilir.'; return; } await kapakYukle(a.id); kapa(); goster(); calarYaz(); };
  g.onchange = () => { const f = g.files[0]; g.value = ''; if (f) koy(async () => f); };
  pencere('Albüm kapağı', h('p', { class: 'soluk' }, 'Kapak albüm sayfasında, alttaki küçük çalarda ve kilit ekranında görünür.'), hata, h('div', { class: 'sira' }, dug('Telefondan seç', () => g.click(), 'dolu'), kapaklar.has(a.id) && dug('Kapağı kaldır', () => koy(null), 'sil'), dug('Kapat', kapa)), galeri(ad => koy(() => hazirAl(ad))), g);
}

/* ---------- ekranlar ---------- */
const altYazi = a => [a.sira.length ? `${a.sira.length} şarkı` : 'Henüz boş', a.yil].filter(Boolean).join(', ');
function goster() {
  const y = location.hash.slice(1), a = y.startsWith('a-') && albumler.find(x => x.id === y.slice(2)), E = $('ekran'), cal = y === 'calan' && !!simdi;
  $('calar').hidden = !cal; $('mini').hidden = cal || !simdi; E.inert = cal; document.body.style.overflow = cal ? 'hidden' : '';
  if (cal) { calarYaz(); ciz(); return; }
  if (a) E.replaceChildren(albumEkrani(a));
  else if (y === 'fav') E.replaceChildren(favEkrani());
  else if (!albumler.length) E.replaceChildren(h('div', { class: 'bas' }, h('h1', {}, 'Albümlerim'), ik('menu', 'Aktar ve yedekle', menuPen)), h('div', { class: 'bos' }, isik(0), h('h2', {}, 'İlk albümünü oluştur'), h('p', {}, 'Sonra telefonundaki şarkıları içine ekle ya da İlmek’tekileri aktar.'), h('div', { class: 'sira' }, dug('Yeni albüm', () => albumPen(null, git), 'dolu'), dug('Klasörden ekle', () => klasorSec(null)), dug('İlmek’ten aktar', ilmekPen))));
  else E.replaceChildren(...[h('div', { class: 'bas' }, h('h1', {}, 'Albümlerim'), ik('arti', 'Yeni albüm', () => albumPen(null, git)), ik('menu', 'Aktar ve yedekle', menuPen)), favoriler().length > 0 && h('button', { class: 'favs', onclick: () => { location.hash = 'fav'; } }, ikon('nota'), h('b', {}, 'Favoriler'), h('small', {}, `${favoriler().length} şarkı`)), h('div', { class: 'kur' }, albumler.map(x => h('button', { class: x.sira.includes(simdi) ? 'calan' : '', onclick: () => git(x) }, yor(x), h('b', {}, x.ad), h('small', {}, altYazi(x)))))].filter(Boolean));
  yorCiz();
}
const yorCiz = () => document.querySelectorAll('main canvas').forEach(c => c.ciz()); addEventListener('resize', yorCiz);
const favoriler = () => [...sarkilar.values()].filter(s => s.favori).sort((a, b) => a.favori - b.favori).map(s => s.id);
async function favDegis(s) { const eski = s.favori; s.favori = eski ? 0 : Date.now(); try { await D.yaz('sarki', s); } catch { s.favori = eski; return bildir('Kaydedilemedi, tekrar dene.'); } if (simdi && kaynak === 'fav') kuyrukKur(); calarYaz(); goster(); }
const notaDug = s => { const b = ik('nota', s.favori ? `${s.ad}: favorilerden çıkar` : `${s.ad}: favorilere ekle`, () => favDegis(s), 'nota'); b.setAttribute('aria-pressed', !!s.favori); return b; };
function favEkrani() {
  const l = favoriler(), c = h('canvas', { 'aria-hidden': 'true' }); c.ciz = () => yorunge(c, RENK[3], l.length, l.indexOf(simdi));
  return h('div', { class: 'alb' }, h('div', { class: 'bas' }, ik('geri', 'Albümlere dön', () => { location.hash = ''; }), h('h1', {})), c, h('h1', {}, 'Favoriler'), h('p', { class: 'soluk' }, l.length ? `${l.length} şarkı` : 'Nota simgesine dokunduğun şarkılar burada toplanır.'),
    l.length > 0 && h('div', { class: 'sira' }, dug('Çal', () => { cal(karisik ? l[Math.floor(Math.random() * l.length)] : l[0], 'fav'); location.hash = 'calan'; }, 'dolu')),
    h('ol', {}, l.map((id, i) => { const s = sarkilar.get(id), a = albumu(id); return h('li', { class: id === simdi ? 'calan' : '', o: RENK[a.renk] }, h('button', { class: 'sark', 'aria-current': id === simdi ? 'true' : null, onclick: () => { if (id === simdi) location.hash = 'calan'; else cal(id, 'fav'); } }, h('span', { class: 'no' }, i + 1), h('span', {}, h('b', {}, s.ad), h('small', {}, `${a.ad}, ${sure(s.sure)}`))), notaDug(s)); })));
}
const git = a => { location.hash = 'a-' + a.id; };
function albumEkrani(a) {
  const ol = h('ol', {}, a.sira.map((id, i) => { const s = sarkilar.get(id); return h('li', { class: id === simdi ? 'calan' : '', o: RENK[a.renk], 'data-id': id }, h('button', { class: 'sark', 'aria-current': id === simdi ? 'true' : null, onclick: () => { if (id === simdi) location.hash = 'calan'; else cal(id, 'album'); } }, h('span', { class: 'no' }, i + 1), h('span', {}, h('b', {}, s.ad), h('small', {}, sure(s.sure)))),
    notaDug(s), ik('menu', `${s.ad}: düzenle`, () => sarkiPen(s)), a.sira.length > 1 && h('button', { class: 'ik tut', 'aria-label': `${s.ad}: sırasını değiştir, yukarı aşağı ok tuşları`, onpointerdown: e => suruk(e, a, ol), onkeydown: e => okla(e, a, id) }, ikon('tut'))); }));
  return h('div', { class: 'alb' }, h('div', { class: 'bas' }, ik('geri', 'Albümlere dön', () => { location.hash = ''; }), h('h1', {}), ik('menu', 'Albümü düzenle', () => albumPen(a))), kapaklar.has(a.id) ? h('img', { class: 'kapak', src: kapaklar.get(a.id), alt: '', o: RENK[a.renk] }) : yor(a), h('h1', {}, a.ad), h('p', { class: 'soluk' }, [altYazi(a), a.sira.length && sureYazi(a.sira.reduce((t, x) => t + sarkilar.get(x).sure, 0))].filter(Boolean).join(', ')),
    h('div', { class: 'sira' }, a.sira.length > 0 && dug('Çal', () => { cal(karisik ? a.sira[Math.floor(Math.random() * a.sira.length)] : a.sira[0], 'album'); location.hash = 'calan'; }, 'dolu'), dug('Şarkı ekle', () => dosyaSec(a), a.sira.length ? '' : 'dolu'), dug('Klasörden ekle', () => klasorSec(a)), dug(kapaklar.has(a.id) ? 'Kapağı değiştir' : 'Kapak ekle', () => kapakPen(a)), a.sira.length > 0 && dug('Albümü paylaş', () => paylasPen(a))), ol);
}
async function siraKaydet(a, sira) { const eski = a.sira; a.sira = sira; if (sira.includes(simdi)) kuyrukKur(); try { await D.yaz('album', a); } catch { a.sira = eski; bildir('Sıra kaydedilemedi.'); } goster(); }
function suruk(e, a, ol) { // komşu satırlar yer değiştirir, tutulan satır yerinde kalır
  e.preventDefault(); const li = e.currentTarget.closest('li'); li.classList.add('suruk');
  const oyna = v => { if (v.pointerId !== e.pointerId) return; const o = li.previousElementSibling, s = li.nextElementSibling; if (o && v.clientY < o.getBoundingClientRect().top + o.offsetHeight / 2) li.after(o); else if (s && v.clientY > s.getBoundingClientRect().top + s.offsetHeight / 2) li.before(s); };
  const bit = () => { for (const [t, f] of [['pointermove', oyna], ['pointerup', bit], ['pointercancel', bit]]) document.removeEventListener(t, f); li.classList.remove('suruk'); siraKaydet(a, [...ol.children].map(x => x.dataset.id)); };
  for (const [t, f] of [['pointermove', oyna], ['pointerup', bit], ['pointercancel', bit]]) document.addEventListener(t, f);
}
async function okla(e, a, id) { const y = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (!y) return; e.preventDefault(); const s = [...a.sira], i = s.indexOf(id), j = i + y; if (j < 0 || j >= s.length) return; [s[i], s[j]] = [s[j], s[i]]; await siraKaydet(a, s); document.querySelector(`li[data-id="${id}"] .tut`)?.focus(); }

/* ---------- çalma ---------- */
let mod = '', kaynak = al('kaynak') === 'fav' ? 'fav' : 'album', resimTur = 0, simdi = null, kuyruk = [], karisik = al('karisik') === '1', tekrar = +al('tekrar') || 0, adresler = new Map(), sirano = 0, gorunum = ['olcu', 'isik', 'tane', 'resim'].includes(al('gorunum')) ? al('gorunum') : 'olcu';
function kuyrukKur() { const f = kaynak === 'fav' ? favoriler() : [], l = f.includes(simdi) ? f : albumu(simdi)?.sira || []; kuyruk = karisik ? karistir(l, simdi) : [...l]; }
async function adres(id, m = mod) { const a = m + ':' + id; if (!adresler.has(a)) { const b = await (m ? ayrilmis(id, m) : D.dosya(id)); if (!b) return null; if (!adresler.has(a)) adresler.set(a, URL.createObjectURL(b)); } return adresler.get(a); }
/* karaoke ve yalnız vokal: ayrılan sözsüz hâller telefonda saklanır (son 5 şarkı); vokal, asıl kayıttan bunun farkıdır */
const MOD = { k: ['karaoke', 'Karaoke'], v: ['vokal', 'Vokal'] }, bekleyen = new Map(); let sira = Promise.resolve(), is = null; // ağır iş, teker teker yapılır
const dugYaz = (m, y = '') => { for (const k in MOD) $(MOD[k][0]).textContent = MOD[k][1] + (k === m ? y : ''); };
const gerekli = id => mod && (id === simdi || id === komsu(kuyruk, simdi, 1, tekrar === 1));
const isBak = () => { if (is && !gerekli(is.id)) is.dur(); };
async function hazirAyrim(id, m) { // m: 'k' ise şarkının kendi sözsüz kaydı önce gelir; eski ayarla ayrılmış kayıt sayılmaz, yeniden hazırlanır
  if (m === 'k') { const b = await D.dosya('muzik:' + id); if (b) return b; } const b = await D.dosya('kara:' + id); return b && (kazancOku(await b.slice(-12).arrayBuffer())) ? b : null;
}
function ayrilmis(id, m) { const a = m + ':' + id; if (!bekleyen.has(a)) { const p = sira.then(() => ayrilmisYap(id, m)); sira = p.catch(() => {}); bekleyen.set(a, p); const at = () => bekleyen.delete(a); p.then(at, at); } return bekleyen.get(a); }
const sesAc = async id => { const c = await new OfflineAudioContext(2, 1, 44100).decodeAudioData(await (await D.dosya(id)).arrayBuffer()); return [c.getChannelData(0).slice(), c.getChannelData(c.numberOfChannels > 1 ? 1 : 0).slice(), c.sampleRate]; };
async function ayrilmisYap(id, m) {
  let b = await hazirAyrim(id, m); if (!b) {
    if (!gerekli(id)) throw new Error('bırakıldı'); const yaz = p => { if (id === simdi && mod) dugYaz(mod, ` %${Math.round(p * 100)}`); };
    if (sarkilar.get(id).sure > 600) throw new Error('10 dakikadan uzun şarkılarda vokal ayrılamıyor.');
    yaz(0); const [L, R, oran] = await sesAc(id); if (!gerekli(id)) throw new Error('bırakıldı'); is = { id, ...ayirma(L, R, oran, yaz) }; try { b = await is.soz; } finally { is = null; }
    const o = await D.dosya('kara:' + id); if (o && yuksekMi(await o.slice(-12).arrayBuffer())) b = o; // bu sırada temiz hâli hazırlanmış
    else { const l = (al('karalar') || '').split(',').filter(x => x && x !== id); try { while (l.length > 4) await D.hamYaz('kara:' + l.shift(), null); await D.hamYaz('kara:' + id, b); l.push(id); } catch { /* yer yoksa saklanmaz, yine çalınır */ } al('karalar', l.join(',')); }
  }
  if (m === 'k') return b; const [L, R, oran] = await sesAc(id), v = vokalKalan(L, R, await b.arrayBuffer(), oran); if (!v) { await D.hamYaz('kara:' + id, null); throw new Error('uyuşmadı'); } return new Blob([v], { type: 'audio/wav' });
}
async function modGec() { // asıl kayıt çalarken hazırlanır, bitince aynı yerden geçilir
  const id = simdi, no = sirano, m = mod; let u; try { u = await adres(id, m); } catch (e) { if (no === sirano && m === mod && e.message !== 'bırakıldı') { mod = ''; calarYaz(); dugYaz(); bildir(e.message.startsWith('10 ') ? e.message : 'Bu şarkıda vokal ayrılamadı.'); const a = await adres(id, ''); if (a && !mod && no === sirano && ses.src !== a) kaynakDegis(a); } return; }
  if (m === mod && no === sirano && u && ses.src !== u) kaynakDegis(u);
}
function kaynakDegis(u) { const t = ses.currentTime, c = !ses.paused; ses.src = u; ses.currentTime = t; if (c) ses.play().catch(() => {}); dugYaz(); }
let iniyor = false;
async function modDegis(m) { // aynı düğmeye ikinci basış asıl kayda döner
  if (!simdi || iniyor) return; const id = simdi, no = sirano;
  if (mod === m) { mod = ''; isBak(); calarYaz(); dugYaz(); const u = await adres(id, ''); if (u && !mod && no === sirano && ses.src !== u) kaynakDegis(u); return; }
  const hazir = adresler.has(m + ':' + id) || await hazirAyrim(id, m); const boy = hazir ? 0 : await eksikBoy(false); if (boy) return indirPen(m, boy); if (no !== sirano) return;
  mod = m; calarYaz(); dugYaz(); if (!hazir) bildir(m === 'k' ? 'Şarkıcının sesi ayrılıyor. Şarkı çalmaya devam eder, hazır olunca karaokeye geçer.' : 'Şarkıcının sesi ayrılıyor. Şarkı çalmaya devam eder, hazır olunca yalnız vokal çalar.'); else if (m === 'v') bildir('Karaokede çıkarılan ses çalıyor. İçinde çalgı duyuyorsan ayırma tam temiz değil.'); modGec();
}
/* daha temiz (yüksek kalite): istenen şarkı için bir kez, uzun sürer; sonucu kendiliğinden silinmez */
let temiz = null; // { id, dur, yazi }
const yuksekVar = async id => { const b = await D.dosya('kara:' + id); return !!b && yuksekMi(await b.slice(-12).arrayBuffer()); };
async function temizYaz() { const e = $('temiz'), id = simdi; if (!mod || !id) { e.hidden = true; return; } const v = !temiz && await yuksekVar(id); if (id !== simdi || !mod) return; e.hidden = false; e.textContent = temiz ? (temiz.id === id ? temiz.yazi : 'Başka şarkı hazırlanıyor, ' + temiz.yazi) : v ? 'Temiz sürüm çalıyor' : 'Daha temiz hazırla'; }
async function ayrimDegisti(id) { for (const m of ['k', 'v']) { const a = m + ':' + id, u = adresler.get(a); if (u) { adresler.delete(a); if (ses.src !== u) URL.revokeObjectURL(u); } } if (id === simdi && mod) await modGec(); temizYaz(); }
async function temizPen() {
  const id = simdi, s = sarkilar.get(id); if (!s) return;
  if (temiz) return pencere('Hazırlanıyor', h('p', { class: 'soluk' }, `“${sarkilar.get(temiz.id)?.ad || ''}” ${temiz.yazi}. Bitene kadar uygulama açık kalsın.`), h('div', { class: 'sira' }, dug('Devam etsin', kapa, 'dolu'), dug('Durdur', () => { temiz?.dur(); kapa(); }, 'sil')));
  if (await yuksekVar(id)) return pencere('Temiz sürüm', h('p', { class: 'soluk' }, 'Bu şarkının karaokesi yüksek kaliteyle hazırlandı ve telefonda saklanıyor.'), h('div', { class: 'sira' }, dug('Tamam', kapa, 'dolu'), dug('Sil', async () => { kapa(); await D.hamYaz('kara:' + id, null); ayrimDegisti(id); }, 'sil')));
  if (!await ekranKarti()) return pencere('Daha temiz hazırla', h('p', { class: 'soluk' }, 'Bu, telefonun ekran kartını kullanır ve bu tarayıcı buna izin vermiyor. Chrome güncel değilse güncelleyip yeniden dene. Şarkının sözsüz kaydı varsa üç nokta menüsünden eklemek en temiz yoldur.'), h('div', { class: 'sira' }, dug('Tamam', kapa, 'dolu')));
  if (s.sure > 600) return bildir('10 dakikadan uzun şarkılarda hazırlanamıyor.'); const boy = await eksikBoy(true);
  pencere('Daha temiz hazırla', h('p', { class: 'soluk' }, `Daha güçlü bir yöntemle şarkıcı daha iyi ayrılır, müzik daha az bozulur. Uzun sürebilir; kalan süre ekranda yazar, istediğinde durdurursun. Telefonu şarja tak, uygulama açık kalsın.${boy ? ` İlk seferde ${mb(boy)} indirilir, Wi-Fi iyi olur.` : ''}`), h('div', { class: 'sira' }, dug('Başla', () => { kapa(); temizle(id, boy); }, 'dolu'), dug('Vazgeç', kapa)));
}
async function temizle(id, boy) {
  let dur = false, kilit = null; const t = temiz = { id, yazi: 'başlıyor', dur: () => { dur = true; t.is?.dur(); } }, yaz = y => { t.yazi = y; temizYaz(); }, bak = () => { if (dur || !sarkilar.has(id)) throw new Error('bırakıldı'); }, uyanik = async () => { try { if (document.visibilityState === 'visible') kilit = await navigator.wakeLock?.request('screen'); } catch { /* izin yok */ } };
  uyanik(); document.addEventListener('visibilitychange', uyanik);
  try {
    if (boy) await modelIndir(p => { bak(); yaz(`iniyor %${Math.floor(p * 100)}`); }, true);
    let b; for (const T of [128, 64]) { // bellek yetmezse yarım parçayla bir kez daha
      bak(); const [L, R, oran] = await sesAc(id); bak(); yaz('hazırlanıyor'); let b0 = 0, p0 = 0;
      const ilerle = p => { const z = performance.now(); if (!b0) { b0 = z; p0 = p; } const kalan = p > p0 ? (z - b0) / (p - p0) * (1 - p) / 60000 : 0; yaz(`%${Math.floor(p * 100)}${kalan ? `, ${kalan < 1 ? '1 dakikadan az' : `yaklaşık ${Math.round(kalan)} dk`} kaldı` : ''}`); };
      t.is = ayirma(L, R, oran, ilerle, T); try { b = await t.is.soz; break; } catch (e) { bak(); if (T === 64) throw e; }
    }
    bak(); await D.hamYaz('kara:' + id, b); al('karalar', (al('karalar') || '').split(',').filter(x => x && x !== id).join(',')); temiz = null; bildir(`“${sarkilar.get(id).ad}” temiz sürümü hazır`); await ayrimDegisti(id);
  } catch (e) { if (e.message !== 'bırakıldı') bildir('Temiz sürüm hazırlanamadı. Telefonun belleği ya da boş yeri yetmemiş olabilir.'); }
  finally { temiz = null; document.removeEventListener('visibilitychange', uyanik); kilit?.release().catch(() => {}); temizYaz(); }
}
function indirPen(m, boy) {
  pencere(m === 'k' ? 'Karaoke' : 'Yalnız vokal', h('p', { class: 'soluk' }, `Şarkıcının sesini müzikten ayıran bölüm bir kez indirilir (${mb(boy)}). Wi-Fi'a bağlıyken indirmen iyi olur. Sonra internetsiz çalışır, şarkıların telefonundan çıkmaz.`), h('div', { class: 'sira' }, dug('İndir', async () => {
    kapa(); iniyor = true; bildir('İndiriliyor. Bu sırada uygulamayı kapatma.'); try { await modelIndir(p => dugYaz(m, ` %${Math.floor(p * 100)}`)); iniyor = false; dugYaz(); if (!mod) await modDegis(m); } catch { dugYaz(); bildir('İndirilemedi. İnterneti ve boş yeri denetleyip yeniden dene.'); } finally { iniyor = false; }
  }, 'dolu'), dug('Vazgeç', kapa)));
}
async function yukle(id, yer = 0) {
  const no = ++sirano; resimTur++; simdi = id; if (!iniyor) dugYaz(); isBak(); calarYaz(); const hazir = mod && (adresler.has(mod + ':' + id) || mod === 'k' && await hazirAyrim(id, 'k')), u = await adres(id, hazir ? mod : '').catch(() => null); if (no !== sirano) return false;
  if (!u) { bildir('Bu şarkının dosyası bulunamadı.'); return false; }
  ses.src = u; if (yer) ses.currentTime = yer; al('son', id); const s = komsu(kuyruk, id, 1, tekrar);
  for (const [k, v] of adresler) if (![id, s].includes(k.slice(k.indexOf(':') + 1)) && v !== ses.src) { URL.revokeObjectURL(v); adresler.delete(k); }
  if (mod && !hazir) modGec(); if (s) adres(s).catch(() => {}); // sıradaki hazır beklerse arada boşluk olmaz
  return true;
}
async function cal(id, yeni) { if (yeni) { simdi = id; kaynak = yeni; al('kaynak', yeni); kuyrukKur(); } if (await yukle(id)) { try { await ses.play(); } catch (e) { if (e.name !== 'AbortError') bildir('Şarkı başlatılamadı, oynat tuşuna bas.'); } } if (location.hash !== '#calan') goster(); }
function durdur() { sirano++; ses.pause(); ses.removeAttribute('src'); ses.load(); simdi = null; kuyruk = []; al('son', ''); if ('mediaSession' in navigator) navigator.mediaSession.metadata = null; }
const degis = () => { if (!simdi) return; ses.paused ? ses.play().catch(() => bildir('Şarkı başlatılamadı.')) : ses.pause(); };
const ileri = () => { const s = komsu(kuyruk, simdi, 1, true); if (s) cal(s); };
const geri = () => { if (ses.currentTime > 3) { ses.currentTime = 0; return; } const s = komsu(kuyruk, simdi, -1, true); if (s) cal(s); };
ses.addEventListener('ended', () => { if (zamanliyor) return zamanliyor.bitti(); if (uyku === 'son') { uykuKur(null); return; } if (tekrar === 2) { resimTur++; ses.currentTime = 0; ses.play().catch(() => {}); return; } const s = komsu(kuyruk, simdi, 1, tekrar === 1); if (s) cal(s); });
ses.addEventListener('error', () => { if (simdi && ses.getAttribute('src')) bildir('Bu şarkı çalınamadı.'); });
if ('mediaSession' in navigator) for (const [k, f] of Object.entries({ play: () => ses.play(), pause: () => ses.pause(), previoustrack: geri, nexttrack: ileri, seekto: e => { ses.currentTime = e.seekTime; } })) try { navigator.mediaSession.setActionHandler(k, f); } catch { /* desteklenmiyor */ }

const uzunluk = () => Number.isFinite(ses.duration) && ses.duration > 0 ? ses.duration : sarkilar.get(simdi)?.sure || 0;
function calarYaz() {
  const s = sarkilar.get(simdi), a = simdi && albumu(simdi); if (!s || !a) return; document.documentElement.style.setProperty('--o', RENK[a.renk]); document.documentElement.style.setProperty('--soz', RENK[a.renk === 6 ? 2 : a.renk]); /* krem, beyaz yazıdan ayırt edilmez */
  $('cAd').textContent = $('mAd').textContent = s.ad; $('cAlbum').textContent = $('mAlbum').textContent = a.ad; $('cSure').textContent = sureYazi(uzunluk()); for (const k in MOD) $(MOD[k][0]).setAttribute('aria-pressed', mod === k); temizYaz(); $('sozAc').setAttribute('aria-pressed', akan && zamanli(s)); $('fav').setAttribute('aria-pressed', !!s.favori); $('fav').setAttribute('aria-label', s.favori ? 'Favorilerden çıkar' : 'Favorilere ekle'); akanNo = -2; akit();
  $('calar').className = 'g-' + gorunum; for (const b of document.querySelectorAll('[data-g]')) b.setAttribute('aria-pressed', b.dataset.g === gorunum);
  $('karis').setAttribute('aria-pressed', karisik); $('tekrar').setAttribute('aria-pressed', tekrar > 0); $('tekrar').setAttribute('aria-label', ['Tekrar kapalı', 'Albümü tekrarla', 'Şarkıyı tekrarla'][tekrar]); $('tekrar').replaceChildren(ikon(tekrar === 2 ? 'tek' : 'tekrar'));
  const mk = $('mKapak'), ku = kapaklar.get(a.id); mk.hidden = !ku; mk.nextElementSibling.hidden = !!ku; if (ku && mk.src !== ku) mk.src = ku;
  if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: s.ad, album: a.ad, artwork: [{ src: kapaklar.get(a.id) || new URL('icon-512.png', location.href).href }] });
  zamanYaz();
}
let sur = null; // dalgada sürüklenen yer (0-1)
const oranim = () => sur ?? (uzunluk() ? Math.min(1, ses.currentTime / uzunluk()) : 0);
function zamanYaz() { const u = uzunluk(), t = oranim() * u, d = $('dalga'); $('cSimdi').textContent = sure(t); $('cKalan').textContent = '-' + sure(u - t); $('mCubuk').style.transform = `scaleX(${oranim()})`; d.setAttribute('aria-valuemax', Math.round(u)); d.setAttribute('aria-valuenow', Math.round(t)); d.setAttribute('aria-valuetext', `${sure(t)} / ${sure(u)}`); }
ses.addEventListener('timeupdate', () => { uykuBak(); if (!don) akit(); zamanYaz(); if (!don) ciz(); if (Math.abs(ses.currentTime - (+al('yer') || 0)) > 4) al('yer', ses.currentTime); });
ses.addEventListener('loadedmetadata', calarYaz); ses.addEventListener('seeked', () => { zamanYaz(); ciz(); });
const durum = () => { const on = !ses.paused; for (const b of [$('oynat'), $('mOynat')]) { b.replaceChildren(ikon(on ? 'dur' : 'oynat')); b.setAttribute('aria-label', on ? 'Duraklat' : 'Oynat'); } if (!on && simdi) al('yer', ses.currentTime); if (on) basla(); };
ses.addEventListener('play', durum); ses.addEventListener('pause', durum);

/* ---------- akan sözler ---------- */
let akan = al('akan') !== '0', akanNo = -2, dizeSn = 1, dizeP = -1, zamanliyor = null;
function akit() {
  const s = sarkilar.get(simdi), e = $('akan'), var_ = akan && zamanli(s); if (e.hidden === var_) { e.hidden = !var_; akanNo = -2; } if (!var_) return;
  const n = dizeNo(s.zaman, ses.currentTime), d = $('dize'); if (n !== akanNo) { akanNo = n; const l = satirlar(s.soz); d.textContent = l[n] || ''; e.children[1].textContent = l[n + 1] || ''; dizeSn = n < 0 ? 1 : dizeSuresi(s.zaman, l, n, uzunluk()); dizeP = -1; }
  const p = n < 0 ? 0 : Math.round(Math.min(1, (ses.currentTime - s.zaman[n]) / dizeSn) * 500) / 5; if (p !== dizeP) { dizeP = p; d.style.setProperty('--p', p + '%'); } // söylenen kısım renklenir
}
function sozPen() {
  const s = sarkilar.get(simdi); if (!s) return; const l = satirlar(s.soz), z = zamanli(s), kaydir = d => async () => { const eski = s.zaman; s.zaman = s.zaman.map(x => x === null ? null : Math.max(0, x + d)); try { await D.yaz('sarki', s); akanNo = -2; akit(); bildir(d < 0 ? 'Sözler biraz erkene alındı' : 'Sözler biraz geciktirildi'); } catch { s.zaman = eski; } };
  if (!l.length) return pencere(s.ad, h('p', { class: 'soluk' }, 'Bu şarkının sözleri henüz yok.'), h('div', { class: 'sira' }, dug('Söz ekle', () => sarkiPen(s), 'dolu'), dug('Kapat', kapa)));
  pencere(s.ad, h('div', { class: 'sira' }, z && dug(akan ? 'Akan sözleri kapat' : 'Akan sözleri aç', () => { akan = !akan; al('akan', akan ? '1' : '0'); kapa(); calarYaz(); ciz(); }, 'dolu'), dug(z ? 'Baştan eşle' : 'Sözleri şarkıyla eşle', () => esle(s), z ? '' : 'dolu'), z && dug('Biraz erken', kaydir(-.2)), z && dug('Biraz geç', kaydir(.2)), dug('Kapat', kapa)), h('p', { class: 'soz' }, s.soz));
}
function esle(s) { // kullanıcı her dize başlarken dokunur
  const l = satirlar(s.soz), z = [], id = s.id, buyuk = h('p', { class: 'dize' }), sonra = h('p', { class: 'soluk' }), say = h('p', { class: 'soluk' }), hata = h('p', { class: 'hata', role: 'status' });
  const yaz = () => { buyuk.textContent = l[z.length] || 'Bütün dizeler tamam.'; sonra.textContent = l[z.length + 1] || ''; say.textContent = `${z.length} / ${l.length} dize`; dokun.disabled = z.length >= l.length; geriB.disabled = !z.length; bit.disabled = !z.length; };
  const kaydet = async () => { const eski = s.zaman; s.zaman = [...z, ...Array(l.length - z.length).fill(null)]; try { await D.yaz('sarki', s); } catch { s.zaman = eski; hata.textContent = 'Kaydedilemedi, tekrar dene.'; return; } akan = true; al('akan', '1'); zamanliyor = null; kapa(); ses.currentTime = 0; if (ses.paused) ses.play().catch(() => {}); calarYaz(); ciz(); bildir('Sözler şarkıyla eşlendi'); };
  const dokun = h('button', { class: 'dokun', type: 'button', onpointerdown: e => { e.preventDefault(); bas(); }, onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) bas(); } } }, 'Dize başlarken dokun'), bas = () => { if (simdi !== id || z.length >= l.length) return; z.push(Math.max(z.at(-1) || 0, ses.currentTime - .15)); yaz(); };
  const geriB = dug('Son dizeyi geri al', () => { z.pop(); ses.currentTime = Math.max(0, (z.at(-1) || 0) - 1); if (ses.paused) ses.play().catch(() => {}); yaz(); }), bit = dug('Kaydet', kaydet, 'dolu');
  pencere('Sözleri eşle', h('p', { class: 'soluk' }, 'Şarkı baştan çalıyor. Aşağıdaki dize söylenmeye başladığı anda büyük alana dokun.'), buyuk, sonra, dokun, say, hata, h('div', { class: 'sira' }, bit, geriB, dug('Vazgeç', kapa))); yaz();
  zamanliyor = { bitti: () => { hata.textContent = z.length < l.length ? 'Şarkı bitti. Kaydedersen kalan dizeler ekranda görünmez.' : 'Şarkı bitti, kaydedebilirsin.'; } }; ses.currentTime = 0; ses.play().catch(() => {});
}
pen.addEventListener('close', () => { zamanliyor = null; });

/* ---------- uyku zamanlayıcısı ---------- */
let uyku = null; // null, 'son' (şarkı bitince) ya da duracağı an
function uykuYaz() { $('uyku').textContent = uyku === null ? 'Uyku' : uyku === 'son' ? 'Uyku açık' : `Uyku ${Math.max(1, Math.ceil((uyku - Date.now()) / 60000))} dk`; $('uyku').setAttribute('aria-pressed', uyku !== null); }
function uykuKur(v) { uyku = v; ses.volume = 1; uykuYaz(); }
function uykuBak() { if (typeof uyku !== 'number') return; const k = uyku - Date.now(); if (k <= 0) { ses.pause(); uykuKur(null); return; } ses.volume = Math.min(1, k / 20000); uykuYaz(); } // son 20 saniyede ses yavaşça kısılır
function uykuPen() { const s = (yazi, v) => dug(yazi, () => { uykuKur(v === 'son' || v === null ? v : Date.now() + v * 60000); kapa(); bildir(v === null ? 'Uyku zamanlayıcısı kapandı' : v === 'son' ? 'Bu şarkı bitince duracak' : `${v} dakika sonra duracak`); }); pencere('Uyku zamanlayıcısı', h('p', { class: 'soluk' }, 'Süre dolunca ses yavaşça kısılır ve şarkı durur.'), h('div', { class: 'sira' }, s('Bu şarkı bitince', 'son'), [15, 30, 45, 60].map(d => s(`${d} dakika`, d)), uyku !== null && s('Zamanlayıcıyı kapat', null), dug('Kapat', kapa))); }

/* ---------- çizim döngüsü ---------- */
const sakin = matchMedia('(prefers-reduced-motion:reduce)'); let don = 0, am = 0, saat = 0, onceki = 0;
function ciz() { if ($('calar').hidden || !simdi) return; const s = sarkilar.get(simdi), r = RENK[albumu(simdi)?.renk || 0], o = oranim();
  if (gorunum === 'resim') { resimCiz(r, s, o); return cubuk($('dalga'), r, o); }
  if (gorunum === 'tane') return tane($('dalga'), r, s.g, o, saat, am); halka($('sahne'), r, saat, am); gorunum === 'olcu' ? cizgi($('dalga'), r, s.g, o) : cubuk($('dalga'), r, o); }
// Çalan şarkının resimleri: şarkınınki, yoksa albümünki; ikisi de yoksa bölüm bölüm rastgele hazır görseller.
let torba = [], sonResim = null;
const rastgele = () => { if (!torba.length) { torba = karistir(SICAK.map(x => x[0])); if (torba[0] === sonResim) torba.push(torba.shift()); } return sonResim = torba.shift(); }; // hepsi bitmeden tekrar etmez
let R = { tur: -1, secili: null, l: new Map() }; // l: bölüm → çizim, yüklenirken null
async function resimBasla() {
  const r = R = { tur: resimTur, hazir: false, secili: null, l: new Map() }, id = simdi;
  for (const x of [id, albumu(id)?.id]) if (!r.secili && x) try { const b = await D.dosya('resim:' + x); if (b) r.secili = await createImageBitmap(b); } catch { /* okunamayan resim atlanır */ }
  r.hazir = true; if (R === r) { $('resimYeni').hidden = !!r.secili; ciz(); }
}
async function resimGetir(r, no) {
  if (r.l.has(no)) return; r.l.set(no, null); for (const [k, v] of r.l) if (v && Math.abs(k - no) > 1) { v.close?.(); r.l.delete(k); }
  let k; try { k = await createImageBitmap(await hazirAl(rastgele())); } catch { k = manzara(simdi + no); } // internet yoksa manzara çizilir
  if (R === r && r.l.has(no)) { r.l.set(no, k); ciz(); } else k.close?.();
}
function resimCiz(renk, s, o) {
  if (R.tur !== resimTur) resimBasla(); const r = R, b = bolum(s.g, o, uzunluk(), !!r.secili);
  if (r.hazir && !r.secili) { resimGetir(r, b.no); if (b.p > .6 && b.no + 1 < b.n) resimGetir(r, b.no + 1); }
  resim($('sahne'), renk, r.secili || r.l.get(b.no), b.p, saat, am, r.secili ? null : r.l.get(b.no - 1));
}
async function resimPen() {
  const id = simdi, s = sarkilar.get(id), a = albumu(id), hata = h('p', { class: 'hata', role: 'status' }), [sv, av] = await Promise.all([D.dosya('resim:' + id), D.dosya('resim:' + a.id)]).catch(() => []);
  const g = h('input', { type: 'file', accept: 'image/*', hidden: true, id: 'resimSec' }); const kime = h('select', { id: 'resimKime' }, h('option', { value: id }, 'Yalnız bu şarkıya'), h('option', { value: a.id }, 'Bütün albüme'));
  const yaz = async (kim, b) => { try { await D.resimYaz(kim, b); resimTur++; kapa(); ciz(); } catch { hata.textContent = 'Kaydedilemedi, telefonda yer kalmamış olabilir.'; } };
  g.onchange = async () => { const f = g.files[0]; g.value = ''; if (!f) return; hata.textContent = 'Hazırlanıyor…'; let b; try { b = await kucult(f); } catch { hata.textContent = 'Bu fotoğraf açılamadı. JPEG ya da PNG dene.'; return; } await yaz(kime.value, b); };
  const hazirSec = async ad => { hata.textContent = 'Hazırlanıyor…'; let b; try { b = await hazirAl(ad); } catch { hata.textContent = 'Bu görsel için bir kez internete bağlanman gerekiyor.'; return; } await yaz(kime.value, b); };
  pencere('Resim', h('p', { class: 'soluk' }, 'Görsel seçmezsen şarkı boyunca rastgele görseller gelir. Kendi fotoğrafın telefonundan çıkmaz.'), alan('Nereye', kime), hata, h('div', { class: 'sira' }, dug('Telefondan fotoğraf seç', () => g.click(), 'dolu'), sv && dug('Bu şarkıda rastgeleye dön', () => yaz(id, null), 'sil'), av && dug('Albümde rastgeleye dön', () => yaz(a.id, null), 'sil'), dug('Kapat', kapa)), galeri(hazirSec), g);
}
$('resimAc').onclick = resimPen; $('resimYeni').onclick = () => { resimTur++; ciz(); };
function basla() { if (!don && !sakin.matches && !$('calar').hidden) { onceki = performance.now(); don = requestAnimationFrame(kare); } }
function kare(t) { const dt = Math.min(50, t - onceki); onceki = t; saat += dt; const s = sarkilar.get(simdi), c = !ses.paused && s; const hedef = c ? Math.min(1, deger(s.b, ses.currentTime) ** 1.5 * .75 + deger(s.g, ses.currentTime) ** 1.5 * .35) : 0;
  akit(); am += (hedef - am) * (1 - Math.exp(-dt / (hedef > am ? 45 : 170))); ciz(); don = !$('calar').hidden && (c || am > .01) ? requestAnimationFrame(kare) : 0; }
new ResizeObserver(() => ciz()).observe($('calar'));

/* ---------- ses ölçümü (ışığın ritmi) ---------- */
let olcuyor = false; const olmadi = new Set();
async function olcumSirasi() { if (olcuyor) return; olcuyor = true;
  for (let s; (s = [sarkilar.get(simdi), ...sarkilar.values()].find(x => x && !x.g && !olmadi.has(x.id)));) {
    try { const b = await D.dosya(s.id); if (!b || b.size > 12e7 || s.sure > 1500) throw 0; const c = await new OfflineAudioContext(1, 1, 8000).decodeAudioData(await b.arrayBuffer());
      const o = olc(Array.from({ length: Math.min(2, c.numberOfChannels) }, (_, i) => c.getChannelData(i)), c.sampleRate); if (!sarkilar.has(s.id)) continue; Object.assign(s, o); await D.yaz('sarki', s); if (!sarkilar.has(s.id)) await D.islem(['sarki'], 'readwrite', t => { t.objectStore('sarki').delete(s.id); }); if (s.id === simdi) ciz();
    } catch { olmadi.add(s.id); } await new Promise(r => setTimeout(r, 60)); }
  olcuyor = false; }

/* ---------- tuşlar ---------- */
for (const [id, i] of Object.entries({ kapat: 'asagi', once: 'once', sonra: 'sonra', karis: 'karis', tekrar: 'tekrar', oynat: 'oynat', mOynat: 'oynat' })) $(id).replaceChildren(ikon(i));
$('oynat').onclick = $('mOynat').onclick = degis; $('once').onclick = geri; $('sonra').onclick = ileri; $('miniAc').onclick = () => { location.hash = 'calan'; };
$('kapat').onclick = () => { const a = albumu(simdi); location.hash = a ? 'a-' + a.id : ''; };
$('karis').onclick = () => { karisik = !karisik; al('karisik', karisik ? '1' : '0'); kuyrukKur(); calarYaz(); bildir(karisik ? 'Karışık çalıyor' : 'Albüm sırasıyla çalıyor'); };
$('tekrar').onclick = () => { tekrar = (tekrar + 1) % 3; al('tekrar', tekrar); calarYaz(); bildir(['Tekrar kapalı', 'Albüm tekrarlanacak', 'Şarkı tekrarlanacak'][tekrar]); };
$('sozAc').onclick = sozPen; $('karaoke').onclick = () => modDegis('k'); $('vokal').onclick = () => modDegis('v'); $('temiz').onclick = temizPen; $('uyku').onclick = uykuPen; $('fav').onclick = () => { const s = sarkilar.get(simdi); if (s) favDegis(s); }; $('fav').replaceChildren(ikon('nota'));
for (const b of document.querySelectorAll('[data-g]')) b.onclick = () => { gorunum = b.dataset.g; al('gorunum', gorunum); calarYaz(); ciz(); };
const dl = $('dalga'), konum = e => { const r = dl.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); };
dl.onpointerdown = e => { dl.setPointerCapture(e.pointerId); sur = konum(e); zamanYaz(); ciz(); }; dl.onpointermove = e => { if (sur !== null) { sur = konum(e); zamanYaz(); if (!don) ciz(); } };
dl.onpointerup = () => { if (sur === null) return; const t = sur * uzunluk(); sur = null; ses.currentTime = Math.min(t, Math.max(0, uzunluk() - .2)); zamanYaz(); }; dl.onpointercancel = () => { sur = null; zamanYaz(); };
dl.onkeydown = e => { const k = { ArrowRight: 5, ArrowLeft: -5, PageUp: 30, PageDown: -30 }[e.key]; if (k) { e.preventDefault(); ses.currentTime = Math.max(0, Math.min(uzunluk() - .2, ses.currentTime + k)); } };
/* ---------- kaydırarak şarkı değiştirme ---------- */
const kay = [$('sahne'), document.querySelector('.ad')]; let ks = null, kayiyor = false;
const it = (x, sn = 0) => kay.forEach(e => { e.style.transition = sn && !sakin.matches ? `transform ${sn}s ease-out, opacity ${sn}s` : 'none'; e.style.transform = x ? `translateX(${x}px)` : ''; e.style.opacity = x ? Math.max(0, 1 - Math.abs(x) / innerWidth) : ''; });
const bekle = ms => new Promise(r => setTimeout(r, sakin.matches ? 0 : ms));
async function kaydir(yon) { const s = komsu(kuyruk, simdi, yon, true); if (!s || s === simdi || kayiyor) { it(0, .2); return; } kayiyor = true; const w = innerWidth; try { it(-yon * w, .16); await bekle(160); const c = cal(s); it(yon * w * .6); kay[0].getBoundingClientRect(); it(0, .22); await c; } finally { kayiyor = false; } }
for (const e of kay) { e.addEventListener('pointerdown', v => { if (!kayiyor && v.isPrimary) { ks = { x: v.clientX, y: v.clientY, t: v.timeStamp, d: 0 }; e.setPointerCapture(v.pointerId); } });
  e.addEventListener('pointermove', v => { if (!ks) return; ks.d = v.clientX - ks.x; if (Math.abs(ks.d) > 8) it(ks.d); });
  e.addEventListener('pointerup', v => { if (!ks) return; const { d, y, t } = ks, hiz = Math.abs(d) / Math.max(1, v.timeStamp - t); ks = null; if (Math.abs(d) > Math.abs(v.clientY - y) && (Math.abs(d) > 90 || (Math.abs(d) > 35 && hiz > .4))) kaydir(d < 0 ? 1 : -1); else it(0, .2); });
  e.addEventListener('pointercancel', () => { ks = null; it(0, .2); }); }
addEventListener('hashchange', () => { if (pen.open) kapa(); goster(); if (!ses.paused) basla(); scrollTo(0, 0); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && !ses.paused) basla(); });

/* ---------- açılış ---------- */
try {
  const [a, s] = await Promise.all([D.hepsi('album'), D.hepsi('sarki')]); sarkilar = new Map(s.map(x => [x.id, x])); await Promise.all(a.map(x => kapakYukle(x.id))); albumler = a.sort((x, y) => x.zaman - y.zaman); for (const x of albumler) x.sira = x.sira.filter(i => sarkilar.has(i));
  const son = al('son'); if (son && albumu(son)) { simdi = son; kuyrukKur(); yukle(son, +al('yer') || 0); }
  goster(); durum(); olcumSirasi();
} catch { $('ekran').append(h('div', { class: 'bos' }, h('h2', {}, 'Kayıtlar açılamadı'), h('p', {}, 'Gizli sekmedeysen normal sekmede aç. Olmazsa uygulamayı kapatıp yeniden dene.'))); }
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
