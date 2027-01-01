'use strict';
const $ = s => document.querySelector(s);
const K = x => String(x == null ? '' : x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ANAHTAR = 'sakul-v1';
let D, P, H, U, sayfa = 'pano', secili = null, olcek = 1, mobilCizelge = false, hakSira = -1, suz = 'hepsi', kaydir = null;
const geri = [], ileri = [];
const OLCEK = [['Ay', 5], ['Hafta', 13], ['Gün', 28]], SATIR = 34;
const IKON = {
  genel: 'M3 11l9-7 9 7M5 10v10h14V10', proje: 'M6 3h9l4 4v14H6zM9 12h7M9 16h7', plan: 'M4 5h9M8 12h10M5 19h7M4 3v18', para: 'M4 7h16v11H4zM12 10v5M7 7V4h10v3', tedarik: 'M3 7h11v10H3zM14 11h4l3 3v3h-7M7 19a1.500 1.500 0 100-.01M17 19a1.500 1.500 0 100-.01',
  saha: 'M4 17h16M6 17v-3a6 6 0 0112 0v3M10 8V6h4v2', kapanis: 'M5 21V4h13l-3 4 3 4H5', cevre: 'M5 19c0-9 5-14 14-14 0 9-5 14-14 14zM5 19l7-7', arac: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 5v4h4V5zM6 15v4h4v-4z' };
const MENU = [
  ['genel', 'Genel', [['pano', 'Pano'], ['ajanda', 'Ajanda'], ['projeler', 'Projelerim']]],
  ['proje', 'Sözleşme', [['sozlesme', 'Sözleşme'], ['teminat'], ['surec'], ['degisiklik'], ['yazisma'], ['rfi'], ['toplanti']]],
  ['plan', 'Planlama', [['program', 'İş Programı'], ['dort', '4D Model'], ['tasarim'], ['izin'], ['kaynak', 'İşgücü Planı'], ['ilerleme', 'İlerleme Eğrisi']]],
  ['para', 'Maliyet', [['maliyet', 'Maliyet Kalemleri'], ['metraj', 'Metraj'], ['analiz', 'Birim Fiyat Analizi'], ['hakedis', 'Hakediş'], ['fiyatfarki', 'Fiyat Farkı'], ['nakit', 'Nakit Akışı']]],
  ['tedarik', 'Tedarik', [['malzeme'], ['satinalma'], ['depo', 'Depo'], ['taseron', 'Taşeronlar']]],
  ['saha', 'Şantiye', [['gunluk', 'Günlük Rapor'], ['kalite'], ['denetim'], ['isg']]],
  ['kapanis', 'Kabul', [['eksik'], ['teslim']]],
  ['cevre', 'Sürdürülebilirlik', [['ayak', 'Karbon, Su ve Rapor Verisi'], ['surdur']]],
  ['arac', 'Araçlar', [['rapor', 'Aylık Rapor'], ['alistirma', 'Alıştırma'], ['ayar', 'Proje Ayarları']]]
];
const MENU_HEP = MENU.flatMap(m => m[2]), acikGrup = new Set();
const sayfaAdi = s => (MENU_HEP.find(m => m[0] === s) || [])[1] || BOLUMLER[s].ad;

/* ---------- sayılar ---------- */
function sayiOku(s) {
  s = String(s).replace(/[₺\s]/g, ''); if (!s) return 0;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  return /^\d+(\.\d*)?$|^\.\d+$/.test(s) ? Number(s) : NaN;
}

/* ---------- saklama ---------- */
function yukle() {
  try { const h = localStorage.getItem(ANAHTAR); if (h) { const x = JSON.parse(h); D = { aktif: x.aktif, projeler: x.projeler.map(duzenle), yedek: Motor.tarihMi(x.yedek) ? x.yedek : '', ilk: Motor.tarihMi(x.ilk) ? x.ilk : bugun() }; } }
  catch (e) { /* bozuk kaydı silmeden kenara al */ try { localStorage.setItem(ANAHTAR + '-bozuk', localStorage.getItem(ANAHTAR)); } catch (_) {} bildir('Kayıt okunamadı, bir kopyası kenara alındı.'); }
  if (!D || !D.projeler.length) { const p = ornekProje(); D = { aktif: p.id, projeler: [p], yedek: '', ilk: bugun() }; }
  /* ilk açılış: 4D sayfası projeyi kayıttan okur, bu yüzden hemen yaz */
  try { if (!localStorage.getItem(ANAHTAR)) sakla(); } catch (_) { /* depolama kapalı */ }
}
/* 4D model için seçilen çizimler ayrı saklanır; proje silinince onlar da gider */
function model4dSil(id) { try { const q = indexedDB.open('sakul-4d', 1); q.onupgradeneeded = () => q.result.createObjectStore('proje', { keyPath: 'id' }); q.onsuccess = () => { try { q.result.transaction('proje', 'readwrite').objectStore('proje').delete(id); } catch (e) { /* kayıt yok */ } q.result.close(); }; } catch (e) { /* tarayıcı desteklemiyor */ } }
function sakla() { try { localStorage.setItem(ANAHTAR, JSON.stringify(D)); } catch (e) { bildir('Kaydedilemedi! Tarayıcı belleği dolu ya da kapalı. Hemen yedek al.'); } }
function hazirla() { P = D.projeler.find(p => p.id === D.aktif) || D.projeler[0]; D.aktif = P.id; H = Motor.hesapla(P); U = uyarilariBul(P, H); }
let bekleyen = 0, ciziyor = false;
function degistir(fn) {
  const once = JSON.stringify(D);
  if (fn() === false) { gecikmeliCiz(); return; }
  { const q = D.projeler.find(p => p.id === D.aktif); if (q) esle(q); }
  if (JSON.stringify(D) !== once) { geri.push(once); if (geri.length > 40) geri.shift(); ileri.length = 0; hazirla(); izBirak(P, H, bugun()); sakla(); }
  hazirla(); gecikmeliCiz();
}
function gecikmeliCiz() { clearTimeout(bekleyen); bekleyen = setTimeout(ciz, 0); }
function gez(al, ver) { if (!al.length) return; ver.push(JSON.stringify(D)); D = JSON.parse(al.pop()); sakla(); hazirla(); ciz(); }
let bt; function bildir(m) { const b = $('#bildirim'); b.textContent = m; b.className = 'acik'; clearTimeout(bt); bt = setTimeout(() => b.className = '', 4500); }

/* ---------- çizim ---------- */
function ciz() {
  clearTimeout(bekleyen);
  const ae = document.activeElement, od = ae && ae.dataset ? ae.dataset.odak : null;
  /* Yazılmakta olan metin: ekran yenilenirken kaybolmasın */
  const yarim = od && ae.matches('input:not([type=checkbox]):not([type=date]):not([type=month]),textarea') && ae.value !== ae.defaultValue ? [ae.value, ae.selectionStart, ae.selectionEnd] : null;
  const pr = $('.program'); if (pr) kaydir = [pr.scrollLeft, pr.scrollTop];
  const ust = $('#ana').scrollTop;
  const say = {}; U.forEach(u => { say[u.b] = (say[u.b] || 0) + 1; });
  const LOGO = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 0v9M32 43.500v5" stroke="#e3a63c" stroke-width="2.400"/><path d="M41 18.500C40 13.500 36.500 11 32 11c-5.200 0-9 3-9 7.500 0 4.800 4 6.300 9 7.500s9 2.700 9 7.500c0 4.500-3.800 7.500-9 7.500-4.500 0-8-2.500-9-7.500" fill="none" stroke="#fff" stroke-width="5.600"/><path d="M27 48h10v3.500L32 62l-5-10.500z" fill="#e3a63c"/></svg>';
  const yt = $('#yan').scrollTop;
  $('#yan').innerHTML = `<div class="marka">${LOGO}<div><b>Şakül</b><small>Şantiye teknik ofisi</small></div></div>` + MENU.map(([g, ad, l]) => {
    const bu = l.some(([k]) => k === sayfa), ac = bu || acikGrup.has(g), n = l.reduce((a, [k]) => a + (say[k] || 0), 0);
    return `<button class="ust ${bu ? 'bu' : ''}" data-eylem="grup" data-d="${g}" aria-expanded="${ac}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IKON[g]}"/></svg><span>${ad}</span>${n && !ac ? `<i title="${n} uyarı">${n}</i>` : ''}</button>` + (ac ? `<div class="alt">${l.map(([k]) => `<button data-eylem="sayfa" data-d="${k}" ${sayfa === k ? 'aria-current="page"' : ''}><span>${K(sayfaAdi(k))}</span>${say[k] ? `<i title="${say[k]} uyarı">${say[k]}</i>` : ''}</button>`).join('')}</div>` : ''); }).join('');
  $('#yan').scrollTop = yt;
  $('#ust').innerHTML = `<button class="ikon menu" data-eylem="menu" aria-label="Menü">☰</button>
    <select data-degis="proje" aria-label="Proje seç">${D.projeler.map(p => `<option value="${p.id}" ${p === P ? 'selected' : ''}>${K(p.ad)}</option>`).join('')}</select>
    <button class="yeni" data-eylem="yeniProje">Yeni proje</button><button class="arad" data-eylem="ara" aria-label="Ara"><span>Ara</span><kbd>Ctrl K</kbd></button><span class="bosluk"></span><button class="ikon" data-eylem="tema" title="Açık / koyu görünüm" aria-label="Görünümü değiştir"><svg viewBox="0 0 20 20" width="18" aria-hidden="true" style="vertical-align:middle"><circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10 3a7 7 0 010 14z" fill="currentColor"/></svg></button>
    <button class="ikon" data-eylem="geri" ${geri.length ? '' : 'disabled'} title="Geri al (Ctrl+Z)" aria-label="Geri al">↶</button>
    <button class="ikon" data-eylem="ileri" ${ileri.length ? '' : 'disabled'} title="Yinele (Ctrl+Y)" aria-label="Yinele">↷</button>`;
  const f = { pano: cizPano, program: cizProgram, dort: cizDort, maliyet: cizMaliyet, hakedis: cizHakedis, ayak: cizAyak, alistirma: cizAlistirma, ayar: cizAyar, projeler: cizProjeler, ajanda: cizAjanda, sozlesme: cizSozlesme, metraj: cizMetraj, analiz: cizAnaliz, fiyatfarki: cizFiyatFarki, ilerleme: cizIlerleme, nakit: cizNakit, kaynak: cizKaynak, gunluk: cizGunluk, depo: cizDepo, taseron: cizTaseron, rapor: cizRapor }[sayfa];
  $('#ana').className = 's-' + sayfa;
  ciziyor = true;
  $('#ana').innerHTML = H.hata && !['program', 'ayar', 'projeler'].includes(sayfa) ? baslik(P.ad, K(H.hata)) : f ? f() : cizBolum(sayfa);
  ciziyor = false;
  $('#ana').scrollTop = ust;
  if (sayfa === 'program') { const y = $('.program'); if (y) { if (kaydir) { y.scrollLeft = kaydir[0]; y.scrollTop = kaydir[1]; } } }
  if (od) { const e = document.querySelector(`[data-odak="${CSS.escape(od)}"]`); if (e) { e.focus({ preventScroll: true }); if (yarim) { e.value = yarim[0]; try { e.setSelectionRange(yarim[1], yarim[2]); } catch (_) {} e.dataset.yarim = '1'; } } }
}
const baslik = (a, m, ek = '') => `<div class="baslik"><div><h1>${K(a)}</h1>${m ? `<p>${m}</p>` : ''}</div><div class="dugmeler">${ek}</div></div>`;
const isSecenek = v => `<option value="">Bağlı iş yok</option>` + P.isler.map((t, i) => Motor.ozetMi(P.isler, i) ? '' : `<option value="${t.id}" ${t.id === v ? 'selected' : ''}>${i + 1}. ${K(t.ad || 'Adsız iş')}</option>`).join('');
const isAdi = id => { const i = P.isler.findIndex(t => t.id === id); return i < 0 ? '' : `${i + 1}. ${P.isler[i].ad}`; };

function cizPano() {
  if (H.hata) return baslik(P.ad, K(H.hata));
  const m = Motor.maliyetOzet(P), son = P.hakedisler.length ? Motor.hakedisHesapla(P, P.hakedisler.length - 1) : null, bg = bugun();
  const sapma = P.temel ? Motor.gunFark(P.temel.bit, H.bit) : null;
  const yakin = P.isler.filter((t, i) => { const s = H.son[t.id]; return !s.ozet && s.yuzde < 100 && s.bas <= Motor.gunEkle(bg, 14); }).sort((a, b) => H.son[a.id].bas < H.son[b.id].bas ? -1 : 1);
  const ev = evreler(P, H), g = gecikme(P, H), yg = D.yedek ? Motor.gunFark(D.yedek, bg) : Motor.gunFark(D.ilk || bg, bg);
  return baslik(P.ad, [P.tip ? GRUP[P.tip].ad : '', NITELIK[P.nitelik] && P.tip ? NITELIK[P.nitelik] : '', P.sozlesme.isveren].filter(Boolean).map(K).join(', ') || 'İş grubunu Proje Ayarları’ndan seçebilirsin.', '<button data-eylem="sayfa" data-d="rapor">Aylık rapor</button><button data-eylem="sayfa" data-d="ajanda">Ajanda</button>') +
  (yg >= 7 ? `<p class="serit2">Kayıtların yalnız bu tarayıcıda duruyor. ${D.yedek ? `Son yedek ${yg} gün önce.` : 'Hiç yedek alınmadı.'} <button class="kucuk" data-eylem="yedekTum">Şimdi yedekle</button></p>` : '') + `
  <ol class="evre" aria-label="Projenin aşamaları">${ev.map(e => `<li style="--y:${e.y || 0}"><button data-eylem="sayfa" data-d="${e.k}"><span>${e.ad}</span><b>${e.y == null ? '–' : '%' + e.y}</b></button></li>`).join('')}</ol>
  <dl class="ozet">
    <div><dt>İlerleme</dt><dd>%${H.yuzde}</dd><span class="cubuk"><b style="width:${H.yuzde}%"></b></span></div>
    <div><dt>Bitiş</dt><dd>${trTarih(H.bit)}</dd><small class="${sapma > 0 || g && g.gun > 0 ? 'kotu' : ''}">${g && g.gun > 0 ? `Sözleşme sonundan ${g.gun} gün geç` : sapma == null ? 'Temel plan kaydedilmedi' : sapma === 0 ? 'Temel planla aynı' : `Temel plandan ${Math.abs(sapma)} gün ${sapma > 0 ? 'geç' : 'erken'}`}</small></div>
    <div><dt>Sözleşme tutarı</dt><dd>${para(m.satis)}</dd><small>Planlanan maliyet ${para(m.plan)}</small></div>
    <div><dt>Bugüne kadar hakediş</dt><dd>${para(son ? son.kumulatif : 0)}</dd><small>${m.satis && son ? `Sözleşmenin %${sf(son.kumulatif / m.satis * 100, 1)} kadarı, KDV hariç` : 'KDV hariç'}</small></div>
  </dl>
  <div class="ikili"><section><h2>Dikkat isteyenler</h2>${U.length ? `<ul class="uyari">${U.map(u => { if (u.git) return `<li class="o${u.on}"><button data-eylem="sayfa" data-d="${u.git}"><small>${K(sayfaAdi(u.git))}</small><b>${K(u.ad)}</b><span>${K(u.metin)}</span></button></li>`; if (u.b === 'ayak') return `<li class="o${u.on}"><button data-eylem="ayakAc" data-d="${u.yil}"><small>Karbon, Su ve Rapor Verisi</small><b>${K(u.ad)}</b><span>${K(u.metin)}</span></button></li>`; const r = P[u.b].find(x => x.id === u.id); return `<li class="o${u.on}"><button data-eylem="kayitAc" data-b="${u.b}" data-d="${u.id}"><small>${K(BOLUMLER[u.b].ad)}</small><b>${K(r.ad)}</b><span>${K(u.metin)}</span></button></li>`; }).join('')}</ul>` : '<p class="bos">Geciken onay, izin veya açık kayıt yok.</p>'}</section>
  <section><h2>Süren ve iki hafta içinde başlayacak işler</h2>${yakin.length ? `<ul class="yakin">${yakin.map(t => { const s = H.son[t.id]; return `<li><button data-eylem="isAc" data-d="${t.id}"><b>${K(t.ad || 'Adsız iş')}</b><span>${trTarih(s.bas)}${s.kilometre ? '' : ' – ' + trTarih(s.bit)}</span><em class="${s.bit < bg ? 'kotu' : ''}">${s.bit < bg ? 'bitmeliydi, ' : ''}%${s.yuzde}</em></button></li>`; }).join('')}</ul>` : '<p class="bos">Yakında başlayacak iş yok.</p>'}</section></div>`;
}

/* ---------- iş programı ---------- */
function gorunen() {
  const l = []; let gizli = Infinity;
  P.isler.forEach((t, i) => { if (t.seviye > gizli) return; gizli = Infinity; l.push(i); if (t.kapali && Motor.ozetMi(P.isler, i)) gizli = t.seviye; });
  return l;
}
function cizProgram() {
  const d = (e, a, t) => `<button data-eylem="${e}" title="${t || a}" ${secili || e === 'isEkle' ? '' : 'disabled'}>${a}</button>`;
  let x = `<div class="arac">${d('isEkle', '+ İş', 'Seçili satırın altına iş ekle')}${d('iceri', '→ Alt iş', 'Bir üstteki işin altına al')}${d('disari', '← Üste al', 'Bir seviye dışarı al')}${d('yukari', '↑', 'Yukarı taşı')}${d('asagi', '↓', 'Aşağı taşı')}${d('isAyrinti', 'Ayrıntı')}${d('isSil', 'Sil')}
    <span class="bosluk"></span><button class="mobil" data-eylem="mobil">${mobilCizelge ? 'Liste' : 'Çizelge'}</button>
    <span class="grup" role="group" aria-label="Ölçek">${OLCEK.map((o, i) => `<button data-eylem="olcek" data-d="${i}" aria-pressed="${olcek === i}">${o[0]}</button>`).join('')}</span>
    <button data-eylem="temel" title="Bugünkü planı, sonra karşılaştırmak için sakla">Temel planı kaydet</button><button data-eylem="csv">Excel'e aktar</button><button data-eylem="basProgram">Yazdır (A3)</button></div>`;
  if (!P.isler.length) return x + `<div class="bosyer"><h2>Henüz iş yok</h2><p>İlk işi ekle, sonra Enter ile alt alta devam et.</p><button class="ana" data-eylem="isEkle">İlk işi ekle</button></div>`;
  if (H.uyarilar.length) x += `<div class="serit">${H.uyarilar.map(u => K(u.metin)).join(' ')}</div>`;
  const l = gorunen(), engel = new Set(U.filter(u => u.gun || u.gorev).map(u => u.gorev || (BOLUMLER[u.b] ? P[u.b].find(r => r.id === u.id) || {} : {}).isId));
  let sol = l.map(i => {
    const t = P.isler[i], s = H.son[t.id], o = s.ozet, g = (a, v, e = '') => `<input data-is="${a}" data-d="${t.id}" data-odak="${a}-${t.id}" value="${K(v)}" ${e} autocomplete="off">`;
    return `<div class="satir ${t.kayit} ${o ? 'oz' : ''} ${secili === t.id ? 'sec' : ''}" data-satir="${t.id}"><span class="no">${i + 1}</span>
      <span class="ad" style="padding-left:${t.seviye * 16}px">${o ? `<button class="kat" data-eylem="katla" data-d="${t.id}" aria-label="${t.kapali ? 'Aç' : 'Kapat'}">${t.kapali ? '▸' : '▾'}</button>` : '<span class="kat"></span>'}${g('ad', t.ad, `placeholder="İş adı" aria-label="İş adı, satır ${i + 1}"`)}${engel.has(t.id) ? '<i class="engel" title="Tarihi geçmiş ya da malzemesi yetişmiyor. Ayrıntı Pano’da">!</i>' : ''}</span>
      <span>${o ? `<output>${s.sure} g</output>` : g('sure', t.sure, 'inputmode="numeric" aria-label="Süre, iş günü"')}</span>
      <span>${o ? `<output>${trTarih(s.bas)}</output>` : `<input type="date" data-is="enErken" data-d="${t.id}" data-odak="enErken-${t.id}" value="${s.bas}" aria-label="Başlangıç" class="${t.enErken ? 'sabit' : ''}" ${t.enErken ? `title="En erken ${trTarih(t.enErken)}"` : ''}>`}</span>
      <span><output>${trTarih(s.bit)}</output></span>
      <span>${o ? '' : g('oncul', Motor.onculYaz(t.oncul, P.isler), 'aria-label="Öncüller" placeholder="–"')}</span>
      <span>${o ? `<output>${s.yuzde}</output>` : g('yuzde', t.yuzde, 'inputmode="numeric" aria-label="Yüzde tamamlanan"')}</span></div>`;
  }).join('');
  const A = ayakProgram(P, H, bugun()).filter(x => x.gorunur);
  sol += A.map(x => `<div class="satir ayaks ${x.ozet ? 'oz' : ''}"><span class="no">•</span>
      <span class="ad" style="padding-left:${x.seviye * 16}px">${x.ozet ? `<button class="kat" data-eylem="ayakKatla" data-d="${x.id}" aria-label="${x.acik ? 'Kapat' : 'Aç'}">${x.acik ? '▾' : '▸'}</button>` : '<span class="kat"></span>'}<button class="ayakad" data-eylem="ayakAc" data-d="${x.yil}" title="${K(x.ad)}. Bölümü aç">${K(x.ad)}</button>${x.gec ? `<i class="engel" title="${x.tur === 'veri' ? 'Biten aylarda boş veri var' : 'Gecikmiş adım ya da eksik ay var'}">!</i>` : ''}</span>
      <span><output>${x.sure}${x.ozet && x.sure < 1000 ? ' g' : ''}</output></span><span><output>${trTarih(x.bas)}</output></span>
      <span${x.tur === 'adim' ? ' class="ikis"' : ''}>${x.tur === 'adim' ? `<input type="date" data-adimt="${x.k}" data-yil="${x.yil}" data-odak="pt-${x.id}" value="${x.bit}" aria-label="Son tarih: ${x.yil}, ${x.ad}">` : `<output>${trTarih(x.bit)}</output></span><span>`}</span>
      <span>${x.tur === 'adim' ? `<input type="checkbox" data-adimb="${x.k}" data-yil="${x.yil}" data-odak="pb-${x.id}" ${x.bitti ? 'checked' : ''} title="Yapıldı" aria-label="Yapıldı: ${x.yil}, ${x.ad}">` : `<output>${x.yuzde}</output>`}</span></div>`).join('');
  const c = cizelge(l, A);
  return x + `<div class="program ${mobilCizelge ? 'cizelge' : ''}"><div class="sol"><div class="satir kafa"><span class="no"></span><span>İş adı</span><span>Süre</span><span>Başlangıç</span><span>Bitiş</span><span title="Bu işten önce olması gereken işler. Örnek: 3 veya 3FS+2">Öncül</span><span>%</span></div>${sol}</div>
    <div class="sag" style="width:${c.en}px"><svg class="kafa" width="${c.en}" height="44">${c.kafa}</svg><svg width="${c.en}" height="${(l.length + A.length) * SATIR}">${c.govde}</svg></div></div>
    <div class="aciklama"><span><i class="k1"></i>Normal</span><span><i class="k2"></i>Kritik: gecikirse proje gecikir</span><span><i class="k4"></i>Tasarım</span><span><i class="k5"></i>Resmî izin</span><span><i class="k6"></i>Kritik tasarım veya izin</span><span><i class="k3"></i>Temel plan</span><span><i class="k7"></i>Karbon ve su verisi (proje bitişini etkilemez)</span><span>Süreler iş günüdür.</span></div>`;
}
function cizelge(l, A) {
  const px = OLCEK[olcek][1]; let ilk = H.bas, son = H.bit;
  if (P.temel) for (const id in P.temel.isler) { const t = P.temel.isler[id]; if (t.bas < ilk) ilk = t.bas; if (t.bit > son) son = t.bit; }
  for (const x of A) { if (x.bas < ilk) ilk = x.bas; if (x.bit > son) son = x.bit; }
  ilk = Motor.gunEkle(ilk, -7); while (new Date(Motor.coz(ilk)).getUTCDay() !== 1) ilk = Motor.gunEkle(ilk, -1);
  const n = Math.max(Motor.gunFark(ilk, son) + 28, Math.ceil(900 / px)), en = n * px, X = s => Motor.gunFark(ilk, s) * px, boy = (l.length + A.length) * SATIR;
  let kafa = '', g = '';
  for (let i = 0; i < n; i++) {
    const s = Motor.gunEkle(ilk, i), gun = +s.slice(8), hg = new Date(Motor.coz(s)).getUTCDay(), x = i * px;
    if (gun === 1 || i === 0) { if (i === 0 && +Motor.gunEkle(s, 5).slice(8) < 6) {} else kafa += `<text x="${x + 5}" y="16" class="ay">${AYLAR[+s.slice(5, 7) - 1]} ${s.slice(0, 4)}</text>`; if (gun === 1) { kafa += `<path d="M${x} 0V44"/>`; g += `<path class="ayc" d="M${x} 0V${boy}"/>`; } }
    if (olcek === 2) kafa += `<text x="${x + px / 2}" y="36" text-anchor="middle">${gun}</text>`; else if (hg === 1 && (olcek === 1 || gun <= 31 && i % 14 === 0)) kafa += `<text x="${x + 3}" y="36">${gun}</text>`;
    if (olcek && !H.tk.calisir(s)) g += `<rect class="tatil" x="${x}" width="${px}" height="${boy}"/>`;
  }
  const yer = {};
  l.forEach((i, r) => {
    const t = P.isler[i], s = H.son[t.id], y = r * SATIR, x = X(s.bas), w = X(s.bit) + px - x, tb = P.temel && P.temel.isler[t.id];
    yer[t.id] = { x: s.kilometre ? x + px - 6 : x, x2: s.kilometre ? x + px + 6 : x + w, y: y + 15 };
    g += `<path class="cz" d="M0 ${y + SATIR - .5}H${en}"/>`;
    if (tb) g += `<rect class="temel" x="${X(tb.bas)}" y="${y + 25}" width="${X(tb.bit) + px - X(tb.bas)}" height="4"/>`;
    const ip = `<title>${K(t.ad)}\n${trTarih(s.bas)} – ${trTarih(s.bit)}, %${s.yuzde}\nBolluk: ${s.bolluk} iş günü</title>`, kl = (s.kritik && s.yuzde < 100 ? 'kr ' : '') + (t.kayit || '');
    if (s.ozet) g += `<path class="ozb" data-is-ac="${t.id}" d="M${x} ${y + 10}H${x + w}V${y + 21}L${x + w - 5} ${y + 16}H${x + 5}L${x} ${y + 21}Z">${ip}</path>`;
    else if (s.kilometre) g += `<path class="mil ${kl}" data-is-ac="${t.id}" d="M${x + px} ${y + 7}l8 8l-8 8l-8-8z">${ip}</path>`;
    else g += `<g class="bar ${kl}" data-is-ac="${t.id}">${ip}<rect x="${x}" y="${y + 7}" width="${w}" height="16" rx="2"/><rect class="dolu" x="${x}" y="${y + 7}" width="${w * s.yuzde / 100}" height="16" rx="2"/></g>`;
    if (!s.ozet) g += `<text x="${(s.kilometre ? x + px + 6 : x + w) + 12}" y="${y + 19}">${K(t.ad)}</text>`;
  });
  for (const i of l) for (const o of P.isler[i].oncul) {
    const a = yer[o.id], b = yer[P.isler[i].id]; if (!a || !b || H.son[P.isler[i].id].ozet || H.son[o.id].ozet) continue;
    const bs = o.tip === 'FS' || o.tip === 'FF', vs = o.tip === 'FS' || o.tip === 'SS', x1 = bs ? a.x2 : a.x, x2 = vs ? b.x : b.x2, u = x1 + (bs ? 6 : -6), v = x2 + (vs ? -7 : 7), or = a.y + (b.y > a.y ? 13 : -13);
    g += `<path class="bag" d="M${x1} ${a.y}H${u}${(vs ? v >= u : v <= u) ? `V${b.y}` : `V${or}H${v}V${b.y}`}H${x2}"/><path class="uc" d="M${x2} ${b.y}l${vs ? -5 : 5}-3v6z"/>`;
  }
  let onceki = null;
  A.forEach((q, r) => {
    const y = (l.length + r) * SATIR, x = X(q.bas), w = X(q.bit) + px - x, e = `data-eylem="ayakAc" data-d="${q.yil}"`, ip = `<title>${q.ozet ? '' : q.yil + ' verisi: '}${K(q.ad)}\n${q.mil ? '' : trTarih(q.bas) + ' – '}${trTarih(q.bit)}${q.bitti ? '\nYapıldı, ' + trTarih(q.bitti) : q.gec ? '\nGecikme veya eksik var' : ''}</title>`;
    g += `<path class="cz" d="M0 ${y + SATIR - .5}H${en}"/>`;
    if (q.ozet) { g += `<path class="ozb ayaks" ${e} d="M${x} ${y + 10}H${x + w}V${y + 21}L${x + w - 5} ${y + 16}H${x + 5}L${x} ${y + 21}Z">${ip}</path>`; onceki = null; return; }
    const x1 = q.mil ? x + px - 8 : x, x2 = q.mil ? x + px + 8 : x + w;
    if (q.mil) g += `<path class="mil ayaks ${q.gec ? 'gec' : ''} ${q.bitti ? 'bitti' : ''}" ${e} d="M${x + px} ${y + 7}l8 8l-8 8l-8-8z">${ip}</path>`;
    else g += `<g class="bar ayaks ${q.gec ? 'gec' : ''}" ${e}>${ip}<rect x="${x}" y="${y + 7}" width="${w}" height="16" rx="2"/><rect class="dolu" x="${x}" y="${y + 7}" width="${w * q.yuzde / 100}" height="16" rx="2"/></g>`;
    g += `<text x="${x2 + 8}" y="${y + 19}">${K(q.ad)}</text>`;
    if (onceki && x1 >= onceki.x - 8) g += `<path class="bag" d="M${onceki.x} ${onceki.y}h3V${y + 15}H${Math.max(x1, onceki.x + 3)}"/>${x1 > onceki.x + 8 ? `<path class="uc" d="M${x1} ${y + 15}l-5-3v6z"/>` : ''}`;
    onceki = { x: x2, y: y + 15 };
  });
  const bx = X(bugun()); if (bx >= 0 && bx < en) g += `<path class="bugun" d="M${bx + px / 2} 0V${boy}"><title>Bugün</title></path>`;
  return { kafa, govde: g, en };
}
function isDegis(id, alan, v) {
  degistir(() => {
    const t = P.isler.find(x => x.id === id); if (!t) return false;
    if (alan === 'ad') t.ad = v.trim();
    else if (alan === 'sure') { const n = Number(v.replace(/\s*(g|gün)$/i, '')); if (!Number.isInteger(n) || n < 0 || n > 2000 || v.trim() === '') { bildir('Süre 0 ile 2000 arasında tam iş günü olmalı. 0 yazarsan kilometre taşı olur.'); return false; } t.sure = n; }
    else if (alan === 'yuzde') { const n = Number(v.replace('%', '')); if (!Number.isInteger(n) || n < 0 || n > 100) { bildir('Yüzde 0 ile 100 arasında olmalı.'); return false; } t.yuzde = n; durumEsle(t); }
    else if (alan === 'oncul') { const r = Motor.onculCoz(v, P.isler, id); if (r.hata) { bildir(r.hata); return false; } t.oncul = r.oncul; }
    else if (alan === 'enErken') {
      if (v && (v < '2000-01-01' || v > '2100-01-01')) return false;
      t.enErken = v; const s = Motor.hesapla(P).son[id];
      if (v && v < P.baslangic) bildir('İş, proje başlangıcından önce başlayamaz. Proje Ayarları’ndan başlangıcı değiştirebilirsin.');
      else if (v && s.bas > v && H.tk.calisir(v)) bildir('Öncülü bitmediği için iş bu tarihte başlayamıyor.');
      else if (v && s.bas > v) bildir('Seçtiğin gün tatil, iş sonraki iş gününe kaydı.');
    }
  });
}
/* yüzde <-> durum */
function durumEsle(t) { if (!t.kayit) return; const r = P[t.kayit].find(x => x.gorev === t.id), B = BOLUMLER[t.kayit], l = B.alanlar.find(a => a[0] === 'durum')[2]; if (!r) return; if (t.yuzde === 100) r.durum = B.biten[0]; else if (B.biten.includes(r.durum) || r.durum === l[0] && t.yuzde) r.durum = l[t.yuzde ? 1 : 0]; }
const blok = i => Motor.altlar(P.isler, i);
function seviyeDuzelt() { let o = -1; for (const t of P.isler) { t.seviye = Math.min(t.seviye, o + 1); o = t.seviye; } }
function tasi(yon) {
  degistir(() => {
    const l = P.isler, i = l.findIndex(t => t.id === secili); if (i < 0) return false; const s = l[i].seviye, son = blok(i);
    if (yon < 0) { let j = i - 1; while (j >= 0 && l[j].seviye > s) j--; if (j < 0 || l[j].seviye < s) return false; const b = l.splice(i, son - i); l.splice(j, 0, ...b); }
    else { if (son >= l.length || l[son].seviye < s) return false; const s2 = blok(son), b = l.splice(i, son - i); l.splice(s2 - b.length, 0, ...b); }
  });
}
function kademe(yon) {
  degistir(() => {
    const l = P.isler, i = l.findIndex(t => t.id === secili); if (i < 0) return false;
    if (yon > 0 && (!i || l[i].seviye > l[i - 1].seviye) || yon < 0 && !l[i].seviye) return false;
    const son = blok(i); for (let j = i; j < son; j++) l[j].seviye += yon; seviyeDuzelt();
  });
}
function isEkle() {
  let id; degistir(() => {
    const l = P.isler, i = l.findIndex(t => t.id === secili), t = yeniIs('', 1, 0); id = t.id;
    if (i < 0) { t.seviye = l.length ? l[l.length - 1].seviye : 0; l.push(t); }
    else if (Motor.ozetMi(l, i)) { t.seviye = l[i].seviye + 1; l[i].kapali = false; l.splice(i + 1, 0, t); }
    else { t.seviye = l[i].seviye; l.splice(i + 1, 0, t); }
    secili = id;
  });
  ciz(); /* hemen: Enter'dan sonra hızlı yazılan harf boşluğa düşmesin */
  const e = document.querySelector(`[data-odak="ad-${id}"]`); if (e) { e.focus(); e.scrollIntoView({ block: 'nearest' }); }
}
function isSil() {
  const i = P.isler.findIndex(t => t.id === secili); if (i < 0) return; const son = blok(i), n = son - i;
  if (n > 1 && !confirm(`“${P.isler[i].ad}” ve altındaki ${n - 1} iş silinecek. Silinsin mi?`)) return;
  degistir(() => {
    isleriKaldir(P, P.isler.slice(i, son).map(t => t.id));
    seviyeDuzelt(); secili = (P.isler[Math.min(i, P.isler.length - 1)] || {}).id || null;
  });
  bildir('Silindi. ↶ ile geri alabilirsin.');
}
function isPencere(id) {
  const i = P.isler.findIndex(t => t.id === id), t = P.isler[i]; if (!t) return; const s = H.son[id]; secili = id;
  if (t.kayit) { const r = P[t.kayit].find(x => x.gorev === id); if (r) return kayitPencere(t.kayit, r.id); }
  const bagli = []; for (const b in BOLUMLER) P[b].forEach(r => { if (r.isId === id) bagli.push([b, r]); });
  pencere(`${i + 1}. ${t.ad || 'Adsız iş'}`, `
    <p class="bilgi">${trTarih(s.bas)} – ${trTarih(s.bit)}. ${s.ozet ? 'Özet iş: tarihleri altındaki işlerden gelir.' : s.kritik ? 'Kritik yolda: gecikirse proje bitişi de gecikir.' : `${s.bolluk} iş günü bolluğu var: bu kadar gecikse proje bitişi değişmez.`}</p>
    <label class="tam">İş adı<input name="ad" value="${K(t.ad)}"></label>
    ${s.ozet ? '' : `<label>Süre (iş günü)<input name="sure" inputmode="numeric" value="${t.sure}"></label><label>Tamamlanan %<input name="yuzde" inputmode="numeric" value="${t.yuzde}"></label>
    <label>En erken başlangıç<input type="date" name="enErken" value="${t.enErken}"></label><label>Öncüller<input name="oncul" value="${K(Motor.onculYaz(t.oncul, P.isler))}" placeholder="3; 5SS+2"></label>
    <details class="tam"><summary>Öncül nasıl yazılır?</summary><p>Satır numarasını yaz. <b>3</b> ya da <b>3FS</b>: 3 bitince başla. <b>3SS</b>: 3 ile birlikte başla. <b>3FF</b>: 3 ile birlikte bit. <b>3SF</b>: 3 başlayınca bit, nadir kullanılır. <b>+2</b> iki iş günü bekletir, <b>-2</b> iki gün öne alır.</p></details>`}
    <label class="${s.ozet ? 'tam' : ''}">Sorumlu<input name="sorumlu" value="${K(t.sorumlu)}"></label>${s.ozet ? '' : `<label>Günlük kişi sayısı<input name="kisi" inputmode="numeric" value="${t.kisi || ''}"></label>`}<label class="tam">Not<textarea name="not" rows="3">${K(t.not)}</textarea></label>
    ${bagli.length ? `<div class="tam"><h3>Bağlı kayıtlar</h3><ul class="bagli">${bagli.map(([b, r]) => `<li>${K(BOLUMLER[b].ad)}: ${K(r.ad)} <em>${K(r.durum)}</em></li>`).join('')}</ul></div>` : ''}`, v => {
    let hata = null;
    if (!s.ozet) {
      const sure = Number(v.sure), yz = Number(v.yuzde), kisi = Number(v.kisi || 0), o = Motor.onculCoz(v.oncul, P.isler, id);
      hata = v.sure.trim() === '' || !Number.isInteger(sure) || sure < 0 || sure > 2000 ? 'Süre 0 ile 2000 arasında tam sayı olmalı.' : !Number.isInteger(yz) || yz < 0 || yz > 100 ? 'Yüzde 0 ile 100 arasında olmalı.' : v.enErken && (v.enErken < '2000-01-01' || v.enErken > '2100-01-01') ? 'Tarihi kontrol et.' : !Number.isInteger(kisi) || kisi < 0 || kisi > 9999 ? 'Kişi sayısı tam sayı olmalı.' : o.hata;
      if (hata) return hata;
      degistir(() => Object.assign(P.isler.find(x => x.id === id), { ad: v.ad.trim(), sure, yuzde: yz, enErken: v.enErken, oncul: o.oncul, sorumlu: v.sorumlu, not: v.not, kisi }) && true);
    } else degistir(() => { Object.assign(P.isler.find(x => x.id === id), { ad: v.ad.trim(), sorumlu: v.sorumlu, not: v.not }); });
  });
}

/* ---------- pencere ---------- */
let kaydetFn = null;
function pencere(ad, ic, kaydet, sil) {
  kaydetFn = kaydet; const p = $('#pencere');
  p.innerHTML = `<form method="dialog"><h2>${K(ad)}</h2><div class="alan">${ic}</div><p class="hata" role="alert"></p><footer>${sil ? `<button type="button" class="sil" data-eylem="pencereSil">Sil</button>` : ''}<span class="bosluk"></span><button type="button" data-eylem="pencereKapat">Vazgeç</button><button class="ana" type="submit">Kaydet</button></footer></form>`;
  p.silFn = sil; if (!p.open) p.showModal();
}
$('#pencere').addEventListener('submit', e => { e.preventDefault(); const fd = new FormData(e.target), h = kaydetFn(Object.fromEntries(fd), fd); if (h) $('#pencere .hata').textContent = h; else $('#pencere').close(); });

/* ---------- kayıt bölümleri ---------- */
const rol = (B, d) => B.biten.includes(d) ? 'tamam' : ['Reddedildi', 'Revize istendi', 'Eksik istendi', 'Bulgu açık', 'Revizyonda'].includes(d) ? 'kotu' : '';
function cizBolum(b) {
  const B = BOLUMLER[b], ad = Object.fromEntries(B.alanlar.map(a => [a[0], a[1]])), tip = Object.fromEntries(B.alanlar.map(a => [a[0], a[2]]));
  const l = P[b].filter(r => suz === 'hepsi' || (suz === 'acik') !== B.biten.includes(r.durum)), uy = {}; U.forEach(u => { if (u.b === b) uy[u.id] = u; });
  const h = (r, a) => B.gorevli && ['bas', 'bit', 'bolluk'].includes(a) ? (s => !s ? '–' : a !== 'bolluk' ? trTarih(s[a]) : s.yuzde === 100 ? '–' : s.kritik ? '<b class="kotu">Kritik</b>' : s.bolluk + ' iş günü')(H.son[r.gorev]) : a === 'risk' ? (r.olasilik && r.siddet ? (x => `<span class="risk r${x >= 15 ? 3 : x >= 8 ? 2 : 1}">${x}</span>`)(r.olasilik * r.siddet) : '–')
    : a === 'ilerleme' ? (r.hedef ? `<span class="cubuk"><b style="width:${Math.min(100, r.gercek / r.hedef * 100)}%"></b></span><small>${sf(r.gercek)} / ${sf(r.hedef)} ${K(r.birim)}</small>` : '–')
    : a === 'teklif' ? (l => l.length ? `${para(Math.min(...l))}<small>${l.length} teklifin en düşüğü</small>` : '–')([r.t1, r.t2, r.t3].filter(x => x > 0)) : tip[a] === 'para' ? (r[a] === '' || r[a] == null ? '–' : para(r[a])) : tip[a] === 'sayi' ? (r[a] === '' || r[a] == null ? '–' : sf(r[a])) : a === 'temin' ? (r.temin ? sf(r.temin) + ' gün' : '–') : tip[a] === 'tarih' ? trTarih(r[a]) || '–' : K(r[a]) || '–';
  return baslik(B.ad, B.acik, `<span class="grup" role="group" aria-label="Süzgeç">${[['hepsi', 'Hepsi'], ['acik', 'Açık'], ['bitti', 'Biten']].map(([k, a]) => `<button data-eylem="suz" data-d="${k}" aria-pressed="${suz === k}">${a}</button>`).join('')}</span>${B.gorevli ? '<button data-eylem="listeden">Listeden ekle</button>' : B.hazir ? `<button data-eylem="hazirdan" data-d="${b}">Hazır listeden</button>` : ''}<button class="ana" data-eylem="kayitYeni">Yeni ekle</button>`) +
    (l.length ? `<div class="tablo"><table><thead><tr>${B.liste.map(a => `<th>${a === 'teklif' ? 'En düşük teklif' : a === 'risk' ? 'Risk puanı' : a === 'ilerleme' ? 'İlerleme' : a === 'bas' ? 'Başlangıç' : a === 'bit' ? 'Bitiş' : a === 'bolluk' ? 'Bolluk' : K(ad[a])}</th>`).join('')}<th>${B.gorevli ? 'Bunu bekleyenler' : 'Bağlı iş'}</th><th>Durum</th>${B.gorevli ? '<th></th>' : ''}</tr></thead><tbody>${l.map(r => `<tr data-kayit="${r.id}">${B.liste.map(a => `<td>${a === 'ad' ? `<button class="bag" data-eylem="kayitAc" data-b="${b}" data-d="${r.id}">${h(r, a)}</button>${uy[r.id] ? `<small class="o${uy[r.id].on}">${K(uy[r.id].metin)}</small>` : ''}` : h(r, a)}</td>`).join('')}<td>${K(B.gorevli ? bekleyenler(r.gorev) : isAdi(r.isId)) || '–'}</td><td><span class="durum ${rol(B, r.durum)}">${K(r.durum)}</span></td>${B.gorevli ? `<td><button class="ikon" data-eylem="kayitSil" data-b="${b}" data-d="${r.id}" title="Listeden ve programdan çıkar" aria-label="Sil: ${K(r.ad)}">×</button></td>` : ''}</tr>`).join('')}</tbody>${B.topla ? `<tfoot><tr><td colspan="${B.liste.length + 2}">Listedeki toplam: ${para(l.filter(r => !['İptal', 'İade edildi', 'Süresi bitti'].includes(r.durum)).reduce((a, r) => a + (+r[B.topla] || 0), 0))}</td></tr></tfoot>` : ''}</table></div>`
      : `<div class="bosyer"><h2>${P[b].length ? 'Bu süzgeçte kayıt yok' : 'Henüz kayıt yok'}</h2>${P[b].length ? '' : '<p>“Yeni ekle” ile başla.</p>'}</div>`);
}
const bekleyenler = id => { const l = P.isler.filter(t => t.oncul.some(o => o.id === id)).map(t => t.ad); return l.slice(0, 2).join(', ') + (l.length > 2 ? ` ve ${l.length - 2} iş daha` : ''); };
function gorevPencere(b, id) {
  const B = BOLUMLER[b], r = P[b].find(x => x.id === id) || {}, t = P.isler.find(x => x.id === r.gorev), s = t && H.son[t.id], oz = s && s.ozet;
  const ard = P.isler.filter((x, i) => x !== t && !Motor.ozetMi(P.isler, i));
  pencere(id ? r.ad : 'Yeni: ' + B.tek, (s ? `<p class="bilgi">${trTarih(s.bas)} – ${trTarih(s.bit)}. ${s.kritik ? 'Kritik yolda: gecikirse proje bitişi de gecikir.' : `${s.bolluk} iş günü bolluğu var.`}</p>` : '') +
    alanCiz(B, r) + (oz ? '' : `<label>Süre (iş günü)<input name="_sure" inputmode="numeric" value="${t ? t.sure : 5}"></label><label>En erken başlangıç<input type="date" name="_en" value="${t ? t.enErken : ''}"></label>
    <label class="tam">Neyi bekliyor? (satır no)<input name="_onc" value="${t ? K(Motor.onculYaz(t.oncul, P.isler)) : ''}" placeholder="3; 5SS+2"></label>
    <fieldset class="tam ard"><legend>Hangi işler bunu beklesin?</legend>${ard.map(x => `<label class="gun"><input type="checkbox" name="_ard" value="${x.id}" ${t && x.oncul.some(o => o.id === t.id) ? 'checked' : ''}>${P.isler.indexOf(x) + 1}. ${K(x.ad || 'Adsız iş')}</label>`).join('') || 'Başka iş yok.'}</fieldset>`), (v, fd) => {
    if (!v.ad.trim()) return 'Ad boş olamaz.';
    const deger = {}; for (const [a] of B.alanlar) deger[a] = v[a]; deger.ad = v.ad.trim();
    if (oz) { degistir(() => { Object.assign(P[b].find(x => x.id === id), deger); P.isler.find(x => x.id === t.id).ad = deger.ad; }); return; }
    const sure = Number(v._sure); if (v._sure.trim() === '' || !Number.isInteger(sure) || sure < 0 || sure > 2000) return 'Süre 0 ile 2000 arasında tam sayı olmalı.';
    if (v._en && (v._en < '2000-01-01' || v._en > '2100-01-01')) return 'Tarihi kontrol et.';
    const o = Motor.onculCoz(v._onc, P.isler, t ? t.id : ''); if (o.hata) return o.hata;
    const sec = new Set(fd.getAll('_ard')), kim = t ? t.id : 'yeni';
    const dene = P.isler.map(x => x === t ? Object.assign({}, x, { oncul: o.oncul }) : Object.assign({}, x, { oncul: x.oncul.filter(k => k.id !== kim || sec.has(x.id)).concat(sec.has(x.id) && !x.oncul.some(k => k.id === kim) ? [{ id: kim, tip: 'FS', fark: 0 }] : []) }));
    if (!t) dene.push({ id: 'yeni', oncul: o.oncul });
    if (Motor.dongu(dene)) return 'Bu bağlantı döngü oluşturuyor: aynı iş hem öncesinde hem sonrasında kalıyor.';
    degistir(() => {
      const kayit = id ? P[b].find(x => x.id === id) : gorevEkle(P, b, deger, sure, o.oncul, v._en), g = P.isler.find(x => x.id === kayit.gorev), biten = B.biten.includes(deger.durum);
      Object.assign(kayit, deger); Object.assign(g, { ad: deger.ad, sure, enErken: v._en, oncul: o.oncul });
      if (biten) g.yuzde = 100; else if (g.yuzde === 100) g.yuzde = deger.durum === B.alanlar.find(a => a[0] === 'durum')[2][0] ? 0 : 50;
      for (const x of P.isler) { if (x.id === g.id || ozetId(x.id)) continue; const vr = x.oncul.some(k => k.id === g.id); if (vr && !sec.has(x.id)) x.oncul = x.oncul.filter(k => k.id !== g.id); else if (!vr && sec.has(x.id)) x.oncul.push({ id: g.id, tip: 'FS', fark: 0 }); }
    });
  }, id && (() => kayitSil(b, id)));
}
const ozetId = id => Motor.ozetMi(P.isler, P.isler.findIndex(t => t.id === id));
function kayitSil(b, id) {
  const r = P[b].find(x => x.id === id); if (!r) return;
  if (ozetId(r.gorev)) return bildir('Altında başka işler var. Önce İş Programı’nda onları taşı veya sil.');
  degistir(() => isleriKaldir(P, [r.gorev])); if (secili === r.gorev) secili = null; bildir('Listeden ve programdan çıkarıldı. ↶ ile geri alabilirsin.');
}
const tipAlan = (v, nit, mod, ek) => { const o = e => Object.entries(GRUP).filter(([, g]) => !!g.eski === e).map(([k, g]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${K(g.ad)}</option>`).join(''), l = (O, x) => Object.entries(O).map(([k, a]) => `<option value="${k}" ${k === x ? 'selected' : ''}>${K(a.ad || a)}</option>`).join('');
  return `<label class="tam">İş grubu<select name="tip" ${ek('tip')}><option value="">Boş proje (taslaksız)</option><optgroup label="Güncel işler">${o(false)}</optgroup><optgroup label="Artık yapılmayan işler">${o(true)}</optgroup></select></label><label>İşin niteliği<select name="nitelik" ${ek('nitelik')}>${l(NITELIK, nit)}</select></label><label>Sözleşme modeli<select name="model" ${ek('model')}>${l(MODEL, mod)}</select></label>`; };
const tipOzet = f => { if (!f.tip.value) return 'Boş program açılır, her şeyi sen eklersin.'; const T = taslakUret(f.tip.value, f.nitelik.value, f.model.value); const y = /^(yeni|ilave)$/.test(f.nitelik.value) ? yapimSayi(f.tip.value) : 0; return `${T.tasarim.length} tasarım işi${y ? ',' : ' ve'} ${T.izin.length} izin/onay${y ? ` ve ${y} yapım işi` : ''}, birbirine bağlı ve tahmini sürelerle gelecek. Gereksizleri silersin.`; };
function listeden(b) {
  if (!P.tip) return bildir('Önce Proje Ayarları’ndan iş grubunu seç.');
  const T = taslakUret(P.tip, P.nitelik, P.model), l = T[b].filter(x => !P[b].some(r => r.ad === x[1]));
  if (!l.length) return bildir('Bu iş grubunun listesindeki her şey zaten ekli.');
  pencere(GRUPAD[b] + ': listeden ekle', `<p class="bilgi">${K(T.ad)} listesinde olup projende olmayanlar.</p><div class="tam secim">${l.map(x => `<label class="gun"><input type="checkbox" name="s" value="${x[0]}"><span>${K(x[1])}<small>${K(x[2])}, ${x[3]} iş günü${x[5] ? '. ' + K(x[5]) : ''}</small></span></label>`).join('')}</div>`, (v, fd) => { const s = fd.getAll('s'); if (!s.length) return 'En az birini işaretle.'; degistir(() => { taslakUygula(P, s); }); });
}
const alanCiz = (B, r) => B.alanlar.map(([a, e, t]) => Array.isArray(t) ? `<label>${e}<select name="${a}">${t.map(o => `<option ${o === r[a] ? 'selected' : ''} value="${K(o)}">${K(o) || 'Seçilmedi'}</option>`).join('')}</select></label>`
    : t === 'kalem' ? `<label>${e}<select name="${a}">${kalemSec().map(([x, y]) => `<option value="${x}" ${x === r[a] ? 'selected' : ''}>${K(y)}</option>`).join('')}</select></label>`
    : t === 'uzun' ? `<label class="tam">${e}<textarea name="${a}" rows="3">${K(r[a])}</textarea></label>`
    : `<label class="${a === 'ad' ? 'tam' : ''}">${e}<input name="${a}" ${t === 'tarih' ? 'type="date" min="2000-01-01" max="2100-01-01"' : t === 'sayi' || t === 'para' ? 'inputmode="decimal"' : a === 'birim' ? 'list="birimler"' : ''} ${t === 'zorunlu' ? 'required' : ''} value="${K((t === 'sayi' || t === 'para') && r[a] !== '' && r[a] != null ? sf(r[a]) : r[a])}"></label>`).join('');
function kayitPencere(b, id) {
  if (BOLUMLER[b].gorevli) return gorevPencere(b, id);
  const B = BOLUMLER[b], r = P[b].find(x => x.id === id) || {};
  pencere(id ? r.ad : 'Yeni: ' + B.tek, alanCiz(B, r) +
    `<label class="tam">Bağlı iş<select name="isId">${isSecenek(r.isId)}</select></label>`, v => {
    for (const [a, e, t] of B.alanlar) if ((t === 'sayi' || t === 'para') && v[a].trim()) { v[a] = sayiOku(v[a]); if (isNaN(v[a]) || a === 'temin' && v[a] > 3650) return `${e} alanındaki sayıyı kontrol et.`; }
    if (!v.ad.trim()) return 'Ad boş olamaz.';
    if (b === 'satinalma' && ['Sipariş verildi', 'Kısmi teslim', 'Teslim alındı'].includes(v.durum) && !v.tutar) return 'Sipariş verildiyse sipariş tutarını gir.';
    if (b === 'surec' && v.durum === 'Kabul edildi' && v.tur === 'Süre uzatımı' && v.verilen === '') return 'Kabul edildiyse verilen gün sayısını gir.';
    degistir(() => { if (id) Object.assign(P[b].find(x => x.id === id), v); else P[b].push(Object.assign({ id: yeniId() }, v)); });
  }, id && (() => { degistir(() => { P[b] = P[b].filter(x => x.id !== id); }); bildir('Silindi. ↶ ile geri alabilirsin.'); }));
}

/* ---------- maliyet ---------- */
const kilitli = id => P.hakedisler.some(h => h.durum === 'Onaylandı' && h.miktar[id]);
function cizMaliyet() {
  const m = Motor.maliyetOzet(P), g = (k, a, v, e = '') => `<input data-kalem="${a}" data-d="${k.id}" data-odak="${a}-${k.id}" value="${K(v)}" aria-label="${a}" ${e}>`;
  return baslik('Maliyet Kalemleri', 'Birim maliyet senin giderin, birim fiyat işverenle sözleşme fiyatın. Hakediş birim fiyattan hesaplanır. Miktarı Metraj’dan, fiyatı Analiz’den aktarabilirsin.', '<button data-eylem="kalemYapistir">Excel’den yapıştır</button><button class="ana" data-eylem="kalemYeni">Kalem ekle</button>') +
    (P.kalemler.length ? `<div class="tablo"><table class="hesap"><thead><tr><th>Poz</th><th>Açıklama</th><th>Birim</th><th>Miktar</th><th>Birim maliyet</th><th>Birim fiyat</th><th>Planlanan maliyet</th><th>Sözleşme tutarı</th><th>Gerçekleşen gider</th><th>Bağlı iş</th><th></th></tr></thead><tbody>${P.kalemler.map(k => { const pl = k.miktar * k.maliyet, kl = kilitli(k.id); return `<tr><td class="d1">${g(k, 'kod', k.kod)}</td><td class="gen">${g(k, 'ad', k.ad)}</td><td class="d1"><select data-kalem="birim" data-d="${k.id}" aria-label="birim">${(BIRIMLER.includes(k.birim) ? BIRIMLER : [k.birim, ...BIRIMLER]).map(b => `<option ${b === k.birim ? 'selected' : ''}>${K(b)}</option>`).join('')}</select></td><td>${g(k, 'miktar', sf(k.miktar, 4), 'inputmode="decimal"')}</td><td>${g(k, 'maliyet', sf(k.maliyet, 4), 'inputmode="decimal"')}</td><td>${g(k, 'satis', sf(k.satis, 4), 'inputmode="decimal"' + (kl ? ' disabled title="Onaylı hakedişte kullanıldığı için kilitli"' : ''))}</td><td class="s">${para(pl)}</td><td class="s">${para(k.miktar * k.satis)}</td><td class="${k.gercek > pl ? 'kotu' : ''}">${g(k, 'gercek', sf(k.gercek), 'inputmode="decimal"')}${(x => x && Math.abs(x - k.gercek) > .01 ? `<button class="kucuk" data-eylem="gercekAl" data-d="${k.id}" title="Taşeron hakedişleri ve teslim alınan siparişlerin toplamını yaz">Kayıtlardan: ${para(x)}</button>` : '')(kayitliGider(P, k.id))}</td><td><select data-kalem="isId" data-d="${k.id}" aria-label="bağlı iş">${isSecenek(k.isId)}</select></td><td><button class="ikon" data-eylem="kalemSil" data-d="${k.id}" aria-label="Kalemi sil" ${kl ? 'disabled' : ''}>×</button></td></tr>`; }).join('')}</tbody><tfoot><tr><td colspan="6">Toplam (KDV hariç)</td><td class="s">${para(m.plan)}</td><td class="s">${para(m.satis)}</td><td class="s">${para(m.gercek)}</td><td colspan="2">Planlanan kâr ${para(m.kar)}</td></tr></tfoot></table></div>`
      : '<div class="bosyer"><h2>Henüz kalem yok</h2><p>Sözleşmendeki pozları buraya gir, hakediş bunlardan hesaplanır.</p></div>');
}
function kalemDegis(id, a, v) {
  degistir(() => { const k = P.kalemler.find(x => x.id === id); if (['miktar', 'maliyet', 'satis', 'gercek'].includes(a)) { v = sayiOku(v); if (isNaN(v)) { bildir('Sayıyı kontrol et. Örnek: 1.250,50'); return false; } } k[a] = v; });
}

/* ---------- hakediş ---------- */
const ORAN = [['kdv', 'KDV %'], ['tevkifat', 'KDV tevkifatı %'], ['teminat', 'Teminat kesintisi %'], ['avans', 'Avans mahsubu %'], ['stopaj', 'Stopaj %'], ['diger', 'Diğer kesinti (₺)']];
function cizHakedis() {
  const l = P.hakedisler; if (hakSira < 0 || hakSira >= l.length) hakSira = l.length - 1;
  const ek = `<button class="ana" data-eylem="hakYeni">Yeni hakediş</button>`, ac = 'Her hakedişte bugüne kadar yapılan toplam miktarı yaz. Bu dönemin tutarını önceki hakedişi düşerek hesaplar.';
  if (!l.length) return baslik('Hakediş', ac, ek) + '<div class="bosyer"><h2>Henüz hakediş yok</h2><p>Önce maliyet kalemlerini gir, sonra ilk hakedişi oluştur.</p></div>';
  const h = l[hakSira], once = l[hakSira - 1], s = Motor.hakedisHesapla(P, hakSira), kl = h.durum === 'Onaylandı' ? 'disabled' : '';
  return baslik('Hakediş', ac, '<button data-eylem="metrajGit">Yeşil defter</button><button data-eylem="basHakedis">Yazdır / PDF</button>' + ek) + `<div class="sekme" role="group" aria-label="Hakedişler">${l.map((x, i) => `<button data-eylem="hakSec" data-d="${i}" aria-pressed="${i === hakSira}">${i + 1} no’lu <small>${K(x.durum)}</small></button>`).join('')}</div>
  <div class="hakust"><label>Tarih<input type="date" data-hak="tarih" value="${h.tarih}" ${kl}></label><label>Durum<select data-hak="durum">${['Taslak', 'Sunuldu', 'Onaylandı'].map(d => `<option ${d === h.durum ? 'selected' : ''}>${d}</option>`).join('')}</select></label>${hakSira === l.length - 1 && !kl ? '<button data-eylem="hakSil">Bu hakedişi sil</button>' : ''}</div>
  <div class="tablo"><table class="hesap"><thead><tr><th>Poz</th><th>Açıklama</th><th>Birim</th><th>Sözleşme miktarı</th><th>Önceki toplam</th><th>Bugüne kadar</th><th>Bu dönem</th><th>Birim fiyat</th><th>Bu dönem tutarı</th></tr></thead><tbody>${P.kalemler.map(k => { const o = once ? once.miktar[k.id] || 0 : 0, b = h.miktar[k.id] || 0, u = b > k.miktar ? 'Sözleşme miktarını aşıyor' : b < o ? 'Önceki hakedişten az' : ''; return `<tr><td>${K(k.kod)}</td><td>${K(k.ad)}${u ? `<small class="o0">${u}</small>` : ''}</td><td>${K(k.birim)}</td><td class="s">${sf(k.miktar, 4)}</td><td class="s">${sf(o, 4)}</td><td><input data-hakm="${k.id}" data-odak="hm-${k.id}" inputmode="decimal" value="${sf(b, 4)}" ${kl} aria-label="Bugüne kadar yapılan, ${K(k.ad)}"></td><td class="s">${sf(b - o, 4)}</td><td class="s">${para(k.satis)}</td><td class="s">${para(Motor.kurus(b * k.satis) - Motor.kurus(o * k.satis))}</td></tr>`; }).join('')}</tbody></table></div>
  <div class="ikili"><section><h2>Oranlar</h2><p class="bilgi">Kesintiler 0 gelir. Oranları kendi sözleşmene göre gir ve muhasebecine onaylat. Teminat ve avans KDV hariç bu dönem tutarından, KDV ve stopaj fiyat farkı dâhil tutardan, tevkifat KDV’den hesaplanır.</p><div class="alan">${ORAN.map(([a, e]) => `<label>${e}<input data-hak="${a}" data-odak="ho-${a}" inputmode="decimal" value="${sf(h[a])}" ${kl}></label>`).join('')}</div></section>
  <section><h2>İcmal</h2>${icmal(s)}</section></div>`;
}
function hakDegis(a, v) {
  degistir(() => { const h = P.hakedisler[hakSira];
    if (a === 'tarih') { if (!v) return false; h.tarih = v; }
    else if (a === 'durum') { if (v !== 'Onaylandı' && h.durum === 'Onaylandı' && !confirm('Onaylı hakediş yeniden düzenlemeye açılacak. Devam edilsin mi?')) return false; h.durum = v; }
    else { v = sayiOku(v); if (isNaN(v) || a !== 'diger' && v > 100) { bildir('Oran 0 ile 100 arasında olmalı.'); return false; } h[a] = v; } });
}

/* ---------- karbon, su ve rapor verisi ---------- */
let ayakYil = null;
function cizAyak() {
  const l = ayakYillar(H), bg = bugun(); if (!l.includes(ayakYil)) ayakYil = l.filter(y => y <= +bg.slice(0, 4)).pop() || l[0];
  const y = ayakYil, d = ayakDoluluk(P, H, y, bg), c = ayakKarbon(P, y);
  const su = ['su_seb', 'su_kuyu', 'su_tanker'].reduce((a, k) => a + (ayakOku(P, y, k).yok ? 0 : +ayakToplam(P, y, AYAK_KALEM.find(x => x.k === k)) || 0), 0);
  return baslik('Karbon, Su ve Rapor Verisi', 'Her projede zorunlu bölümdür. Verileri ay ay gir. Bir yılın verisi ertesi yıl 1 Nisan’da istenir, süreç 31 Ekim’de kapanır. Proje bitse bile son yılın verisi istenir.', `<button data-eylem="ayakTum">Bütün projeler tek dosyada</button><button class="ana" data-eylem="ayakDosya">Merkez için dosya indir</button>`) +
  `<div class="sekme" role="group" aria-label="Veri yılı">${l.map(x => `<button data-eylem="ayakYil" data-d="${x}" aria-pressed="${x === y}">${x} verisi</button>`).join('')}</div>
  <dl class="ozet"><div><dt>Biten ayların doluluğu</dt><dd>${d.gerek ? '%' + d.yuzde : '–'}</dd><small>${d.gerek ? d.eksik ? `${d.eksik} kalemde eksik ay var` : 'Eksik yok' : 'Henüz biten ay yok'}</small></div>
    <div><dt>Karbon ayak izi</dt><dd>${c.n ? sf(c.t) + ' tCO₂e' : '–'}</dd><small>${c.n ? c.eksik ? `Eksik hesap: ${c.eksik} kalemin faktörü yok` : 'Faktörü girilen kalemlerden' : 'Merkezin emisyon faktörlerini gir'}</small></div>
    <div><dt>Kullanılan su</dt><dd>${sf(su)} m³</dd><small>Şebeke, kuyu ve tanker</small></div></dl>
  <h2>${y} verisinin süreci</h2><div class="tablo"><table><thead><tr><th>Adım</th><th>Son tarih</th><th>Durum</th></tr></thead><tbody>${AYAK_ADIM.map(a => { const s = adimOku(P, y, a); return `<tr><td>${a[1]}</td><td><input type="date" data-adimt="${a[0]}" data-odak="at-${a[0]}" value="${s.tarih}" aria-label="Son tarih: ${a[1]}"></td><td><label class="gun"><input type="checkbox" data-adimb="${a[0]}" data-odak="ab-${a[0]}" ${s.bitti ? 'checked' : ''}>${s.bitti ? `<span class="durum tamam">Yapıldı, ${trTarih(s.bitti)}</span>` : s.tarih < bg ? '<span class="durum kotu">Gecikti</span>' : 'Yapıldı'}</label></td></tr>`; }).join('')}</tbody></table></div>
  <h2 class="arali">Aylık veriler</h2><p class="bilgi">Kullanım yoksa 0 yaz. Projede hiç olmayan kalemi “Yok” diye işaretle. Sarı kutular biten ama boş aylardır.</p>
  <div class="tablo"><table class="hesap ayakt"><thead><tr><th>Kalem</th><th>Yok</th>${AYLAR.map(a => `<th>${a}</th>`).join('')}<th>Toplam</th><th>Belge / kaynak</th><th title="kgCO₂e / birim, merkez ekipten">Faktör</th></tr></thead><tbody>${AYAK.map(([g, kl]) => `<tr class="grupb"><th colspan="17">${g}</th></tr>` + kl.map(([k]) => { const Q = AYAK_KALEM.find(x => x.k === k), r = ayakOku(P, y, k), t = ayakToplam(P, y, Q); return `<tr class="${r.yok ? 'yokk' : ''}"><th>${Q.ad}<small>${Q.birim}</small></th><td><input type="checkbox" data-ayakyok="${k}" data-odak="yok-${k}" ${r.yok ? 'checked' : ''} aria-label="Bu projede yok: ${Q.ad}"></td>${r.a.map((v, m) => { const s = ayDurum(H, y, m, bg); return `<td>${s === 'dis' ? '' : `<input inputmode="decimal" class="${s === 'gerek' && v === '' && !r.yok ? 'bosay' : ''}" data-ayak="${k}" data-ay="${m}" data-odak="ay-${k}-${m}" value="${v === '' ? '' : sf(v, 3)}" ${r.yok ? 'disabled' : ''} aria-label="${Q.ad}, ${AYLAR[m]}">`}</td>`; }).join('')}<td class="s">${t === '' ? '–' : sf(t)}${Q.ort && t !== '' ? '<small>ortalama</small>' : ''}</td><td><input class="genis" data-ayakb="${k}" data-odak="ayb-${k}" value="${K(r.belge)}" aria-label="Belge, ${Q.ad}"></td><td>${Q.karbon ? `<input inputmode="decimal" data-ayakf="${k}" data-odak="ayf-${k}" value="${r.faktor === '' ? '' : sf(r.faktor, 6)}" aria-label="Emisyon faktörü, ${Q.ad}">` : ''}</td></tr>`; }).join('')).join('')}</tbody></table></div>`;
}
function ayakDegis(t, d) {
  const y = +d.yil || ayakYil, sayi = v => { if (v.trim() === '') return ''; v = sayiOku(v); if (isNaN(v)) bildir('Sayıyı kontrol et. Örnek: 1.250,50'); return v; };
  degistir(() => {
    if (d.ayak) { const v = sayi(t.value); if (v !== v) return false; ayakYaz(P, y, d.ayak).a[+d.ay] = v; }
    else if (d.ayakf) { const v = sayi(t.value); if (v !== v) return false; ayakYaz(P, y, d.ayakf).faktor = v; }
    else if (d.ayakb) ayakYaz(P, y, d.ayakb).belge = t.value.trim();
    else if (d.ayakyok) ayakYaz(P, y, d.ayakyok).yok = t.checked;
    else { const k = d.adimt || d.adimb, a = AYAK_ADIM.find(x => x[0] === k), Y = P.ayak.yillar[y] = P.ayak.yillar[y] || { v: {}, adim: {} }, s = Object.assign({}, adimOku(P, y, a)); if (d.adimt) { if (!t.value || t.value < '2000-01-01' || t.value > '2100-01-01') return false; s.tarih = t.value; } else s.bitti = t.checked ? bugun() : ''; Y.adim[k] = s; }
  });
}
function ayakIndir(tum) {
  const l = (tum ? D.projeler : [P]).map(p => ({ p, h: p === P ? H : Motor.hesapla(p) })).filter(({ h }) => !h.hata && ayakYillar(h).includes(ayakYil));
  indir(`${ayakYil}-karbon-su-verisi-${tum ? 'tum-projeler' : dosyaAdi()}.csv`, csvMetin(ayakSatirlar(l, ayakYil)), 'text/csv;charset=utf-8');
  const e = l.reduce((a, { p, h }) => a + ayakDoluluk(p, h, ayakYil, bugun()).eksik, 0);
  bildir((e ? `Dosya indi, ama ${e} kalemde eksik ay var. ` : 'Dosya indi. ') + 'Merkeze gönderince süreçteki adımı işaretle.');
}

/* ---------- alıştırma ---------- */
const yaprakIs = () => P.isler.filter((t, i) => !Motor.ozetMi(P.isler, i));
const DERS = [
  ['İşleri yaz', 'En az dört iş ekle ve her birine süre ver.', 'Task, Duration', () => yaprakIs().filter(t => t.ad && t.sure > 0).length >= 4],
  ['Kırılım yap', 'Bir işi seç, “Alt iş” ile üsttekinin altına al. Üstteki özet işe dönüşür.', 'Summary Task, WBS', () => P.isler.some((t, i) => Motor.ozetMi(P.isler, i))],
  ['İşleri sırala', 'Öncül sütununa satır numarası yazarak en az üç bağlantı kur.', 'Predecessor, Finish-to-Start', () => yaprakIs().reduce((a, t) => a + t.oncul.filter(o => o.tip === 'FS').length, 0) >= 3],
  ['Aynı anda yürüt', 'İki işi birlikte başlat: öncüle örneğin 3SS+2 yaz.', 'Start-to-Start, Lag', () => yaprakIs().some(t => t.oncul.some(o => o.tip === 'SS'))],
  ['Kilometre taşı koy', 'Süresi 0 olan bir iş ekle ve öncül ver. Teslim veya onay günü gibi.', 'Milestone', () => yaprakIs().some(t => t.sure === 0 && t.oncul.length)],
  ['Bolluğu gör', 'Kırmızı olmayan bir iş oluştur. Ayrıntısında kaç gün gecikebileceğini oku.', 'Critical Path, Total Slack', () => yaprakIs().length > 2 && Object.values(H.son).some(s => !s.ozet && !s.kritik)],
  ['Gecikmeyi ölç', 'Temel planı kaydet, sonra kırmızı bir işin süresini uzat. Pano’da farka bak.', 'Baseline, Variance', () => P.temel && H.bit > P.temel.bit],
  ['Onayı işe bağla', 'Malzeme Onayları’nda bir kayıt aç, işe bağla ve temin süresini uzun ver. Pano uyarsın.', 'Şakül’e özgü', () => U.some(u => u.b === 'malzeme' && u.gun)]
];
function cizAlistirma() {
  const t = DERS.map(d => !!d[3]()), n = t.filter(Boolean).length, s = t.indexOf(false);
  return baslik('Alıştırma', `Adımlar açık olan projeye bakar: <b>${K(P.ad)}</b>. Örnek projede çoğu hazır geldiği için boş bir projede başla. ${n} / ${DERS.length} tamam.`, '<button class="ana" data-eylem="dersBasla">Boş alıştırma projesi aç</button>') +
    `<ol class="ders">${DERS.map((d, i) => `<li class="${t[i] ? 'tamam' : i === s ? 'sira' : ''}"><span class="im" aria-label="${t[i] ? 'Tamam' : 'Yapılmadı'}">${t[i] ? '✓' : i + 1}</span><div><h2>${d[0]}</h2><p>${d[1]}</p><small>${d[2].startsWith('Şakül') ? d[2] : 'MS Project’teki İngilizce adı: ' + d[2]}</small></div></li>`).join('')}</ol>`;
}

/* ---------- ayarlar ---------- */
function cizAyar() {
  const G = [[1, 'Pzt'], [2, 'Sal'], [3, 'Çar'], [4, 'Per'], [5, 'Cum'], [6, 'Cmt'], [0, 'Paz']];
  return baslik('Proje Ayarları', '') + `<div class="ikili"><section><h2>Proje</h2><div class="alan"><label class="tam">Proje adı<input data-ayar="ad" data-odak="pad" value="${K(P.ad)}"></label><label class="tam">Başlangıç<input type="date" data-ayar="baslangic" value="${P.baslangic}"></label>${tipAlan(P.tip, P.nitelik, P.model, a => `data-ayar="${a}"`)}</div>${P.tip ? '<p class="dugmeler" style="margin-top:12px"><button data-eylem="taslak">Bu seçimin eksik tasarım ve izinlerini ekle</button></p>' : ''}
    <fieldset><legend>Çalışma günleri</legend>${G.map(([g, a]) => `<label class="gun"><input type="checkbox" data-gun="${g}" ${P.isGunleri.includes(g) ? 'checked' : ''}>${a}</label>`).join('')}</fieldset>
    <h2>MS Project</h2><p class="bilgi">XML biçimiyle alıp verir. .mpp dosyasını MS Project’te Dosya &gt; Farklı Kaydet &gt; XML ile kaydedip buradan aç. Kaynak atamaları taşınmaz.</p><p class="dugmeler" style="margin-bottom:26px"><button data-eylem="mspVer">Programı XML olarak ver</button><button data-eylem="mspAl">XML dosyası aç</button></p><h2>Yedek</h2><p class="bilgi">Veriler yalnızca bu cihazdaki tarayıcıda durur. Tarayıcı verisi silinirse gider, bu yüzden arada yedek al. Başka cihaza da yedekle taşırsın.</p><p class="dugmeler"><button data-eylem="yedek">Projeyi yedekle</button><button data-eylem="yedekTum">Bütün projeleri yedekle</button><button data-eylem="yedekAc">Yedekten aç</button><button data-eylem="ornek">Örnek projeyi ekle</button><button class="sil" data-eylem="projeSil">Projeyi sil</button></p></section>
    <section><h2>Tatiller</h2><p class="bilgi">2026–2028 resmî tatilleri hazır. Dinî bayram günlerini resmî takvimle karşılaştır. Yarım günler (arife, 28 Ekim) çalışma günü sayılır.</p><form class="tatilekle"><input type="date" name="tarih" required min="2000-01-01" max="2100-01-01" aria-label="Tatil tarihi"><input name="ad" placeholder="Açıklama" aria-label="Açıklama"><button>Ekle</button></form><ul class="tatiller">${P.tatiller.map(t => `<li><span>${trTarih(t.tarih)}</span><span>${K(t.ad)}</span><button class="ikon" data-eylem="tatilSil" data-d="${t.tarih}" aria-label="${trTarih(t.tarih)} tatilini sil">×</button></li>`).join('')}</ul></section></div>`;
}
function indir(ad, icerik, tur) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([icerik], { type: tur })); a.download = ad; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
const dosyaAdi = () => (P.ad.replace(/[\\/:*?"<>|]/g, '').trim() || 'proje') + '-' + bugun();
const csvMetin = l => {
  const h = v => { v = String(v == null ? '' : v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
  return '\ufeff' + l.map(r => r.map(h).join(';')).join('\r\n');
};
function csv() {
  const gt = s => s.split('-').reverse().join('.');
  indir(dosyaAdi() + '.csv', csvMetin([['No', 'Seviye', 'Tür', 'İş adı', 'Süre (iş günü)', 'Başlangıç', 'Bitiş', 'Öncül', '%', 'Bolluk', 'Kritik', 'Sorumlu'], ...P.isler.map((t, i) => { const s = H.son[t.id]; return [i + 1, t.seviye + 1, t.kayit ? GRUPAD[t.kayit] : '', t.ad, s.sure, gt(s.bas), gt(s.bit), s.ozet ? '' : Motor.onculYaz(t.oncul, P.isler), s.yuzde, s.bolluk, s.kritik ? 'Evet' : 'Hayır', t.sorumlu]; }), ...ayakProgram(P, H, bugun()).map(x => ['', x.seviye + 1, 'Karbon, Su ve Rapor', x.tur === 'adim' || x.tur === 'veri' ? `${x.yil}: ${x.ad}` : x.ad, x.sure, gt(x.bas), gt(x.bit), '', x.yuzde, '', '', ''])]), 'text/csv;charset=utf-8');
}
function projeDegisti() { secili = null; kaydir = null; hakSira = -1; metDonem = ''; anKalem = ''; gunSec = ''; tasSec = ''; tasHak = -1; sakla(); hazirla(); }
function projeAc(p) { degistir(() => { D.projeler.push(p); D.aktif = p.id; }); projeDegisti(); }
function pencereBilgi(ad, ic) { kaydetFn = () => ''; const p = $('#pencere'); p.innerHTML = `<form method="dialog"><h2>${K(ad)}</h2>${ic}<p class="hata"></p><footer><span class="bosluk"></span><button class="ana" type="submit">Tamam</button></footer></form>`; p.silFn = null; if (!p.open) p.showModal(); }
function git(s) { sayfa = s; suz = 'hepsi'; document.body.classList.remove('menuacik'); ciz(); $('#ana').scrollTop = 0; }

/* ---------- olaylar ---------- */
const EYLEM = {
  ...EKEYLEM, grup: d => { const l = MENU.find(m => m[0] === d.d)[2]; if (l.some(([k]) => k === sayfa)) return; acikGrup.has(d.d) ? acikGrup.delete(d.d) : acikGrup.add(d.d); ciz(); }, metrajGit: () => { metDonem = P.hakedisler[hakSira].id; git('metraj'); },
  sayfa: d => git(d.d), menu: () => document.body.classList.toggle('menuacik'), geri: () => gez(geri, ileri), ileri: () => gez(ileri, geri),
  yeniProje: () => { pencere('Yeni proje', `<label class="tam">Proje adı<input name="ad" required></label><label class="tam">Başlangıç<input type="date" name="bas" required min="2000-01-01" max="2100-01-01" value="${bugun()}"></label>${tipAlan('saglik', 'yeni', 'kamu', () => '')}<p class="bilgi" id="tipozet"></p>`, v => { if (!v.ad.trim()) return 'Ad boş olamaz.'; const p = bosProje(v.ad.trim()); p.baslangic = v.bas; Object.assign(p, { tip: v.tip, nitelik: v.nitelik, model: v.model }); if (v.tip) taslakUygula(p); projeAc(p); git('program'); }); $('#tipozet').textContent = tipOzet($('#pencere form')); },
  isEkle, isSil, iceri: () => kademe(1), disari: () => kademe(-1), yukari: () => tasi(-1), asagi: () => tasi(1), isAyrinti: () => isPencere(secili), isAc: d => isPencere(d.d),
  katla: d => degistir(() => { const t = P.isler.find(x => x.id === d.d); t.kapali = !t.kapali; }), olcek: d => { olcek = +d.d; kaydir = null; const y = $('.program'); if (y) y.scrollLeft = 0; ciz(); }, mobil: () => { mobilCizelge = !mobilCizelge; ciz(); }, csv,
  temel: () => { if (P.temel && !confirm(`${trTarih(P.temel.tarih)} tarihli temel planın yerine bugünkü plan geçecek. Devam edilsin mi?`)) return; degistir(() => { P.temel = { tarih: bugun(), bit: H.bit, isler: {} }; for (const id in H.son) P.temel.isler[id] = { bas: H.son[id].bas, bit: H.son[id].bit }; }); bildir('Temel plan kaydedildi. Bundan sonraki kaymalar buna göre ölçülür.'); },
  suz: d => { suz = d.d; ciz(); }, kayitYeni: () => kayitPencere(sayfa), kayitAc: d => kayitPencere(d.b, d.d),
  ayakKatla: d => { const x = ayakProgram(P, H, bugun()).find(q => q.id === d.d); degistir(() => { P.ayak.ac = Object.assign({}, P.ayak.ac, { [d.d]: !x.acik }); }); },
  ayakAc: d => { ayakYil = +d.d; git('ayak'); }, ayakYil: d => { ayakYil = +d.d; ciz(); }, ayakDosya: () => ayakIndir(false), ayakTum: () => ayakIndir(true),
  kayitSil: d => kayitSil(d.b, d.d), listeden: () => listeden(sayfa),
  kabaBol: () => { const s = x => /^\d{1,2}$/.test(x.trim()) ? +x : -1, b = s($('#kabaBodrum').value), k = s($('#kabaKat').value); if (b < 0 || b > 9 || k < 1 || k > 60 || b + k < 2) return bildir('Bodrum sayısı 0–9, zemin ve üstü kat sayısı 1–60 olmalı; toplam en az iki kat.');
    let n = 0; degistir(() => { n = kabaBol(P, b, k); }); bildir(n ? `Kaba yapı ${n} kata bölündü. Toplam süre aynı kaldı.` : 'Bölünemedi: kaba yapının süresi kat sayısından kısa.'); },
  yapimBol: () => { let n = 0; degistir(() => { n = yapimBol(P); }); bildir(n ? `${n} yapım işi eklendi. Süreler tahmindir, kendi projene göre düzelt.` : 'Bölünecek yapım satırı yok.'); },
  taslak: () => { const n = P.isler.length; degistir(() => { taslakUygula(P); }); bildir(P.isler.length > n ? `${P.tasarim.length} tasarım işi ve ${P.izin.length} izin programda. Yapım işlerini bunlara İş Programı’ndan bağla.` : 'Eksik yok, hepsi zaten ekli.'); },
  pencereKapat: () => $('#pencere').close(), pencereSil: () => { $('#pencere').silFn(); $('#pencere').close(); },
  kalemYeni: () => { const id = yeniId(); degistir(() => { P.kalemler.push({ id, kod: String(P.kalemler.length + 1).padStart(2, '0'), ad: '', birim: 'm²', miktar: 0, maliyet: 0, satis: 0, gercek: 0, isId: '' }); }); setTimeout(() => { const e = document.querySelector(`[data-odak="ad-${id}"]`); if (e) e.focus(); }, 5); },
  kalemSil: d => { degistir(() => { P.kalemler = P.kalemler.filter(k => k.id !== d.d); P.hakedisler.forEach(h => { delete h.miktar[d.d]; }); P.metraj = P.metraj.filter(r => r.kalemId !== d.d); delete P.analiz[d.d]; for (const r of [...P.satinalma, ...P.taseronlar.flatMap(t => t.kalemler)]) if (r.kalemId === d.d) r.kalemId = ''; }); bildir('Silindi. ↶ ile geri alabilirsin.'); },
  hakYeni: () => { if (!P.kalemler.length) return bildir('Önce Maliyet Kalemleri bölümüne en az bir kalem ekle.'); degistir(() => { P.hakedisler.push(yeniHak(P.hakedisler, { teminat: 0 })); hakSira = P.hakedisler.length - 1; }); },
  hakSec: d => { hakSira = +d.d; ciz(); }, hakSil: () => { degistir(() => { const h = P.hakedisler.pop(); P.metraj = P.metraj.filter(r => r.donem !== h.id); hakSira = -1; }); bildir('Silindi. ↶ ile geri alabilirsin.'); },
  dersBasla: () => { projeAc(bosProje('Alıştırma ' + trTarih(bugun()))); git('program'); bildir('Boş proje açıldı. Adımlar için Alıştırma bölümüne dönebilirsin.'); },
  ornek: () => projeAc(ornekProje()), yedek: () => indir(dosyaAdi() + '.sakul.json', JSON.stringify({ sakul: 1, proje: P }, null, 1), 'application/json'), yedekAc: () => $('#dosya').click(),
  projeSil: () => { if (!confirm(`“${P.ad}” ve içindeki her şey silinecek. Silinsin mi?`)) return; model4dSil(P.id); degistir(() => { D.projeler = D.projeler.filter(p => p.id !== P.id); if (!D.projeler.length) D.projeler.push(bosProje('Yeni proje')); D.aktif = D.projeler[0].id; }); secili = null; kaydir = null; hakSira = -1; },
  tatilSil: d => degistir(() => { P.tatiller = P.tatiller.filter(t => t.tarih !== d.d); })
};
document.addEventListener('click', e => {
  const s = e.target.closest('[data-satir]'); if (s && secili !== s.dataset.satir) sec(s.dataset.satir);
  const a = e.target.closest('[data-is-ac]'); if (a) return isPencere(a.dataset.isAc);
  const b = e.target.closest('[data-eylem]'); if (b) return EYLEM[b.dataset.eylem](b.dataset);
  if (document.body.classList.contains('menuacik') && !e.target.closest('#yan')) document.body.classList.remove('menuacik');
});
function sec(id) { secili = id; document.querySelectorAll('.satir.sec').forEach(x => x.classList.remove('sec')); const s = document.querySelector(`[data-satir="${id}"]`); if (s) s.classList.add('sec'); document.querySelectorAll('.arac button:disabled').forEach(x => { x.disabled = false; }); }
document.addEventListener('focusin', e => { const s = e.target.closest('[data-satir]'); if (s && secili !== s.dataset.satir) sec(s.dataset.satir); if (e.target.matches('.satir input:not([type=date]), .hesap input')) e.target.select(); });
const temizle = o => { if (typeof o === 'string') return o.replace(/</g, '\u2039').replace(/>/g, '\u203a').replace(/"/g, '\u201d'); if (o instanceof Date || !o || typeof o !== 'object') return o; if (Array.isArray(o)) return o.map(temizle); for (const k in o) o[k] = temizle(o[k]); return o; };
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if (t.id === 'dosya') { const f = t.files[0]; t.value = ''; if (f) f.text().then(x => { let j; try { j = JSON.parse(x); } catch (_) { throw new Error('Bu dosya okunamadı.'); } const l = (Array.isArray(j.projeler) ? j.projeler : [j.proje || j]).map(p => temizle(duzenle(p))); if (!l.length) throw new Error('Yedekte proje yok.'); for (const p of l) if (D.projeler.some(q => q.id === p.id)) { p.id = yeniId(); p.ad += ' (yedek)'; } degistir(() => { D.projeler.push(...l); D.aktif = l[0].id; }); projeDegisti(); ciz(); bildir(l.length > 1 ? `${l.length} proje açıldı.` : 'Yedek açıldı.'); }).catch(h => bildir(h.message)); return; }
  if (t.id === 'msp') { const f = t.files[0]; t.value = ''; if (f) f.text().then(x => { const { p, notlar } = mspOku(x); projeAc(temizle(p)); git('program'); if (notlar.length) pencereBilgi('MS Project’ten alındı', `<p>${p.isler.length} iş geldi. Bilmen gerekenler:</p><ul>${notlar.map(n => `<li>${K(n)}</li>`).join('')}</ul>`); else bildir(`${p.isler.length} iş alındı, bitiş tarihi dosyayla aynı.`); }).catch(h => bildir(h.message)); return; }
  if (d.yol) return yolDegis(t, d);
  if (d.kisi) return degistir(() => { const n = Number(t.value || 0); if (!Number.isInteger(n) || n < 0 || n > 9999) { bildir('Kişi sayısı tam sayı olmalı.'); return false; } P.isler.find(x => x.id === d.kisi).kisi = n; });
  if (d.tasdurum) return degistir(() => { const h = P.taseronlar.find(x => x.id === tasSec).hakedisler[tasHak]; if (h.durum === 'Onaylandı' && t.value !== 'Onaylandı' && !confirm('Onaylı hakediş yeniden düzenlemeye açılacak. Devam edilsin mi?')) return false; h.durum = t.value; });
  if (d.degis === 'analiz') { anKalem = t.value; return ciz(); }
  if (d.degis === 'rapor') { if (/^20\d\d-\d\d$/.test(t.value)) rapAy = t.value; return ciz(); }
  if (t.closest('#pencere') && $('#tipozet')) $('#tipozet').textContent = tipOzet(t.form);
  if (d.degis === 'proje') { D.aktif = t.value; projeDegisti(); ciz(); }
  else if (d.is) isDegis(d.d, d.is, t.value);
  else if (d.kalem) kalemDegis(d.d, d.kalem, t.value);
  else if (d.hak) hakDegis(d.hak, t.value);
  else if (d.ayak || d.ayakf || d.ayakb || d.ayakyok || d.adimt || d.adimb) ayakDegis(t, d);
  else if (d.hakm) degistir(() => { const v = sayiOku(t.value); if (isNaN(v)) { bildir('Sayıyı kontrol et. Örnek: 1.250,50'); return false; } P.hakedisler[hakSira].miktar[d.hakm] = v; });
  else if (d.ayar) degistir(() => { const v = t.value.trim(); if (!v && d.ayar !== 'tip' || d.ayar === 'baslangic' && (v < '2000-01-01' || v > '2100-01-01')) return false; P[d.ayar] = v; });
  else if (d.gun) degistir(() => { const g = +d.gun, l = t.checked ? [...P.isGunleri, g] : P.isGunleri.filter(x => x !== g); if (!l.length) { bildir('En az bir çalışma günü kalmalı.'); return false; } P.isGunleri = l; });
});
document.addEventListener('focusout', e => { const t = e.target; if (t.dataset && t.dataset.yarim && t.isConnected) { delete t.dataset.yarim; if (!ciziyor && t.value !== t.defaultValue) t.dispatchEvent(new Event('change', { bubbles: true })); } });
document.addEventListener('submit', e => { if (!e.target.matches('.tatilekle')) return; e.preventDefault(); const v = Object.fromEntries(new FormData(e.target)); degistir(() => { P.tatiller = P.tatiller.filter(t => t.tarih !== v.tarih).concat({ tarih: v.tarih, ad: v.ad }).sort((a, b) => a.tarih < b.tarih ? -1 : 1); }); });
document.addEventListener('keydown', e => {
  const y = e.target.matches('input,textarea,select');
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && !document.querySelector('dialog[open]')) { e.preventDefault(); return araAc(); }
  if ((e.ctrlKey || e.metaKey) && !y && !$('#pencere').open) { const k = e.key.toLowerCase(); if (k === 'z' && !e.shiftKey) { e.preventDefault(); gez(geri, ileri); } else if (k === 'y' || k === 'z') { e.preventDefault(); gez(ileri, geri); } }
  if (e.key === 'Enter' && e.target.dataset.is && e.target.type !== 'date') {
    e.preventDefault(); const alan = e.target.dataset.is, l = gorunen(), i = l.findIndex(j => P.isler[j].id === e.target.dataset.d);
    if (i === l.length - 1 && alan === 'ad') { if (e.target.value.trim()) { e.target.blur(); isEkle(); } return; }
    for (let j = i + 1; j < l.length; j++) { const n = document.querySelector(`[data-odak="${alan}-${P.isler[l[j]].id}"]`); if (n) { n.focus(); return; } } e.target.blur();
  }
});
window.addEventListener('storage', e => { if (e.key === ANAHTAR && e.newValue && !$('#pencere').open) { try { D = JSON.parse(e.newValue); geri.length = ileri.length = 0; hazirla(); ciz(); } catch (_) {} } });
document.addEventListener('input', e => { if (e.target.id === 'araq') araCiz(); });
$('#ara').addEventListener('keydown', e => { const l = [...document.querySelectorAll('#aral button')], i = l.indexOf(document.activeElement); if (e.key === 'ArrowDown' && l.length) { e.preventDefault(); (l[i + 1] || l[0]).focus(); } else if (e.key === 'ArrowUp' && l.length) { e.preventDefault(); i > 0 ? l[i - 1].focus() : $('#araq').focus(); } else if (e.key === 'Enter' && e.target.id === 'araq' && l[0]) { e.preventDefault(); l[0].click(); } });
temaUygula(); yukle(); hazirla(); ciz();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
