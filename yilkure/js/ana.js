import { AYLAR, anahtar, anahtarNo, etkinYil, gecen, gunNo, gunSayisi, kalan, kisa, parcala, uzun, yer, yerAdi } from './takvim.js';
import { parsel } from './arazi.js';
import { ay } from './gok.js';
import { Depo, SINIR, VERI_ANAHTARI, cumleYap } from './depo.js';
import { Kutu, SURE } from './muzik.js';
import { Sahne } from './sahne.js';

const $ = id => document.getElementById(id), depo = new Depo(localStorage), kutu = new Kutu(), BOLUM = ['acilis', 'oynat', 'anlat', 'kilit', 'arife', 'gun'];
let sahne, yil, g = 0, secili = 0, hal = 'bekle', duzenle = false, bakilan = null, oyn = null, gunIzi = '', hareketli = 0, donus = 0;
const taslak = new Map();
try { sahne = new Sahne($('tuval')); } catch { sahne = new Proxy({ yok: true, k: { odakH: { set() {} } } }, { get: (o, a) => a in o ? o[a] : () => null, set: (o, a, d) => (o[a] = d, true) }); }

const bildir = m => { const b = $('bildirim'); b.textContent = m; b.classList.add('var'); clearTimeout(bildir.s); bildir.s = setTimeout(() => b.classList.remove('var'), 4200); };
const onay = (metin, evet) => new Promise(c => { const d = $('d-onay'); $('onay-metin').textContent = metin; $('onay-evet').textContent = evet; let s = false; $('onay-evet').onclick = () => { s = true; d.close(); }; d.onclose = () => c(s); d.showModal(); });
const indir = (blob, ad) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = ad; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2e4); };
const dolu = n => !!depo.oku(yil, n), canlan = (ms = 2500) => { hareketli = Math.max(hareketli, performance.now() + ms); };
const kaydedilemedi = () => bildir('Kaydedilemedi. Cihazda yer kalmamış olabilir.');

/* ---------- Ekran hâlleri ---------- */
function halKoy(h) { hal = h; document.body.dataset.hal = h; for (const b of BOLUM) $('s-' + b).hidden = b !== h; $('araclar').hidden = !['arife', 'gun'].includes(h); sahne.kendi = h !== 'oynat'; if (h !== 'gun') { $('baslik').textContent = 'Yılküre'; $('yer').textContent = h === 'arife' ? uzunBugun() : ''; } }
const uzunBugun = () => { const t = new Date(), y = t.getFullYear(); return uzun(y, gunNo(t, y)); };
function normal() { if (depo.kilitli) halKoy('kilit'); else if (!g) { halKoy('arife'); sayim(); } else { halKoy('gun'); gunGoster(Math.min(secili, g - 1), false); if (sahne.secili == null) sahne.don(parsel(yer(g - 1).ev).aci); } }
function sayim() { $('sayim').textContent = `${yil} yılına ${kalan(new Date(), new Date(yil, 0, 1))}`; }

/** Tarihe, yıla ve kayıtlara göre küreyi yeniler. */
function tazele(canli) {
  const t = new Date(); yil = bakilan ?? etkinYil(t); g = gecen(t, yil); sahne.kur(yil); sahne.gunler(g, dolu, canli); sahne.zaman(t); gunIzi = t.toDateString();
}
function saatBasi() { // her 10 saniyede bir: saat, geri sayım, gün dönümü
  if (oyn || document.hidden) return; const t = new Date();
  if (t.toDateString() !== gunIzi) { const eski = yil, eg = g, bugundeydi = secili === g - 1 || !g; tazele(true); if (eski !== yil || (!eg && g)) { secili = g - 1; duzenle = false; yilbasi(); } else if (bugundeydi && bakilan == null) secili = g - 1; if (!['acilis', 'anlat'].includes(hal)) normal(); return; }
  sahne.zaman(t); if (hal === 'arife') sayim();
}
function yilbasi() { depo.ayarYaz({ fisek: yil }); sahne.odakla(null); sahne.fisek(16); canlan(2e4); }

/* ---------- Gün ---------- */
function gunGoster(n, odak = true) {
  const metin = depo.oku(yil, n), son = g - 1, bugun = bakilan == null && n === son, fark = gunNo(new Date(), yil) - n; if (n !== secili) duzenle = false; secili = n;
  $('baslik').textContent = kisa(yil, n); $('yer').textContent = (bakilan == null ? '' : `${yil}, `) + yerAdi(yil, n); $('gun-durum').textContent = fark === 0 ? 'Bugün' : fark === 1 ? 'Dün' : `${fark} gün önce`;
  $('b-once').disabled = n <= 0; $('b-sonra').disabled = n >= son; const yaz = !metin || duzenle; $('g-oku').hidden = yaz; $('g-yaz').hidden = !yaz; $('cumle').textContent = metin; $('b-bugun').hidden = bugun;
  if (yaz) { const i = $('i-cumle'); i.value = taslak.get(anahtar(yil, n)) ?? metin; i.placeholder = bugun ? 'Bugünden tek cümle' : 'O günden tek cümle'; $('b-vazgec').hidden = !metin && bugun; $('b-vazgec').textContent = metin ? 'Vazgeç' : 'Bugüne dön'; $('b-sondur').hidden = !metin; $('b-yak').textContent = metin ? 'Kaydet' : 'Işığı yak'; sayacYaz(); }
  $('b-mektupac').hidden = !(depo.yil(yil).mektup && mektupAcik()); if (odak) { sahne.odakla(n); canlan(); }
}
const sayacYaz = () => { const k = SINIR.CUMLE - $('i-cumle').value.length; $('sayac').textContent = k <= 60 ? `${k} harf kaldı` : ''; };
const bugune = () => { bakilan = null; duzenle = false; clearTimeout(donus); tazele(); secili = g - 1; normal(); sahne.odakla(null); canlan(); };
$('i-cumle').addEventListener('input', e => { taslak.set(anahtar(yil, secili), e.target.value); sayacYaz(); });
$('i-cumle').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); $('g-yaz').requestSubmit(); } });
$('g-yaz').addEventListener('submit', async e => {
  e.preventDefault(); const n = secili, y = yil, m = cumleYap($('i-cumle').value), ilk = !depo.oku(y, n); if (!m) return $('i-cumle').focus();
  try { await depo.yaz(y, n, m); } catch { return kaydedilemedi(); } if (depo.kilitli) return; taslak.delete(anahtar(y, n)); duzenle = false; $('i-cumle').blur(); sahne.gunler(g, dolu, true); gunGoster(n);
  if (ilk) { kutu.nota(depo.sayi(y) - 1); navigator.storage?.persist?.().catch(() => {}); const ev = yer(n).ev * 7; if (n < 364 && [0, 1, 2, 3, 4, 5, 6].every(i => dolu(ev + i))) bildir(`${yer(n).ev + 1}. evin yedi penceresi de yandı, bacası tütüyor.`); }
  clearTimeout(donus); if (n === g - 1) donus = setTimeout(() => { if (secili === n && hal === 'gun') { sahne.odakla(null); canlan(); } }, 5200);
});
$('b-duzelt').onclick = () => { duzenle = true; gunGoster(secili, false); $('i-cumle').focus(); };
$('b-vazgec').onclick = () => { taslak.delete(anahtar(yil, secili)); if (depo.oku(yil, secili)) { duzenle = false; gunGoster(secili, false); } else bugune(); };
$('b-sondur').onclick = async () => { if (!await onay('Bu cümle silinsin, pencerenin ışığı sönsün mü?', 'Sil')) return; try { await depo.yaz(yil, secili, ''); } catch { return kaydedilemedi(); } taslak.delete(anahtar(yil, secili)); duzenle = false; sahne.gunler(g, dolu, true); gunGoster(secili); };
$('b-once').onclick = () => { clearTimeout(donus); gunGoster(secili - 1); }; $('b-sonra').onclick = () => { clearTimeout(donus); gunGoster(secili + 1); }; $('b-bugun').onclick = bugune;

/* ---------- Yılı izle ---------- */
function oynat(tanitim) {
  const gs = gunSayisi(yil), hedef = tanitim ? gs : g; if (!hedef) return; const tam = hedef === gs, sure = tam ? SURE : Math.max(5, SURE * hedef / gs);
  oyn = { t0: performance.now(), sure, hedef, gs, tam, tanitim, once: -1, taban: Math.round((sahne.k.don || 0) / 6.28318) * 2 * Math.PI, evre: 'ileri' }; sahne.odakla(null); if (sahne.toz) sahne.toz.hizli = true; halKoy('oynat'); if (kutu.cal(() => { sahne.caliyor = false; muzikDugme(false); })) { sahne.caliyor = true; muzikDugme(true); }
}
function oynatAdim(z) {
  const o = oyn, s = (z - o.t0) / 1000; if (o.evre === 'bekle') { if (s > (o.tam ? 5.5 : 1.6)) o.tanitim ? (o.evre = 'geri', o.t0 = z) : oynatBitir(); return; }
  const x = Math.min(1, Math.max(0, s / (o.evre === 'geri' ? 2.6 : o.sure))), k = o.evre === 'geri' ? (1 - x) ** 2 : x, n = Math.round(k * o.hedef), yk = n / o.gs;
  if (n !== o.once) { o.once = n; sahne.gunler(n, o.tanitim ? () => true : dolu, false); sahne.zaman(new Date(), { yukseklik: -8 + 11 * Math.sin(Math.PI * Math.min(1, yk)), oran: yk, evre: yk * 12.37 % 1 }); $('oynat-ad').textContent = n >= o.gs ? '31 Aralık' : AYLAR[parcala(yil, Math.max(0, n - 1)).ay]; }
  if (!sahne.yavas && !sahne.yok) { const e = k * o.hedef / 7, i = Math.min(51, Math.floor(e)), a = parsel(i).tur, b = parsel(Math.min(51, i + 1)).tur; sahne.k.donH = o.taban - 2 * Math.PI * (a + (b - a) * Math.min(1, e - i)); }
  if (x >= 1) { if (o.evre === 'geri') return oynatBitir(); o.evre = 'bekle'; o.t0 = z; if (o.tam) sahne.fisek(4.5); }
}
function oynatBitir() { const o = oyn; oyn = null; if (sahne.toz) sahne.toz.hizli = sahne.tozHazir = false; tazele(); canlan(); if (!o.tam) kutu.dur(); if (o.tanitim) { kutu.dur(); g ? tanistir() : halKoy('anlat'); } else normal(); }
function tanistir() { depo.ayarYaz({ tanisti: true, fisek: depo.ayar.fisek ?? yil }); normal(); }
$('b-kur').onclick = () => { if (sahne.yok || sahne.yavas) { kutu.cal(); halKoy('anlat'); } else oynat(true); };
$('b-gec').onclick = () => { kutu.dur(); oyn && oynatBitir(); }; $('b-basla').onclick = tanistir; $('b-oynat').onclick = () => { clearTimeout(donus); g > 6 ? oynat(false) : oynat(true); };

/* ---------- Müzik ve sallama ---------- */
const muzikDugme = v => $('b-muzik').setAttribute('aria-pressed', v);
function muzik() { if (kutu.kol) return kutu.dur(); if (!kutu.acik) return bildir('Ses kapalı. Ayarlar’dan açabilirsin.'); if (kutu.cal(() => { sahne.caliyor = false; muzikDugme(false); })) { sahne.caliyor = true; muzikDugme(true); canlan(3e4); } }
$('b-muzik').onclick = muzik;
let izin = false; $('b-salla').onclick = () => { sahne.salla(1); canlan(6000); if (!izin && typeof DeviceMotionEvent?.requestPermission === 'function') { izin = true; DeviceMotionEvent.requestPermission().catch(() => {}); } };
let sonSars = 0; addEventListener('devicemotion', e => { if (depo.ayar.hareket === false || document.hidden) return; const a = e.acceleration; if (!a || a.x == null) return; const m = Math.hypot(a.x, a.y, a.z), z = performance.now(); if (m > 12 && z - sonSars > 110) { sonSars = z; sahne.salla(Math.min(.8, .2 + (m - 12) / 28)); canlan(6000); } });

/* ---------- Dokunma ---------- */
const parmak = new Map(); let bas = null, ara0 = 0;
const T = $('tuval'), uz = () => { const [a, b] = [...parmak.values()]; return Math.hypot(a.x - b.x, a.y - b.y); }, onNokta = () => { if (sahne.secili == null) sahne.k.odakH.set(0, -2, 4.6); };
T.addEventListener('pointerdown', e => { T.setPointerCapture(e.pointerId); parmak.set(e.pointerId, { x: e.clientX, y: e.clientY }); sahne.tutuyor = true; sahne.k.hiz = 0; clearTimeout(donus); if (parmak.size === 1) bas = { x: e.clientX, y: e.clientY, z: performance.now(), yol: 0, son: performance.now() }; else { ara0 = uz(); if (bas) bas.yol = 99; } canlan(); });
T.addEventListener('pointermove', e => {
  const p = parmak.get(e.pointerId); if (!p || oyn) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; canlan(); const k = sahne.k;
  if (parmak.size > 1) { const a = uz(); onNokta(); k.yakinH = Math.min(1, Math.max(0, k.yakinH + (a - ara0) / 260)); ara0 = a; return; }
  if (!bas) return; bas.yol += Math.hypot(dx, dy); if (bas.yol < 7) return; const f = 2.3 / Math.min(innerWidth, 620) * (1 - .72 * k.yakinH), z = performance.now(), s = Math.max(8, z - bas.son); bas.son = z; k.donH += dx * f; k.hiz = k.hiz * .5 + dx * f / s * 500; k.yukH = Math.min(.95, Math.max(.05, k.yukH + dy * .004));
});
const birak = e => {
  if (!parmak.delete(e.pointerId)) return; if (parmak.size) return; sahne.tutuyor = false; const k = sahne.k, b = bas; bas = null; if (!b || oyn) return; if (performance.now() - b.son > 90) k.hiz = 0; k.hiz = Math.max(-9, Math.min(9, k.hiz)); if (Math.abs(k.hiz) > 4.5) sahne.salla(.45, Math.sign(k.hiz) * .6);
  if (e.type === 'pointerup' && b.yol < 7 && performance.now() - b.z < 500) { const n = sahne.dokun(e.clientX, e.clientY); if (n === 'anahtar') muzik(); else if (n != null && hal === 'gun') gunGoster(n); else if (k.yakinH > 0) sahne.odakla(null); }
  if (k.yakinH < .12) sahne.odakla(null);
};
T.addEventListener('pointerup', birak); T.addEventListener('pointercancel', birak);
T.addEventListener('wheel', e => { e.preventDefault(); if (oyn) return; onNokta(); const k = sahne.k; k.yakinH = Math.min(1, Math.max(0, k.yakinH - e.deltaY * .0011)); if (!k.yakinH) sahne.odakla(null); canlan(); }, { passive: false });

/* ---------- Pencereler (dialog) ---------- */
document.addEventListener('click', e => { if (e.target.closest('[data-kapat]')) e.target.closest('dialog').close(); });
for (const d of document.querySelectorAll('dialog')) d.addEventListener('click', e => { if (e.target === d) { const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); } });

const el = (ad, metin, ...ic) => { const x = document.createElement(ad); if (metin != null) x.textContent = metin; x.append(...ic); return x; };
let defterYili = 0; const defterKayit = y => Object.entries(depo.yil(y).gunler).map(([a, v]) => ({ ...anahtarNo(a), m: v.m })).sort((a, b) => a.n - b.n);
function listele() {
  const ar = $('ara').value.trim().toLocaleLowerCase('tr'), hepsi = defterKayit(defterYili), s = hepsi.filter(x => !ar || x.m.toLocaleLowerCase('tr').includes(ar)), l = $('liste'); l.replaceChildren(); let ayNo = -1;
  if (!s.length) l.append(el('p', ar ? 'Bu sözle eşleşen cümle yok.' : 'Henüz yazılmış cümle yok. İlk pencereyi yakınca burada görünür.'));
  for (const x of s) { const p = parcala(defterYili, x.n); if (p.ay !== ayNo) { ayNo = p.ay; const k = s.filter(q => parcala(defterYili, q.n).ay === ayNo).length; l.append(el('h3', AYLAR[ayNo], el('span', `${k} cümle`))); } const b = el('button', null, el('b', p.gun), el('span', x.m)); b.type = 'button'; b.onclick = () => { $('d-defter').close(); bakilan = defterYili === etkinYil(new Date()) ? null : defterYili; tazele(); if (hal !== 'gun') halKoy('gun'); gunGoster(x.n); }; l.append(b); }
  $('b-kitap').disabled = $('b-metin').disabled = !hepsi.length;
}
$('b-defter').onclick = () => { const y = [...new Set([...depo.yillar(), etkinYil(new Date())])].sort(), s = $('yilsec'); defterYili = yil; s.hidden = y.length < 2; s.replaceChildren(...y.map(a => { const o = el('option', a); o.value = a; o.selected = a === yil; return o; })); $('ara').value = ''; listele(); $('d-defter').showModal(); };
$('yilsec').onchange = e => { defterYili = +e.target.value; listele(); }; $('ara').oninput = listele;
$('b-metin').onclick = () => { const m = [`${defterYili}`, '']; let a = -1; for (const x of defterKayit(defterYili)) { const p = parcala(defterYili, x.n); if (p.ay !== a) { a = p.ay; m.push('', AYLAR[a].toLocaleUpperCase('tr'), ''); } m.push(`${p.gun} ${AYLAR[p.ay]}, ${p.ad}: ${x.m}`); } indir(new Blob([m.join('\r\n')], { type: 'text/plain;charset=utf-8' }), `yilkure-${defterYili}.txt`); };
$('b-kitap').onclick = async () => {
  const k = $('kitap'), l = defterKayit(defterYili); k.replaceChildren(el('header', null, el('h1', defterYili))); let s, a = -1; for (const x of l) { const p = parcala(defterYili, x.n); if (p.ay !== a) { a = p.ay; s = el('section', null, el('h2', AYLAR[a])); k.append(s); } s.append(el('p', null, el('b', p.gun), el('span', x.m))); }
  const m = depo.yil(defterYili).mektup; if (m && mektupAcik(defterYili)) { const q = el('section', null, el('h2', 'Kuledeki mektup'), el('p', m.m)); q.className = 'mektup'; k.append(q); } await document.fonts.ready; $('d-defter').close(); setTimeout(() => print(), 60);
};

const mektupAcik = (y = yil) => gunNo(new Date(), y) >= gunSayisi(y) - 1;
function mektupAc(y) {
  const m = depo.yil(y).mektup, a = mektupAcik(y); $('f-mektup').hidden = !!m || a; $('mektup-metin').hidden = !(m && a); $('mektup-metin').textContent = m && a ? m.m : ''; $('b-yirt').hidden = !m; $('b-yirt').onclick = async () => { if (await onay('Mektup okunmadan silinecek ve geri gelmeyecek.'.replace('okunmadan ', a ? '' : 'okunmadan '), 'Yırt')) { try { await depo.mektupYaz(y, ''); } catch { return kaydedilemedi(); } mektupAc(y); if (hal === 'gun') gunGoster(secili, false); } };
  $('mektup-not').textContent = m ? a ? `${new Date(m.t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })} günü yazdın.` : `Mektup kulede. 31 Aralık ${y} günü açılacak.` : a ? 'Kuleye mektup bırakılmamış.' : `31 Aralık ${y} günü okuyacağın bir mektup yaz. Bıraktıktan sonra o güne kadar burada açılmaz.`; $('f-mektup').dataset.y = y; if (!$('d-mektup').open) $('d-mektup').showModal();
}
$('f-mektup').addEventListener('submit', async e => { e.preventDefault(); const i = $('i-mektup'); if (!i.value.trim()) return i.focus(); try { await depo.mektupYaz(+e.target.dataset.y, i.value); } catch { return kaydedilemedi(); } i.value = ''; $('d-mektup').close(); bildir('Mektup kulede.'); });
$('b-mektup').onclick = () => mektupAc(yil); $('b-mektup2').onclick = () => { $('d-defter').close(); mektupAc(defterYili); }; $('b-mektupac').onclick = () => mektupAc(yil);

/* ---------- Kart ---------- */
const kartAlt = document.createElement('canvas'); kartAlt.width = 1080; kartAlt.height = 1350;
function kartCek() { const t = new Date(), oran = Math.max(0, gunNo(t, t.getFullYear())) / 365, gs = gunSayisi(yil); if ($('i-bitmis').checked) sahne.gunler(gs, () => true, false); sahne.zaman(t, { yukseklik: -7, oran, evre: ay(t).evre }); sahne.resim(kartAlt.getContext('2d'), 1080, 1350, 215); tazele(); kartYaz(); }
function kartYaz() {
  const c = $('kart').getContext('2d'), m = $('i-kart').value.trim(); c.drawImage(kartAlt, 0, 0); const gr = c.createLinearGradient(0, 1080, 0, 1350); gr.addColorStop(0, 'rgba(14,8,4,0)'); gr.addColorStop(1, 'rgba(14,8,4,.85)'); c.fillStyle = gr; c.fillRect(0, 1080, 1080, 270); if (!m) return;
  c.fillStyle = '#f4f1e6'; c.textAlign = 'center'; c.textBaseline = 'middle'; let b = 96, sat; do { c.font = `italic 400 ${b}px Alegreya, serif`; sat = ['']; for (const k of m.split(/\s+/)) { const d = (sat.at(-1) + ' ' + k).trim(); if (c.measureText(d).width > 960 && sat.at(-1)) sat.push(k); else sat[sat.length - 1] = d; } b -= 4; } while (b > 34 && (sat.length > 2 || sat.length * b > 170 || sat.some(x => c.measureText(x).width > 980)));
  sat.forEach((x, i) => c.fillText(x, 540, 1255 + (i - (sat.length - 1) / 2) * (b + 12)));
}
const kartAc = async () => { if (sahne.yok) return bildir('Bu cihaz üç boyutlu çizimi açamadı, kart hazırlanamıyor.'); if (!$('i-kart').value) $('i-kart').value = g < 9 || g > 340 ? 'Mutlu yıllar' : ''; $('i-bitmis').checked = g < 60; await document.fonts.load('italic 96px Alegreya', 'ışğ'); $('d-kart').showModal(); kartCek(); };
$('b-kart').onclick = $('b-kart2').onclick = kartAc; $('i-bitmis').onchange = kartCek; $('i-kart').oninput = kartYaz;
const kartDosya = () => new Promise(c => $('kart').toBlob(b => c(new File([b], `yilkure-${yil}.png`, { type: 'image/png' })), 'image/png'));
$('b-indir').onclick = async () => { const f = await kartDosya(); indir(f, f.name); }; $('b-paylas').onclick = async () => { try { await navigator.share({ files: [await kartDosya()] }); } catch (h) { if (h.name !== 'AbortError') bildir('Paylaşılamadı. Resmi indirip gönderebilirsin.'); } };
try { $('b-paylas').hidden = !navigator.canShare?.({ files: [new File(['x'], 'x.png', { type: 'image/png' })] }); } catch { $('b-paylas').hidden = true; } if ($('b-paylas').hidden) $('b-indir').className = 'ana';

/* ---------- Ayarlar ---------- */
function ayarGoster() { $('a-ses').checked = kutu.acik; $('a-hareket').checked = depo.ayar.hareket !== false; const p = depo.parolali, s = depo.ayar.yedek; $('f-parola').hidden = p || !crypto.subtle; $('parolali').hidden = !p; $('yedek-not').textContent = 'Tarayıcı verisi silinirse yazdıkların da gider. Yedek dosyası parolayla şifrelenir; istediğin yere koyabilirsin. ' + (s ? `Son yedek: ${new Date(s).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}.` : 'Henüz yedek alınmadı.'); }
$('b-ayar').onclick = () => { ayarGoster(); $('d-ayar').showModal(); };
$('a-ses').onchange = e => { kutu.acik = e.target.checked; depo.ayarYaz({ ses: kutu.acik }); if (!kutu.acik) kutu.dur(); }; $('a-hareket').onchange = e => depo.ayarYaz({ hareket: e.target.checked });
const mesgul = async (f, is) => { const b = [...f.querySelectorAll('button')]; b.forEach(x => x.disabled = true); try { return await is(); } finally { b.forEach(x => x.disabled = false); } };
$('f-parola').addEventListener('submit', async e => { e.preventDefault(); const a = $('i-parola').value; if (a !== $('i-parola2').value) return bildir('İki parola aynı değil.'); if (a.length < SINIR.PAROLA) return bildir('Parola en az 8 karakter olmalı.'); await mesgul(e.target, async () => { try { await depo.parolaKoy(a); e.target.reset(); ayarGoster(); bildir('Parola kondu. Cümlelerin artık şifreli.'); } catch { kaydedilemedi(); } }); });
const kilitle = async () => { await depo.kilitle(); taslak.clear(); for (const d of document.querySelectorAll('dialog[open]')) d.close(); for (const i of ['cumle', 'mektup-metin', 'liste', 'kitap']) $(i).replaceChildren(); $('i-cumle').value = $('i-mektup').value = ''; clearTimeout(donus); sahne.odakla(null); tazele(); normal(); };
$('b-kilitle').onclick = kilitle; $('b-parolasiz').onclick = async () => { if (await onay('Cümlelerin bu cihazda şifresiz saklanacak.', 'Parolayı kaldır')) { try { await depo.parolaKaldir(); ayarGoster(); } catch { kaydedilemedi(); } } };
$('f-kilit').addEventListener('submit', async e => { e.preventDefault(); const i = $('i-kilit'); $('kilit-uyari').textContent = ''; await mesgul(e.target, async () => { if (await depo.ac(i.value)) { i.value = ''; i.blur(); tazele(true); secili = g - 1; normal(); canlan(); } else { $('kilit-uyari').textContent = 'Parola tutmadı.'; i.select(); } }); });
$('f-yedek').addEventListener('submit', async e => { e.preventDefault(); const p = $('i-yedek').value; if (p.length < SINIR.PAROLA) return bildir('Parola en az 8 karakter olmalı.'); if (e.submitter?.value === 'yukle') return $('i-dosya').click(); await mesgul(e.target, async () => { const t = new Date(); indir(new Blob([await depo.yedek(p)], { type: 'application/json' }), `yilkure-yedek-${anahtar(t.getFullYear(), gunNo(t, t.getFullYear()))}.yilkure`); depo.ayarYaz({ yedek: Date.now() }); e.target.reset(); ayarGoster(); }); });
$('i-dosya').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (f.size > 8e6) return bildir('Bu bir Yılküre yedeği değil.'); await mesgul($('f-yedek'), async () => { try { const s = await depo.yedektenAl(await f.text(), $('i-yedek').value); $('f-yedek').reset(); tazele(); normal(); $('d-ayar').close(); bildir(s.yeni || s.degisen ? `${s.yeni} gün eklendi${s.degisen ? `, ${s.degisen} gün güncellendi` : ''}.` : 'Yedekteki her şey zaten buradaydı.'); } catch (h) { h.message === 'dosya' ? bildir('Bu bir Yılküre yedeği değil.') : h.message === 'parola' ? bildir('Yedeğin parolası tutmadı.') : kaydedilemedi(); } }); };
$('b-sil').onclick = async () => { if (await onay('Bütün cümleler ve mektup bu cihazdan silinecek. Yedeğin yoksa geri gelmez.', 'Hepsini sil')) { await depo.sira.catch(() => {}); depo.hepsiniSil(); location.reload(); } };

function yedekHatirlat() { // on cümleden sonra, en çok iki haftada bir
  const z = Date.now(), y = depo.ayar.yedek || 0; if (depo.kilitli || depo.sayi(yil) < 10 || z - y < 30 * 864e5 || z - (depo.ayar.uyari || 0) < 14 * 864e5) return; depo.ayarYaz({ uyari: z }); bildir(y ? 'Son yedeğin üstünden bir aydan çok geçti. Ayarlar’dan yenileyebilirsin.' : 'Cümlelerin henüz yedeklenmedi. Ayarlar’dan yedek alabilirsin.');
}
/* ---------- Döngü ---------- */
let son = 0, olc = { n: 0, t: 0 };
function dongu(z) {
  requestAnimationFrame(dongu); if (document.hidden || sahne.yok) { son = z; if (oyn && sahne.yok) oynatBitir(); return; } const canli = oyn || sahne.tutuyor || z < hareketli; if (!canli && z - son < 31) return; // boştayken pil için seyrek çizim
  const fark = z - son; son = z; if (oyn) oynatAdim(z); sahne.ilerle(Math.min(.1, fark / 1000)); sahne.ciz();
  if (canli && fark < 200) { olc.n++; olc.t += fark; if (olc.n >= 50) { const o = sahne.cizer.getPixelRatio(); if (olc.t / olc.n > 32 && o > 1) { sahne.oran = Math.max(1, o * .78); boyutla(); } olc = { n: 0, t: 0 }; } }
}
const boyutla = () => { const p = $('panel').getBoundingClientRect(), u = $('ust').offsetHeight - 22, yan = innerHeight <= 560 && innerWidth >= 600; // telefon yatayken panel sağda
  sahne.boyut(innerWidth, innerHeight, Math.min(u, innerHeight * .2), yan ? 0 : Math.min(p.height - 26, innerHeight * .6), undefined, yan ? p.width : 0); };
new ResizeObserver(() => { boyutla(); canlan(400); }).observe($('panel')); addEventListener('resize', boyutla);
let gizlendi = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) { gizlendi = Date.now(); return; } if (depo.parolali && !depo.kilitli && Date.now() - gizlendi > 3e5) kilitle(); saatBasi(); });
addEventListener('storage', e => { if (e.key !== VERI_ANAHTARI && e.key !== null) return; depo.k = null; depo.yukle(); if (oyn) return; tazele(); normal(); }); // başka sekmede yazıldıysa

kutu.acik = depo.ayar.ses !== false; const durum = depo.yukle(); await document.fonts.load('168px Alegreya', '2027').catch(() => {}); tazele(); secili = Math.max(0, g - 1); boyutla();
if (!depo.ayar.tanisti && !depo.kilitli && !depo.yillar().length) halKoy('acilis'); else { normal(); if (g > 0 && g < 4 && depo.ayar.fisek !== yil) yilbasi(); if (durum === 'bozuk') bildir('Kayıt okunamadı. Yedeğin varsa Ayarlar’dan yükleyebilirsin.'); else yedekHatirlat(); }
requestAnimationFrame(z => { son = z; dongu(z); }); setInterval(saatBasi, 1e4);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
