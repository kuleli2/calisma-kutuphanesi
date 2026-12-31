import { kayit, oku, sakla, arsiv, arsivle, arsivYaz, yedek, ARSIV_SINIR, dolu, oyunlar, oyunAc, sonOyun, yeniOyun, oyunSil, para, eceye, ESYA, FON, yedekten } from './kayit.js'; import { e, tl, tarih, dugme, dinle, pencere } from './arac.js';
import { macMasasi, yeniMac, eceYuz } from './mac.js'; import { yuz, tisort } from './yuz.js'; import { soz, IFADE } from './ece.js'; import { SAHNE, KUSLUK, KUS_SOZ } from './hikaye.js';
import { TURNUVALAR, KADEME, BASAMAK, TEMPO, FATURA, turnuva, giderToplam, kademeAcik, baslat, benimMac, turBitir, cetvel } from './turnuva.js'; import { rakip, RAKIPLER } from './rakipler.js';
import { DERSLER, ders } from './ders.js'; import { hepsiniTart, tart, isit } from './beyin.js'; import { cozumle, beyazca, duzelt, NOT, TEMA } from './rapor.js'; import { glicko, performans, hedefBul, SAPMA, kayipYuzde, TAVAN } from './seviye.js';
import { Konum, yaz, nereden, nereye, tasAdi } from './kurallar.js'; import { Tahta, bekle } from './tahta.js'; import { incele, dizi } from './incele.js'; import { gunlukEkrani, bugunBitti, seriSimdi, gunAdi } from './gunluk.js'; import { odaListesi } from './oyunsonu.js'; import { OYUNSONLARI } from './oyunsonlari.js'; import { defterimEkrani, defterdenCikis, cikisSoz, sirada } from './acilisdefteri.js'; import { karneEkrani, karneHazir } from './karne.js'; import { ezeli, gecmisi, vedasi } from './ezeli.js'; import { IDDIA, iddiaSec, iddiaBak, BEDEL } from './iddia.js'; import { yigin } from './yigin.js'; import { tasCiz } from './taslar.js'; import { akis, seyir, ustunluk } from './grafik.js'; import { sesAc, eceSesiAc, sus, sesler, turkceSes, oku as seslendir } from './ses.js';

const kok = document.getElementById('ekran'), menu = document.getElementById('menu'); let masa = null, nesil = 0;
const S = tur => soz(tur, { yas: kayit.ayar.yas });
const konusan = (resim, metin, ...ek) => e('div.ece', {}, e('div.portre', {}, resim), e('div.balonkutu', {}, e('p.balon', {}, metin), dinle(metin), ek));
const ece = (metin, ifade = 'ciddi', ...ek) => konusan(eceYuz(ifade), metin, ...ek);
// Küsken Ece konuşmaz; sandalyesi boştur
const eceDer = (tur, ...ek) => kayit.kus ? null : ece(S(tur), IFADE[tur], ...ek);
const biri = l => l[Math.floor(Math.random() * l.length)];
// Üst şerit: Elo her ekranda göz önünde
const serit = document.getElementById('serit');
function seritCiz() {
  serit.hidden = !kayit.basladi; if (!kayit.basladi) return; const t = kayit.tisort, alt = t ? t.hedef - 200 : 0, o = t ? Math.max(0, Math.min(1, (kayit.puan - alt) / (t.hedef - alt))) : 0;
  serit.replaceChildren(e('div.elo', {}, e('small', {}, 'Elom'), e('b', {}, kayit.puan)), t ? e('div.yol', { role: 'img', 'aria-label': `Hedef ${t.hedef}, kalan ${Math.max(0, t.hedef - kayit.puan)}` }, e('svg', { viewBox: '0 0 100 6', preserveAspectRatio: 'none' }, e('rect.dolu', { x: 0, y: 0, height: 6, width: o * 100 })), e('small', {}, `hedef ${t.hedef}`)) : '', e('span.para', { title: 'Paran' }, tl(kayit.para)));
}
const tempoYaz = t => `${TEMPO[t].ad}, ${TEMPO[t].dk} dk + ${TEMPO[t].ek} sn`;
const EKRANLAR = { masa: masaEkrani, turnuva: turnuvaEkrani, ders: dersEkrani, defter: defterEkrani, dukkan: dukkanEkrani, gunluk: () => gunlukEkrani(O), oyunsonu: () => odaListesi(O), acilis: () => defterimEkrani(O), karne: () => karneEkrani(O) };
function koy(ad, ...ic) { nesil++; masa?.kapat(); masa = null; globalThis.speechSynthesis?.cancel?.(); document.body.dataset.ekran = ad; kok.replaceChildren(...ic.flat(9).filter(Boolean)); seritCiz(); scrollTo(0, 0); for (const b of menu.children) b.toggleAttribute('aria-current', b.dataset.git === ad); return nesil; }
const git = ad => EKRANLAR[ad]();
// Ayrı dosyalardaki ekranlara verilenler
const O = { koy, git, nesil: () => nesil, ece: eceDer, serit: seritCiz, odev: t => { const d = konuDersi(t); return e('div.satir', {}, e('p', {}, d ? `${TEMA[t]} için: ${d.ad}, ${d.kunye}.` : 'Hata defterindeki konumları yeniden çöz.'), dugme(d ? 'Derse git' : 'Çöz', () => d ? dersAc(d.id) : hataCoz())); } };
for (const b of menu.children) b.addEventListener('click', () => git(b.dataset.git));
addEventListener('pointerdown', sesAc, { passive: true });
addEventListener('pagehide', sakla); document.addEventListener('visibilitychange', () => { if (document.hidden) { sakla(); sus(); } }); addEventListener('pointerdown', () => { if (kayit?.ayar?.konus) eceSesiAc(); }, { passive: true });

// Sahne: satır satır ilerleyen konuşma
function sahne(ad, sayilar = {}) {
  const l = SAHNE[ad]?.map(([k, s, f]) => [k, s.replace(/\{(\w+)\}/g, (_, a) => sayilar[a] ?? ''), f]); if (!l) return Promise.resolve();
  return new Promise(bit => {
    let i = -1; const geriTus = dugme('Geri', () => git2(i - 1)), resim = e('div.portre'), kim = e('b'), metin = e('p', { 'aria-live': 'polite' }), d = e('dialog.sahne', { 'aria-label': 'Hikâye' }, resim, kim, metin, e('div.sira', {}, dugme('Geç', () => d.close()), geriTus, dinle(() => metin.textContent) || '', dugme('Devam', () => ileri(), 'ana')));
    const ileri = () => git2(i + 1), git2 = y => { if (y >= l.length) return d.close(); if (y < 0) return; i = y; geriTus.disabled = !i; const [k, s, f] = l[i]; d.dataset.kim = k ? 'soz' : 'anlati'; kim.textContent = k; metin.textContent = s; resim.replaceChildren(...(k === 'Ece' ? [eceYuz(f)] : k === 'Koray' ? [yuz(rakip('koray'))] : f === 'tisort' ? [tisort(sayilar.no ?? kayit.puan)] : [])); resim.hidden = !resim.firstChild; sus(); seslendir(s); };
    d.addEventListener('cancel', ev => { if (i > 0) { ev.preventDefault(); git2(i - 1); } }); // telefonun geri tuşu önceki söze döner
    d.addEventListener('close', () => { sus(); d.remove(); bit(); }); document.body.append(d); d.showModal(); ileri(); d.querySelector('.ana').focus();
  });
}
async function bekleyenSahneler() {
  if (kayit.kus && kayit.kus.kalan <= 0) { const no = kayit.kus.no; kayit.kus = null; sakla(); await sahne('baris' + no, { puan: kayit.puan }); return masaEkrani(); }
  if (kayit.basladi && !kayit.tisort && !kayit.mac) { await ilkTisort(); return masaEkrani(); } // seviye oyunundan sonra uygulama kapanmışsa
  if (kayit.tisort && kayit.puan >= kayit.tisort.hedef && !kayit.kus) { await tisortVer('yeniTisort'); return masaEkrani(); }
  const ks = KUSLUK[kayit.kusSayisi]; if (ks && !kayit.kus && !kayit.mac && kayit.puan >= ks.puan && kayit.macSayisi >= ks.oyun) { kayit.kusSayisi++; kayit.kus = { no: kayit.kusSayisi, kalan: ks.sure }; sakla(); await sahne('kus' + kayit.kusSayisi, { kalan: ks.sure }); return masaEkrani(); }
  if (kayit.kus) return;
  for (let k = 1; k < 7; k++) if (kademeAcik(k, kayit.puan, kayit.dereceler) && !kayit.kademeSahne.includes(k)) { kayit.kademeSahne.push(k); sakla(); await sahne('kademe' + k); }
  while (kayit.fonSahne < 4 && kayit.fon >= FON * (kayit.fonSahne + 1) / 4) { kayit.fonSahne++; sakla(); await sahne('fon' + kayit.fonSahne * 25); }
}

// Tişört: beyaz üstüne kırmızı. Hedefe varınca yenisi gelir, eskisi dolaba kalkar.
async function tisortVer(ad) { const eski = kayit.tisort; if (eski) kayit.dolap.push(eski); kayit.tisort = { no: kayit.puan, hedef: hedefBul(kayit.puan) }; sakla(); seritCiz(); await sahne(ad, { puan: kayit.puan, no: kayit.puan, hedef: kayit.tisort.hedef, hedefEski: eski?.hedef ?? '' }); }

async function ilkTisort() { await tisortVer('seviyeSonra'); if (!kayit.turnuva) { kayit.turnuva = { ...baslat('cay', kayit.puan), dosya: false, cay: false }; sakla(); } }

// Masa
const enCok = () => Object.entries(kayit.istat).filter(([a]) => TEMA[a]).sort((a, b) => b[1] - a[1]);
const YERINE = { asili: 'koruma', 'erken-vezir': 'gelisim', 'kacan-catal': 'catal' }; // kendi dersi olmayan konu, en yakın derse gider
const konuDersi = (t, yeni) => DERSLER.find(d => d.tema === (YERINE[t] || t) && !(yeni && kayit.dersler.some(x => x.id === d.id && x.bitti))) || null;
const odev = () => { const z = enCok()[0]; if (!z || z[1] < 3) return null; return konuDersi(z[0], true); };
const ustKademe = () => { let k = 0; for (let i = 1; i < 7; i++) if (kademeAcik(i, kayit.puan, kayit.dereceler)) k = i; return k; };
async function masaEkrani() {
  const t = kayit.turnuva, o = odev(), coz = kayit.hatalar.filter(x => !x.cozuldu).length;
  const isler = [kayit.mac ? dugme('Yarım oyuna dön', oyna, 'ana') : [!kayit.kus && dugme('Ece ile çalış', eceIle, 'ana'), dugme('Puanlı oyun', puanliOyun, kayit.kus ? 'ana' : '')], t && !t.bitti ? dugme(`${turnuva(t.id).ad}: ${t.tur + 1}. tur`, () => git('turnuva')) : t ? dugme('Turnuva sonucu', () => git('turnuva')) : dugme('Turnuvaya yazıl', () => git('turnuva'))];
  koy('masa', e('header.bas', {}, e('h1', {}, 'Çekirge'), e('div.ikili', {}, dugme('Oyunlar', kapak), dugme('Ayarlar', ayarlar))),
    kayit.kus ? konusan(yuz('bos'), `${biri(KUS_SOZ.masa)} Barışmanıza ${kayit.kus.kalan} puanlı oyun var.`, e('div.sira', {}, isler, dugme('Ece’ye mesaj at', () => pencere({ baslik: 'Cevap', ic: e('p.balon', {}, biri(KUS_SOZ.mesaj)) }), 'ince'))) : eceDer('masa', e('div.sira', {}, isler)),
    kayit.basladi && bugunBolumu(),
    kayit.tisort && e('section.kunye', {}, tisort(kayit.tisort.no), e('div.yazi', {}, e('p', {}, `${kayit.tisort.hedef} olana kadar maçlarda bunu giyiyorsun. ${Math.max(0, kayit.tisort.hedef - kayit.puan)} puan kaldı.`), e('p.soluk', {}, `${kayit.macSayisi} puanlı oyun. En yükseğin ${Math.max(kayit.enYuksek, kayit.puan)}. ${kayit.sapma > 90 ? 'Puanın daha oturmadı, büyük adımlarla oynar.' : 'Puanın oturdu, küçük adımlarla oynar.'} Kademe: ${KADEME[ustKademe()]}.`)), kayit.gecmis.length > 2 && seyir(kayit.gecmis)),
    (o || coz > 0) && e('section', {}, e('h2', {}, 'Ödevin'), o && e('div.satir', {}, e('p', {}, `Defterinde en çok “${TEMA[enCok()[0][0]].toLocaleLowerCase('tr')}” yazıyor. Dersi: ${o.ad}.`), dugme('Derse git', () => dersAc(o.id))), coz > 0 && e('div.satir', {}, e('p', {}, `Defterinde düzeltilmemiş ${coz} hata var.`), dugme('Düzelt', hataCoz))),
    e('section', {}, e('h2', {}, 'Ece’nin kayıt parası'), e('div.cubuk', { role: 'img', 'aria-label': `${tl(kayit.fon)} birikti, hedef ${tl(FON)}` }, (d => { d.setAttribute('width', '100%'); return d; })(e('svg', { viewBox: '0 0 100 4', preserveAspectRatio: 'none', height: 10 }, e('rect.dolu', { x: 0, y: 0, height: 4, width: Math.min(100, kayit.fon / FON * 100) })))), e('p.soluk', {}, `${tl(kayit.fon)} / ${tl(FON)}. Ders ücretleri, geri alınan hamleler ve ödüllerin yüzde onu buraya gider.`)));
  await bekleyenSahneler();
}
// Bugün: beş soru, hazırsa karne, tekrar günü gelen açılış, açık hesap
function bugunBolumu() {
  const bitti = bugunBitti(), seri = seriSimdi(), kalan = kayit.gun.g === gunAdi() ? 5 - kayit.gun.s.length : 5, ac = sirada(kayit.acilis).length, hz = ezeli(arsiv);
  return e('section', {}, e('h2', {}, 'Bugün'), karneHazir() && e('div.satir', {}, e('p', {}, 'Haftalık karnen hazır.'), dugme('Karneyi aç', () => git('karne'), 'ana')),
    e('div.satir', {}, e('p', {}, bitti ? `Beş soru tamam, ${kayit.gun.s.filter(Boolean).length} doğru.` : kalan < 5 ? `Günün sorularından ${kalan} tane kaldı.` : 'Günün beş sorusu seni bekliyor.', seri > 1 && e('span.soluk', {}, ` ${seri} gündür aralıksız.`)), dugme(bitti ? 'Sonuç' : 'Çöz', () => git('gunluk'))),
    ac > 0 && e('div.satir', {}, e('p', {}, `Açılış defterinde tekrar günü gelen ${ac} yol var.`), dugme('Tekrar et', () => git('acilis'))),
    hz && e('div.satir.hesap', {}, e('div.portre', {}, yuz(hz.r)), e('div', {}, e('p', {}, e('b', {}, 'Açık hesap: '), `${hz.r.ad}. Son oyunu o aldı.`), e('p.soluk', {}, `Kazandığın ${hz.g}, kaybettiğin ${hz.k}${hz.b ? `, berabere ${hz.b}` : ''}.`)), !kayit.mac && dugme('Rövanş', () => puanliOyun(hz))));
}
// Ece'nin iddiası: oyun penceresinde bir kutu. Küsken ve para yetmeyince çıkmaz.
function iddiaKutusu(tur) {
  if (kayit.kus || kayit.para < BEDEL) return { al: () => '', kutu: null }; const ad = iddiaSec(tur, kayit.istat); let var_ = false;
  return { al: () => var_ ? ad : '', kutu: e('div.iddiaKutu', {}, e('p.balon', {}, IDDIA[ad].soz), dinle(IDDIA[ad].soz), e('label', {}, e('input', { type: 'checkbox', onchange: ev => { var_ = ev.target.checked; } }), ` İddiaya varım. Tutarsa ${tl(BEDEL)} benim, tutmazsa kumbaranın.`)) };
}
// Puanlı oyun: puanına yakın bir rakip, saatli, yardımsız. hz: rövanş istenen rakip
const yakin = (r, guc) => { const [lo, hi] = BASAMAK[r.kademe].bant; return Math.abs((lo + hi) / 2 + r.fark * (hi - lo) / 3 - guc); };
async function puanliOyun(hz) {
  hz = hz?.r ? hz : null; const idd = iddiaKutusu('serbest'); let tempo = 'hizli'; const c = await pencere({ baslik: hz ? `Rövanş: ${hz.r.ad}` : 'Puanlı oyun', ic: [!kayit.kus && e('p.balon', {}, S(hz ? 'hesap' : 'puanli')), e('fieldset', {}, e('legend', {}, 'Süre'), ['hizli', 'yildirim', 'klasik'].map((v, i) => e('label', {}, e('input', { type: 'radio', name: 'tempo', checked: !i, onchange: () => { tempo = v; } }), ' ' + tempoYaz(v)))), e('p.soluk', {}, `${hz ? 'Gücü senin puanına yakın tutulur.' : 'Rakip senin puanına yakın seçilir.'} Yardım ve geri alma yok, sonuç Elo’na işler.`), idd.kutu].filter(Boolean), dugmeler: [['Vazgeç', false], ['Oyna', true, true]] });
  if (!c) return; const guc = Math.max(250, Math.min(3000, Math.round((kayit.puan + (Math.random() * 200 - 100)) / 10) * 10)), havuz = RAKIPLER.filter(r => r.id !== 'koray').sort((a, b) => yakin(a, guc) - yakin(b, guc)).slice(0, 7);
  yeniMac({ tur: 'serbest', ben: Math.random() < .5 ? 1 : -1, guc: hz ? Math.max(guc, Math.min(hz.son.rakipPuan, kayit.puan + 150)) : guc, tempo, rakip: hz ? hz.r.id : biri(havuz).id, iddia: idd.al() }); oyna();
}
async function eceIle() {
  const idd = iddiaKutusu('ece'); let renk = Math.random() < .5 ? 1 : -1, guc = 0; const sec = (ad, l, is) => e('fieldset', {}, e('legend', {}, ad), l.map(([y, v], i) => e('label', {}, e('input', { type: 'radio', name: ad, checked: !i, onchange: () => is(v) }), ' ' + y)));
  const c = await pencere({ baslik: 'Ece ile oyun', ic: [sec('Rengin', [['Fark etmez', renk], ['Beyaz', 1], ['Siyah', -1]], v => { renk = v; }), sec('Ece ne kadar uğraşsın?', [['Bana göre', 0], ['Benden biraz üstün', 1], ['Kendi gücüyle', 2]], v => { guc = v; }), e('p.soluk', {}, 'Çalışma oyunu, Elo’na işlemez. Hatanı anında söyler. İlk geri alma bedava, sonrakiler 10 ₺.'), idd.kutu].filter(Boolean), dugmeler: [['Vazgeç', false], ['Otur', true, true]] });
  if (!c) return; yeniMac({ tur: 'ece', ben: renk, guc: guc === 2 ? 2300 : Math.max(250, Math.min(3000, kayit.puan + (guc ? 150 : 0))), iddia: idd.al() }); oyna();
}
function oyna() { koy('mac'); masa = macMasasi(kok, { son: macBitti, cik: () => kayit.basladi ? git('masa') : kapak() }); }

// Oyun bitti: puanı işle, raporu hazırla
const NEDEN = { mat: 'Mat', pat: 'Pat', tekrar: 'Üç kez aynı konum', elli: 'Elli hamle kuralı', yetersiz: 'Yetersiz taş', sure: 'Süre bitti', birakti: 'Rakip bıraktı', biraktin: 'Bıraktın', anlasma: 'Anlaşmalı beraberlik' };
async function macBitti({ mac, sonuc, neden }) {
  const buKayit = kayit, tur = mac.tur, tr = tur === 'turnuva' ? kayit.turnuva : null, rk = tr ? benimMac(tr).rakip : tur === 'serbest' ? { id: mac.rakip } : null, onceki = kayit.puan;
  if (rk) { Object.assign(kayit, glicko(kayit.puan, kayit.sapma, [{ puan: mac.guc, sonuc }])); kayit.macSayisi++; kayit.enYuksek = Math.max(kayit.enYuksek, kayit.puan); if (kayit.kus) kayit.kus.kalan--; }
  const sozTur = rk ? (sonuc === 1 ? 'turKazandi' : sonuc ? 'turBerabere' : 'turKaybetti') : sonuc === 1 ? 'cekirgeKazandi' : sonuc ? 'berabere' : 'eceKazandi', finalMi = tr?.id === 'reykjavik' && rk.id === 'koray';
  if (tr) turBitir(tr, sonuc); if (tur === 'seviye') { kayit.basladi = true; kayit.puan = mac.guc; } sakla();
  const n0 = nesil; const baslik = e('div.damga', {}, sonuc === 1 ? '1–0' : sonuc ? '½–½' : '0–1'), cubuk = e('progress', { max: 1, value: 0 }), bilgi = e('p.soluk', {}, 'Oyun baştan inceleniyor. Yarım dakika sürebilir.');
  if (mac.ben < 0) baslik.textContent = sonuc === 1 ? '0–1' : sonuc ? '½–½' : '1–0';
  const rkk = rk && rakip(rk.id), eski = rkk && rkk.id !== 'koray' ? gecmisi(arsiv, rkk.ad) : null, hesapKapandi = eski?.son?.sonuc === 0 && sonuc === 1, iddiaSatir = e('div'); const sonra = () => tr ? git('turnuva') : git('masa');
  seritCiz(); islemKutusu(e('div.bitis', {}, baslik, e('p', {}, `${sonuc === 1 ? 'Kazandın' : sonuc ? 'Berabere' : 'Kaybettin'}. ${NEDEN[neden] || ''}.`), rk && e('p.eloFark', {}, `Elon ${onceki} → ${kayit.puan} (${kayit.puan >= onceki ? '+' : ''}${kayit.puan - onceki})`), rkk && e('div.ece', {}, e('div.portre', {}, yuz(rkk)), e('p.balon', {}, eski && vedasi(eski, sonuc) || (sonuc === 1 ? rkk.yenilir : sonuc ? 'İyi oyundu.' : rkk.yener))), tur !== 'seviye' && eceDer(hesapKapandi ? 'hesapKapandi' : sozTur), iddiaSatir, cubuk, bilgi));
  // Oyun hemen arşive girer; uygulama inceleme bitmeden kapansa da kaybolmaz
  const r = { t: Date.now(), ben: mac.ben, rakip: rkk ? rkk.ad : 'Ece', rakipPuan: Math.round(mac.guc), yer: tr ? turnuva(tr.id).ad : rk ? 'Puanlı oyun' : tur === 'seviye' ? 'Seviye oyunu' : 'Ece ile çalışma', sonuc, neden, hamleler: [...mac.hamleler], puan: [], iyi: [], fark: rk ? kayit.puan - onceki : 0, isabet: null }; if (r.hamleler.length) arsivle(r);
  // İddia: çoğu hemen, rapora bakan iddia inceleme bitince sonuçlanır
  const iddiaKapat = cozum => { const x = IDDIA[mac.iddia]; if (!x || kayit !== buKayit) return; const s = iddiaBak(mac.iddia, mac.hamleler, mac.ben, { geri: mac.geri, sonuc, cozum }); if (s === null && x.rapor && !cozum && mac.hamleler.length >= 24) { iddiaSatir.replaceChildren(e('p.soluk', {}, `İddia: ${x.kisa}. İnceleme bitince belli olacak.`)); return; }
    const m = s === 1 ? para(BEDEL, 'İddia') : s === 0 ? para(-BEDEL, 'İddia') : 0; if (s === 0) eceye(m); mac.iddia = ''; sakla(); seritCiz(); iddiaSatir.replaceChildren(...[e('p', {}, e('b', {}, s === 1 ? `İddiayı kazandın, ${tl(BEDEL)}. ` : s === 0 ? `İddiayı kaybettin, ${tl(BEDEL)}. ` : 'İddia sayılmadı. '), `Şart: ${x.kisa}.`), eceDer(s === 1 ? 'iddiaKazandi' : s === 0 ? 'iddiaKaybetti' : 'iddiaBos')].filter(Boolean)); return s; }; iddiaKapat();
  if (finalMi) await sahne(sonuc === 1 ? 'finalKazandi' : 'finalKaybetti'); if (finalMi && sonuc === 1) kayit.bitti = true;
  if (mac.hamleler.length < 6) { bilgi.textContent = 'Rapor çıkaracak kadar hamle yok.' + (mac.hamleler.length ? ' Oyun arşivde.' : ''); cubuk.remove(); kok.querySelector('.bitis')?.append(dugme('Devam', sonra, 'ana')); return; }
  let t; try { t = duzelt(await hepsiniTart(mac.hamleler, x => { cubuk.value = x; }), mac.hamleler); } catch (x) { console.error(x); bilgi.textContent = 'Rapor hazırlanamadı. Oyun arşivde duruyor, oradan yeniden açabilirsin.'; kok.querySelector('.bitis')?.append(dugme('Devam', sonra, 'ana')); return; }
  if (kayit !== buKayit) return; // bu arada başka oyun açıldı
  Object.assign(r, { puan: beyazca(t).map(Math.round), iyi: t.map(x => x.iyi || '') }); const c = cozumle(r); r.isabet = c.isabet; const iddiaSon = mac.iddia ? iddiaKapat(c) : null;
  if (tur === 'seviye') { const w = c.tahmin === null ? 0 : .6 * Math.min(1, c.olculen / 25); kayit.puan = Math.round(mac.guc * (1 - w) + (c.tahmin || 0) * w); kayit.sapma = SAPMA.ilk; kayit.enYuksek = kayit.puan; }
  if (tur !== 'ece') for (const d of c.benim.filter(x => x.tema && x.kayip >= 11)) { kayit.hatalar.push({ fen: d.fen, oynanan: d.y, iyi: d.iyi, tema: d.tema, metin: d.metin, cozuldu: 0 }); kayit.istat[d.tema] = (kayit.istat[d.tema] || 0) + 1; } kayit.hatalar = kayit.hatalar.slice(-60);
  if (tur !== 'ece') { kayit.gecmis.push(kayit.puan); kayit.gecmis = kayit.gecmis.slice(-60); } arsivYaz(); sakla();
  if (nesil !== n0) return; const rapEk = typeof iddiaSon === 'number' ? iddiaSatir : null; raporAc(r, async () => { if (tur === 'seviye') { koy('giris'); await ilkTisort(); git('turnuva'); } else sonra(); }, 'Devam', rapEk);
}
function islemKutusu(d) { kok.querySelector('.alt')?.replaceChildren(d); const s = kok.querySelector('.soz'); if (s) s.closest('.ust').hidden = true; d.scrollIntoView({ block: 'nearest' }); }

// Rapor
function hukum(c, r) {
  const l = []; const a = c.isabet; if (r.hamleler.length < 6) return 'Bu kadarcık oyundan hüküm çıkmaz. Ben bile çıkaramıyorum.';
  l.push(a >= 88 ? 'Bu kâğıda söyleyecek fazla bir şeyim yok. Rahatsız edici.' : a >= 75 ? 'Temiz oyun. Birkaç leke var, yerlerini işaretledim.' : a >= 60 ? 'Ortası iyi, kenarları yanmış bir börek gibi.' : a >= 45 ? 'Fikirlerin var. Taşların onlardan haberi yok.' : 'Kâğıdı kırmızıya boyadım. Kişisel alma, kalem ucuzdu.');
  const ev = Object.entries({ açılış: c.evreler.acilis, ortaoyun: c.evreler.orta, oyunsonu: c.evreler.son }).filter(x => x[1] !== null).sort((x, y) => x[1] - y[1]); if (ev.length > 1 && ev.at(-1)[1] - ev[0][1] > 12) l.push(`En zayıf yerin ${ev[0][0]}, en sağlam yerin ${ev.at(-1)[0]}.`);
  if (r.sonuc === 1 && a < c.rakipIsabet) l.push('Kazandın ama rakibin daha düzgün oynadı. Son hatayı o yaptı. Bu da bir beceri, güvenme.'); if (r.sonuc === 0 && a > c.rakipIsabet) l.push('Kaybettin ama ortalamada daha iyi oynadın. Tek bir an yetti.');
  return l.join(' ');
}
async function raporAc(r, devam, donus = 'Devam', ek = null) {
  if (!r.puan.length) { // arşivde incelenmeden kalmış oyun
    const cubuk = e('progress', { max: 1, value: 0 }), bilgi = e('p.soluk', {}, 'Yarım dakika sürebilir.'), n = koy('rapor', e('header.bas', {}, e('h1', {}, 'Oyun inceleniyor'), dugme(donus, devam)), cubuk, bilgi);
    try { const t = duzelt(await hepsiniTart(r.hamleler, x => { cubuk.value = x; }), r.hamleler); if (nesil !== n) return; r.puan = beyazca(t).map(Math.round); r.iyi = t.map(x => x.iyi || ''); r.isabet = cozumle(r).isabet; arsivYaz(); } catch (x) { console.error(x); if (nesil === n) { cubuk.remove(); bilgi.textContent = 'İnceleme yapılamadı. Biraz sonra yeniden dene.'; } return; }
  }
  const c = cozumle(r), n = r.hamleler.length; let i = c.donum[0] ? c.donum[0].i + 1 : n; const kutu = e('div#tahta', { role: 'group', 'aria-label': 'Oyun tahtası' }); kutu.dataset.tahta = kayit.tahta; const tahta = new Tahta(kutu); tahta.takim = kayit.takim;
  const konumlar = [new Konum()]; { const k = new Konum(); for (const y of r.hamleler) { k.oyna(k.bul(y)); konumlar.push(new Konum(k.fen())); } }
  const g = akis(r.puan, r.ben, c.donum, x => { if (!liste.inert) git2(x); }), soz1 = e('p.aciklama', { 'aria-live': 'polite' }), liste = e('ol.hamleler', { tabindex: 0, 'aria-label': 'Hamleler' });
  c.h.forEach((h, j) => { if (j % 2 === 0) liste.append(e('li')); liste.lastChild.append(e('button.' + h.not, { type: 'button', 'data-i': j + 1, title: NOT[h.not], onclick: () => git2(j + 1) }, h.soz)); });
  const onun = yigin(r.ben, kayit.takim), benim = yigin(-r.ben, kayit.takim), yiginlar = k => { onun.kur(k); benim.kur(k); };
  const ustun = ustunluk(r.ben), git2 = x => { i = Math.max(0, Math.min(n, x)); ustun.kur(r.puan[i]); yiginlar(dizi(r.hamleler.slice(0, i))); tahta.kur(konumlar[i], r.ben < 0); g.imlec(i); const h = c.h[i - 1]; liste.querySelectorAll('button').forEach(b => b.toggleAttribute('aria-current', +b.dataset.i === i)); const s = liste.querySelector('[aria-current]'); if (s) liste.scrollLeft = s.offsetLeft - liste.clientWidth / 2;
    if (!h) { soz1.textContent = 'Başlangıç.'; return; } const m = konumlar[i - 1].bul(h.y); tahta.isaret('son', nereden(m), nereye(m)); const kim = h.r === r.ben ? 'Sen' : 'Rakip', no = Math.floor((i - 1) / 2) + 1;
    if (h.tema) { const b = konumlar[i - 1].bul(h.iyi); tahta.oklar([[nereden(b), nereye(b)]], 'mavi'); } soz1.textContent = `${no}. ${kim}: ${h.soz}. ${NOT[h.not]}.${h.tema ? ` ${h.metin} Doğrusu: ${h.iyiSoz}.` : ''}`; };
  const gez = e('div.sira.gez'), gezTus = () => gez.replaceChildren(dugme('Başa', () => git2(0)), dugme('Geri', () => git2(i - 1)), dugme('İleri', () => git2(i + 1)), dugme('Sona', () => git2(n)), dugme('Hamle dene', dene));
  // Deneme: bu konumdan başka hamleler oynanır, oyunun kaydı değişmez
  const dene = async () => { const nn = nesil; liste.inert = true; const s = await incele({ tahta, islem: gez, soyle: x => { soz1.textContent = x; }, hamleler: r.hamleler, ben: r.ben, yer: i, acik: true, bil: j => ({ puan: j % 2 ? -r.puan[j] : r.puan[j], iyi: r.iyi[j] }), don: 'Bitir', ustun: p => ustun.kur(p), gor: yiginlar, canli: () => nesil === nn }); if (!s) return; liste.inert = false; gezTus(); git2(s.yer); }; gezTus();
  const evre = ([ad, v]) => e('div.evre', {}, e('span', {}, ad), e('b', {}, v === null ? 'yok' : v)), enKotu = [...c.donum].sort((a, b) => b.kayip - a.kayip)[0], od = enKotu && konuDersi(enKotu.tema), cikis = defterdenCikis(r.hamleler, r.ben, kayit.acilis);
  koy('rapor', e('header.bas', {}, e('h1', {}, 'Maç raporu'), dugme(donus, devam, 'ana')),
    e('p.soluk', {}, `${tarih(r.t)}, ${r.yer}. Rakip: ${r.rakip} (${r.rakipPuan}). ${NEDEN[r.neden] || ''}. ${c.acilis ? 'Açılış: ' + c.acilis + '.' : ''}`),
    e('section.karne', {}, e('div.not', { 'aria-label': `İsabet yüzde ${c.isabet}` }, e('svg', { viewBox: '0 0 100 100', 'aria-hidden': 'true' }, e('path', { d: 'M52 7C22 5 5 26 7 53C9 80 30 95 55 92C82 89 95 68 92 44C89 20 66 4 38 10' })), e('b', {}, c.isabet ?? '–')), e('div', {}, e('p', {}, e('b', {}, r.sonuc === 1 ? 'Kazandın' : r.sonuc ? 'Berabere' : 'Kaybettin'), c.isabet === null || c.rakipIsabet === null ? '.' : `. İsabetin ${c.isabet}, rakibinki ${c.rakipIsabet}.`), e('p', {}, c.tahmin === null ? 'Seviye ölçmek için bu oyun kısaydı.' : c.tahmin >= TAVAN ? `Bu oyundaki elin ${TAVAN} ve üstü. Daha yukarısını tek oyundan ölçemem.` : `Bu oyundaki elin yaklaşık ${c.tahmin}. Tek oyun yanıltır, birkaç yüz puan oynar.`), r.fark !== 0 && e('p', {}, `Elon ${r.fark > 0 ? '+' : ''}${r.fark}.`))),
    kayit.kus ? konusan(yuz('bos'), biri(KUS_SOZ.rapor)) : ece(hukum(c, r), c.isabet >= 75 ? 'gulen' : c.isabet >= 50 ? 'imali' : 'bikkin'), ek && e('section', {}, ek),
    e('section', {}, e('h2', {}, 'Oyunun akışı'), g.kutu, onun.kutu, e('div.masa.cubuklu', {}, ustun.kutu, kutu), benim.kutu, ustun.yazi, soz1, dinle(() => soz1.textContent), gez, liste),
    e('section', {}, e('h2', {}, 'Dönüm noktaları'), c.donum.length ? c.donum.map(d => e('div.donum', {}, e('p', {}, e('b', {}, `${Math.floor(d.i / 2) + 1}. ${d.soz}`), ` ${d.metin} `, e('span.dogru', {}, `Doğrusu: ${d.iyiSoz}`)), dugme('Tahtada gör', () => { if (liste.inert) return; git2(d.i + 1); kutu.scrollIntoView({ block: 'center' }); }))) : e('p', {}, 'Büyük bir kırılma yok. Bunu söylemek bana da garip geldi.')),
    e('section', {}, e('h2', {}, 'Ayrıntı'), e('div.evreler', {}, [['Açılış', c.evreler.acilis], ['Ortaoyun', c.evreler.orta], ['Oyunsonu', c.evreler.son]].map(evre)), e('div.sayim', {}, Object.entries(NOT).map(([a, ad]) => e('span.' + a, {}, `${ad}: ${c.sayim[a]}`))), e('p.soluk', {}, 'İsabet ve oyun içi seviye tahmindir. Elo yalnız puanlı oyun ve turnuva sonuçlarıyla değişir. Resmî puan yerine geçmez.')),
    cikis && e('section', {}, e('h2', {}, 'Açılış defterin'), e('div.satir', {}, e('p', {}, cikisSoz(cikis)), dugme(cikis.kim === 'sen' ? 'Tahtada gör' : 'Defteri aç', () => { if (cikis.kim !== 'sen') return git('acilis'); if (liste.inert) return; git2(cikis.i); tahta.oklar([[nereden(cikis.h), nereye(cikis.h)]], 'mavi'); kutu.scrollIntoView({ block: 'center' }); }))),
    od && e('section', {}, e('h2', {}, 'Ödev'), e('div.satir', {}, e('p', {}, `${TEMA[enKotu.tema]} için: ${od.ad}, ${od.kunye}.`), dugme('Derse git', () => dersAc(od.id)))), e('div.sira', {}, dugme(donus, devam, 'ana'))); git2(i);
}

// Turnuva
function turnuvaEkrani() {
  const t = kayit.turnuva; if (t) return t.bitti ? torenEkrani(t) : turEkrani(t);
  koy('turnuva', e('header.bas', {}, e('h1', {}, 'Turnuvalar')), eceDer('turOnce'),
    KADEME.map((ad, k) => { const acik = kademeAcik(k, kayit.puan, kayit.dereceler), b = BASAMAK[k]; return e('section' + (acik ? '' : '.kilitli'), {}, e('h2', {}, ad), !acik && e('p.soluk', {}, `Açılması için ${KADEME[k - 1]} kademesinde ilk ikiye girmen ve puanının en az ${b.taban} olması gerek.`), acik && TURNUVALAR.filter(x => x.kademe === k).map(x => e('div.satir', {}, e('div', {}, e('b', {}, x.ad), e('p.soluk', {}, `${x.yer}. ${tempoYaz(x.tempo)}. ${x.n - 1} tur. ${giderToplam(x) ? 'Gider ' + tl(giderToplam(x)) : 'Kayıt bedava'}, birincilik ${tl(x.odul[0])}.`)), dugme('İncele', () => kaydol(x))))); }),
    e('p.soluk', {}, 'Yerler gerçek, turnuvalar ve oyuncular kurgu. Rakiplerin hepsi bilgisayar. Üst kademeler gerçekten yüksek Elo ister. Gerçek dünya şampiyonları 2.700 puanın üstündedir.'));
}
async function kaydol(x) {
  const g = giderToplam(x), yeter = kayit.para >= g; const c = await pencere({ baslik: x.ad, ic: [e('p', {}, `${x.yer}. ${tempoYaz(x.tempo)}.`), ...x.bilgi.map(b => e('p.bilgi', {}, b)), dinle(x.bilgi.join(' ')) || '', e('table', {}, e('tbody', {}, [['Kayıt', x.gider.kayit], ['Yol', x.gider.yol], ['Konaklama', x.gider.yatak], ['Toplam', g]].map(([a, m]) => e('tr', {}, e('th', { scope: 'row' }, a), e('td', {}, tl(m)))))), e('p', {}, `Ödüller: ${x.odul.map(tl).join(', ')}.`), !yeter && e('p.uyari', {}, S('parasiz'))], dugmeler: [['Kapat', false], ['Ece beni yazdırsın', true, true, !yeter]] });
  if (!c) return; para(-g, x.ad + ' gideri'); kayit.turnuva = { ...baslat(x.id, kayit.puan, Math.random, ezeli(arsiv)?.r.id), dosya: false, cay: false }; sakla(); git('turnuva');
}
const cetvelCiz = t => e('table.cetvel', {}, e('thead', {}, e('tr', {}, ['', 'Oyuncu', 'Güç', 'Puan'].map(a => e('th', { scope: 'col' }, a)))), e('tbody', {}, cetvel(t).map((o, i) => e('tr' + (o.i ? '' : '.ben'), {}, e('td', {}, i + 1), e('td', {}, o.i ? rakip(o.id).ad : 'Sen'), e('td', {}, o.i ? o.puan : kayit.puan), e('td', {}, String(o.p).replace('.', ','))))));
function turEkrani(t) {
  const tr = turnuva(t.id), b = benimMac(t), r = rakip(b.rakip.id), dBedel = 40 * (tr.kademe + 1) ** 2, cBedel = 30 + 20 * tr.kademe, suruyor = kayit.mac?.tur === 'turnuva', gc = gecmisi(arsiv, r.ad);
  const al = (ad, bedel, is) => { if (kayit.para < bedel) return pencere({ baslik: 'Olmadı', ic: e('p', {}, S('parasiz')) }); const m = para(-bedel, ad); is(m); sakla(); turEkrani(t); };
  koy('turnuva', e('header.bas', {}, e('h1', {}, tr.ad)), e('p.soluk', {}, `${tr.yer}. ${tempoYaz(tr.tempo)}. Tur ${t.tur + 1} / ${t.turlar.length}.`),
    e('section.karsi', {}, e('div.portre', {}, yuz(r)), e('div', {}, e('h2', {}, r.ad), e('p', {}, r.kim), e('p.soluk', {}, `Gücü ${b.rakip.puan}. Sen ${b.beyaz ? 'beyazsın' : 'siyahsın'}.`), gc.son && e('p.soluk', {}, `Aranızda ${gc.l.length} oyun var: kazandığın ${gc.g}, kaybettiğin ${gc.k}${gc.b ? `, berabere ${gc.b}` : ''}.${gc.son.sonuc === 0 ? ' Son oyunu o aldı.' : ''}`), t.dosya && e('p.bilgi', {}, `Ece’nin dosyası: ${r.zaaf} Sevdiği açılış: ${r.sever.filter(a => a !== 'Çoban').join(', ')}.`))),
    e('div.sira', {}, dugme(suruyor ? 'Oyuna dön' : 'Masaya otur', async () => { if (!suruyor) { if (tr.id === 'reykjavik' && r.id === 'koray') await sahne('final'); yeniMac({ tur: 'turnuva', ben: b.beyaz ? 1 : -1, guc: b.rakip.puan, tempo: tr.tempo }); if (t.cay) { kayit.mac.sure[0] += tr.tempo === 'yildirim' ? 30000 : 120000; t.cay = false; } t.dosya = false; sakla(); } oyna(); }, 'ana'),
      !suruyor && !t.dosya && dugme(`Rakip dosyası · ${tl(dBedel)}`, () => al('Rakip dosyası', dBedel, m => { eceye(m); t.dosya = true; })), !suruyor && !t.cay && dugme(`Termos çay (${tr.tempo === 'yildirim' ? '+30 sn' : '+2 dk'}) · ${tl(cBedel)}`, () => al('Termos çay', cBedel, () => { t.cay = true; })), t.cay && e('span.soluk', {}, 'Çayın hazır.')),
    eceDer(gc.son?.sonuc === 0 ? 'hesap' : 'turOnce'), e('section', {}, e('h2', {}, 'Cetvel'), cetvelCiz(t)), e('section', {}, e('h2', {}, 'Buralar'), tr.bilgi.map(x => e('p.bilgi', {}, x)), dinle(tr.bilgi.join(' '))));
}
function torenEkrani(t) {
  const tr = turnuva(t.id), d = cetvel(t).findIndex(x => x.i === 0) + 1, odul = tr.odul[d - 1] || 0, pay = Math.round(odul * .1), fat = FATURA[tr.kademe];
  koy('turnuva', e('header.bas', {}, e('h1', {}, tr.ad)), e('div.damga', {}, `${d}. oldun`), eceDer(d === 1 ? 'sampiyon' : d < 4 && odul ? 'derece' : 'sonsuz'), e('section', {}, cetvelCiz(t), e('p', {}, `Turnuva performansın ${performans(t.oyuncular.slice(1).map(o => o.puan), cetvel(t).find(o => !o.i).p)}.`)),
    e('section', {}, e('h2', {}, 'Hesap'), e('table', {}, e('tbody', {}, [['Ödül', odul], ['Ece’nin payı', -pay], ['Evde biriken faturalar', -fat]].map(([a, m]) => e('tr', {}, e('th', { scope: 'row' }, a), e('td', {}, tl(m))))))),
    e('div.sira', {}, dugme('Eve dön', async () => { if (kayit.turnuva !== t) return; para(odul, tr.ad + ' ödülü'); eceye(para(-pay, 'Ece’nin payı')); para(-fat, 'Faturalar'); kayit.kupa.push({ id: t.id, derece: d, t: Date.now() }); kayit.dereceler[tr.kademe] = Math.max(kayit.dereceler[tr.kademe] || 0, d === 1 ? 2 : d === 2 ? 1 : 0); kayit.turnuva = null; sakla(); git('masa'); }, 'ana')));
}

// Dersler
function dersEkrani() {
  const acSec = kayit.acilis.b || kayit.acilis.e || kayit.acilis.d, osN = Object.keys(kayit.oyunsonu).length;
  koy('ders', e('header.bas', {}, e('h1', {}, 'Dersler')), eceDer('dersBasla'),
    e('section', {}, [['Günün beş sorusu', bugunBitti() ? `Bugünkü tamam. Taktik puanın ${kayit.gun.puan}.` : 'Gerçek oyunlardan taktikler. En çok düştüğün yerlerden daha sık gelir.', 'gunluk', bugunBitti() ? 'Sonuç' : 'Çöz'], ['Açılış defterin', acSec ? `${sirada(kayit.acilis).length || 'Bugün'} ${sirada(kayit.acilis).length ? 'yol tekrar bekliyor.' : 'tekrar yok.'}` : 'Beyaz ve siyah için birer açılış seç, yolları aklında tut.', 'acilis', 'Aç'], ['Oyunsonu odası', osN ? `${OYUNSONLARI.length} konumdan ${osN} tanesi tamam.` : 'Az taşla kazanmayı ve kurtulmayı çalış.', 'oyunsonu', 'Aç']].map(([ad, s, g, y]) => e('div.satir', {}, e('div', {}, e('b', {}, ad), e('p.soluk', {}, s)), dugme(y, () => git(g), '', { 'aria-label': `${y}: ${ad}` })))),
    e('section', {}, e('div.satir', {}, e('div', {}, e('b', {}, 'Taşlar nasıl yürür?'), e('p.soluk', {}, 'Rok, geçerken alma ve terfi de içinde. Bakmak ayıp değil.')), dugme('Bak', kurallarPenceresi))),
    e('section', {}, e('h2', {}, 'Eski oyunlar'), DERSLER.map(d => { const var_ = kayit.dersler.find(x => x.id === d.id), ac = var_ || !d.fiyat; return e('div.satir', {}, e('div', {}, e('b', {}, d.ad), var_?.bitti && e('span.tik', {}, ' tamam'), e('p.soluk', {}, `${d.kunye}. Konu: ${TEMA[d.tema].toLocaleLowerCase('tr')}.`)), dugme(ac ? 'Aç' : tl(d.fiyat), () => dersAc(d.id))); })));
}
async function dersAc(id) {
  const d = ders(id); let v = kayit.dersler.find(x => x.id === id);
  if (!v) { if (d.fiyat) { if (kayit.para < d.fiyat) return pencere({ baslik: d.ad, ic: e('p', {}, S('parasiz')) }); if (!await pencere({ baslik: d.ad, ic: e('p', {}, `Ders ücreti ${tl(d.fiyat)}. Ece’nin kayıt parasına gider.`), dugmeler: [['Vazgeç', false], ['Öde', true, true]] })) return; eceye(para(-d.fiyat, 'Ders: ' + d.ad)); } v = { id, bitti: false }; kayit.dersler.push(v); sakla(); }
  const k = new Konum(), kutu = e('div#tahta', { role: 'group', 'aria-label': 'Ders tahtası' }); kutu.dataset.tahta = kayit.tahta; const tahta = new Tahta(kutu); tahta.takim = kayit.takim; d.hamleler.slice(0, d.bas).forEach(y => k.oyna(k.bul(y)));
  const p = e('div.portre'), b = e('p.balon', { 'aria-live': 'polite' }), islem = e('div.islem'), hamle = e('p.soluk'); const soylenen = [], goster = x => { p.replaceChildren(eceYuz(x.f)); b.textContent = x.s; hamle.textContent = x.h; seslendir(x.s); }, de = (s, f = 'ciddi') => { const x = { s, f, h: hamle.textContent, fen: k.fen(), son: k.gecmis.at(-1)?.h }; soylenen.push(x); goster(x); };
  const n = koy('ders', e('header.bas', {}, e('h1', {}, d.ad), dugme('Derslere dön', () => git('ders'))), e('p.soluk', {}, d.kunye), e('div.ece', {}, p, e('div.balonkutu', {}, b, dinle(() => b.textContent))), e('div.masa', {}, kutu), hamle, islem); tahta.kur(k, d.taraf < 0);
  const dur = () => nesil !== n, sor = l => new Promise(r => islem.replaceChildren(...l.map(([y, x, s = '', kapali]) => dugme(y, () => r(x), s, { disabled: kapali }))));
  // Geri: önceki sözler, söylendikleri andaki tahtayla
  const dizil = (x, h) => { tahta.kur(x, d.taraf < 0); if (h !== undefined) tahta.isaret('son', nereden(h), nereye(h)); };
  const incele = async () => { let j = soylenen.length - 2; while (j < soylenen.length - 1) { goster(soylenen[j]); dizil(new Konum(soylenen[j].fen), soylenen[j].son); j += await sor([['Geri', -1, '', !j], ['İleri', 1, 'ana']]); } goster(soylenen.at(-1)); dizil(k, k.gecmis.at(-1)?.h); };
  const bas = async ([y, x]) => { for (;;) { const c = await sor([...(soylenen.length > 1 ? [['Geri', 'geri']] : []), [y, x, 'ana']]); if (c !== 'geri') return c; await incele(); } };
  de(d.giris, 'imali'); await bas(['Başla', 1]);
  for (let i = d.bas; i < d.hamleler.length; i++) {
    if (dur()) return; const q = d.soru.find(x => x.i === i);
    if (q) {
      de(q.soru); let deneme = 0; for (;;) {
        const iptal = new AbortController(); let istek = ''; islem.replaceChildren(dugme('Geri', () => { istek = 'geri'; iptal.abort(); }), dugme('İpucu', () => de(q.ipucu, 'imali')), ...(deneme > 1 ? [dugme('Göster', () => { istek = 'goster'; iptal.abort(); })] : [])); const h = await tahta.iste({ sinyal: iptal.signal }); if (dur()) return;
        if (istek === 'geri') await incele(); if (h === null && istek !== 'goster') continue; const y = h && yaz(h);
        if (h === null || y === q.h || q.baska.includes(y)) { const o = h ?? k.bul(q.h); await tahta.oyna(o); if (dur()) return; de((h ? S('dersDogru') + ' ' : '') + q.acik, h ? 'gulen' : 'ciddi'); if (yaz(o) !== d.hamleler[i]) { await bas([d.id === 'coban' ? 'O gün ne oldu?' : 'Asıl hamleyi gör', 1]); if (dur()) return; tahta.geri(); await bekle(300); await tahta.oyna(k.bul(d.hamleler[i])); await bekle(500); } else await bas(['Devam', 1]); break; }
        deneme++; de(S('dersYanlis'), 'bikkin');
      }
    } else { islem.replaceChildren(); const h = k.bul(d.hamleler[i]); hamle.textContent = `${k.no}. ${k.soyle(h)}`; await tahta.oyna(h); await bekle(420); if (d.not[i]) { de(d.not[i]); await bas(['Devam', 1]); } }
  }
  if (dur()) return; v.bitti = true; sakla(); de(d.son, 'gulen'); await bas(['Bitir', 1]); if (!dur()) git('ders');
}
function kurallarPenceresi() {
  const l = [[1, 'Piyon', 'İleri bir kare yürür, ilk hamlesinde iki kare de gidebilir. Çapraz alır. Son sıraya varınca istediğin taşa dönüşür, hemen hemen her zaman vezire.'], [2, 'At', 'İki düz bir yan. Başka taşların üstünden atlayan tek taş.'], [3, 'Fil', 'Çapraz, istediği kadar. Doğduğu rengi hiç terk etmez.'], [4, 'Kale', 'Düz, istediği kadar.'], [5, 'Vezir', 'Kale ve fil bir arada. Kaybedersen ses çıkarmam, not alırım.'], [6, 'Şah', 'Her yöne tek kare. Tehdit altındaki kareye giremez.']];
  pencere({ baslik: 'Taşlar', sinif: 'genis', ic: [l.map(([t, a, s]) => e('div.tasSatir', {}, e('div.tas.beyaz', {}, tasCiz(t, kayit.takim)), e('p', {}, e('b', {}, a + '. '), s))), [['Rok', 'Şah iki kare kaleye doğru gider, kale öbür yanına atlar. İkisi de hiç oynamamış, araları boş olmalı. Şah tehdit altındaki kareden geçemez. Şahı iki kare sürükler gibi seç, yeter.'], ['Geçerken alma', 'Rakip piyon iki kare atlayıp seninkinin yanına gelirse, hemen o hamlede bir kare gitmiş gibi alabilirsin.'], ['Şah, mat, pat', 'Şah: şahın tehdit altında, kurtarmak zorundasın. Mat: kurtaramıyorsun, bitti. Pat: tehdit yok ama oynayacak hamlen de yok, berabere.'], ['Taşların değeri', 'Piyon 1, at 3, fil 3, kale 5, vezir 9. Şahın fiyatı yok.']].map(([a, s]) => e('p', {}, e('b', {}, a + '. '), s))] });
}

// Defter
const sonucAdi = r => r.sonuc === 1 ? 'Kazandın' : r.sonuc ? 'Berabere' : 'Kaybettin';
const arsivSatir = (r, don) => e('div.satir', {}, e('p', {}, e('b', {}, sonucAdi(r)), `, ${r.rakip} (${r.rakipPuan}). `, e('span.soluk', {}, `${r.yer}, ${tarih(r.t)}, ${Math.ceil(r.hamleler.length / 2)} hamle. ${r.puan.length ? r.isabet === null ? '' : `İsabet ${r.isabet}.` : 'İncelenmedi.'}`)), dugme('Aç', () => raporAc(r, don, 'Geri dön'), '', { 'aria-label': `Aç: ${r.rakip}, ${tarih(r.t)}` }));
// Arşiv: bitmiş bütün oyunlar. Rapordan dönünce süzgeç ve yer korunur.
const TUR_SUZ = { hepsi: ['Bütün oyunlar', () => true], turnuva: ['Turnuva', r => !['Puanlı oyun', 'Seviye oyunu', 'Ece ile çalışma'].includes(r.yer)], puanli: ['Puanlı oyun', r => r.yer === 'Puanlı oyun'], ece: ['Ece ile', r => ['Seviye oyunu', 'Ece ile çalışma'].includes(r.yer)] };
const SONUC_SUZ = { hepsi: ['Her sonuç', () => true], kazandi: ['Kazandıkların', r => r.sonuc === 1], berabere: ['Berabere', r => r.sonuc === .5], kaybetti: ['Kaybettiklerin', r => r.sonuc === 0] };
let suz = { tur: 'hepsi', sonuc: 'hepsi', adet: 20, y: 0 };
function arsivEkrani(bastan) {
  if (bastan === true) suz = { tur: 'hepsi', sonuc: 'hepsi', adet: 20, y: 0 }; const kutu = e('div'), sayi = e('p.soluk', { 'aria-live': 'polite' });
  const ciz = () => { const l = arsiv.filter(r => TUR_SUZ[suz.tur][1](r) && SONUC_SUZ[suz.sonuc][1](r)).reverse(); sayi.textContent = l.length ? `${l.length} oyun, en yenisi üstte.` : 'Bu süzgece uyan oyun yok.'; kutu.replaceChildren(...l.slice(0, suz.adet).map(r => arsivSatir(r, () => arsivEkrani())), ...(l.length > suz.adet ? [e('div.sira', {}, dugme('Daha eskiler', () => { suz.adet += 20; ciz(); }))] : [])); for (const b of kutu.querySelectorAll('.satir button')) b.addEventListener('click', () => { suz.y = scrollY; }, { capture: true }); };
  const sec = (ad, a, S) => e('label', {}, e('span', {}, ad), e('select', { onchange: ev => { suz[a] = ev.target.value; suz.adet = 20; ciz(); } }, Object.entries(S).map(([v, [y]]) => e('option', { value: v, selected: suz[a] === v }, y))));
  koy('defter', e('header.bas', {}, e('h1', {}, 'Arşiv'), dugme('Deftere dön', () => git('defter'))), e('section', {}, e('div.suzgec', {}, sec('Tür', 'tur', TUR_SUZ), sec('Sonuç', 'sonuc', SONUC_SUZ)), sayi, kutu)); ciz(); if (bastan !== true) scrollTo(0, suz.y);
}
function defterEkrani() {
  const z = enCok().slice(0, 6), en = z[0]?.[1] || 1, coz = kayit.hatalar.filter(x => !x.cozuldu).length;
  koy('defter', e('header.bas', {}, e('h1', {}, 'Defter')),
    e('section', {}, e('h2', {}, 'Oyun arşivi'), arsiv.length ? [e('p.soluk', {}, `${arsiv.length} oyunun burada. Hepsini hamle hamle, incelemesiyle açabilirsin.`), arsiv.slice(-3).reverse().map(r => arsivSatir(r, () => git('defter'))), e('div.sira', {}, dugme('Bütün arşiv', () => arsivEkrani(true)))] : e('p.soluk', {}, `Bitirdiğin her oyun burada birikir, son ${ARSIV_SINIR} oyun saklanır.`)),
    (arsiv.length > 0 || kayit.gun.log.length > 0) && e('section', {}, e('div.satir', {}, e('div', {}, e('b', {}, 'Haftalık karne'), e('p.soluk', {}, 'Her pazar yenisi çıkar. Eski haftalara da bakabilirsin.')), dugme('Aç', () => git('karne'), '', { 'aria-label': 'Haftalık karneyi aç' }))),
    e('section', {}, e('h2', {}, 'Hata defteri'), kayit.hatalar.length ? e('div.satir', {}, e('p', {}, coz ? `Kendi oyunlarından ${coz} konum seni bekliyor. Bu sefer doğrusunu bul.` : 'Hepsini düzelttin. Yeni hata getir.'), coz > 0 && dugme('Çöz', hataCoz, 'ana')) : e('p.soluk', {}, 'Boş. Oynadıkça dolar.')),
    e('section', {}, e('h2', {}, 'En çok düştüğün yerler'), z.length ? e('ul.cubuklar', {}, z.map(([a, n]) => e('li', { title: `${TEMA[a]}: ${n} kez` }, e('span', {}, TEMA[a]), e('svg', { viewBox: '0 0 100 6', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, e('rect.dolu', { x: 0, y: 0, width: n / en * 100, height: 6 })), e('b', {}, n)))) : e('p.soluk', {}, 'Henüz sayacak kadar oyun yok.')),
    kayit.dolap.length > 0 && e('section', {}, e('h2', {}, 'Tişört dolabı'), e('div.dolap', {}, kayit.dolap.map(t => e('div', {}, tisort(t.no), e('small', {}, `${t.hedef} hedefi tamam`))))),
    e('section', {}, e('h2', {}, 'Dereceler'), kayit.kupa.length ? [...kayit.kupa].reverse().slice(0, 12).map(k => e('p', {}, `${turnuva(k.id).ad}: ${k.derece}. `, e('span.soluk', {}, tarih(k.t)))) : e('p.soluk', {}, 'Raf hazır, kupa bekliyor.')),
    e('section', {}, e('h2', {}, 'Para defteri'), kayit.defter.length ? e('table', {}, e('tbody', {}, [...kayit.defter].reverse().slice(0, 20).map(x => e('tr', {}, e('th', { scope: 'row' }, x.a), e('td', {}, (x.m > 0 ? '+' : '') + tl(x.m)))))) : e('p.soluk', {}, 'Hareket yok.')));
}
async function hataCoz() {
  const x = kayit.hatalar.find(h => !h.cozuldu); if (!x) return git('defter'); const k = new Konum(x.fen), kutu = e('div#tahta', { role: 'group', 'aria-label': 'Hata tahtası' }); kutu.dataset.tahta = kayit.tahta; const tahta = new Tahta(kutu); tahta.takim = kayit.takim;
  const p = e('div.portre'), b = e('p.balon', { 'aria-live': 'polite' }), islem = e('div.islem'); const de = (s, f = 'ciddi') => { p.replaceChildren(eceYuz(f)); b.textContent = s; };
  const eski = k.bul(x.oynanan), iyi = k.bul(x.iyi); if (!eski || !iyi) { x.cozuldu = 1; sakla(); return hataCoz(); }
  const n = koy('defter', e('header.bas', {}, e('h1', {}, 'Hata defteri'), dugme('Deftere dön', () => git('defter'))), e('div.ece', {}, p, e('div.balonkutu', {}, b, dinle(() => b.textContent))), e('div.masa', {}, kutu), islem); tahta.kur(k, k.sira < 0);
  tahta.oklar([[nereden(eski), nereye(eski)]]); de(`Burada ${k.soyle(eski)} oynamıştın. ${x.metin} Sıra yine sende.`, 'imali'); const once = tart(x.fen, [], { dugum: 40000 }); let deneme = 0;
  for (;;) {
    const iptal = new AbortController(); let istek = ''; islem.replaceChildren(dugme('Göster', () => { istek = 'goster'; iptal.abort(); }), dugme('Sonra', () => { kayit.hatalar.push(kayit.hatalar.splice(kayit.hatalar.indexOf(x), 1)[0]); sakla(); hataCoz(); }));
    const h = await tahta.iste({ sinyal: iptal.signal }); if (nesil !== n) return; if (h === null && istek !== 'goster') continue;
    if (h === null) { tahta.oklar([[nereden(iyi), nereye(iyi)]], 'mavi'); de(`Doğrusu ${k.soyle(iyi)}. Bunu silmiyorum, yine soracağım.`, 'bikkin'); kayit.hatalar.push(kayit.hatalar.splice(kayit.hatalar.indexOf(x), 1)[0]); sakla(); }
    else { const y = yaz(h); await tahta.oyna(h); const o = await once, s = y === x.iyi ? null : await tart(x.fen, [y], { dugum: 40000 }); if (nesil !== n) return; const ok = !s || y !== x.oynanan && kayipYuzde(o.puan, -s.puan) < 4;
      if (!ok) { deneme++; await bekle(350); tahta.geri(); de(S('defterYanlis') + (deneme > 1 ? ` Oynayacak taş: ${tasAdi(k.t[nereden(iyi)])}.` : ''), 'bikkin'); continue; }
      x.cozuldu = 1; sakla(); de(S('defterDogru'), 'gulen'); }
    islem.replaceChildren(kayit.hatalar.some(q => !q.cozuldu) ? dugme('Sıradaki', hataCoz, 'ana') : dugme('Deftere dön', () => git('defter'), 'ana')); return;
  }
}

// Dükkân
function dukkanEkrani() {
  const tus = (id, x) => { const sahip = kayit.esya.includes(id); if (!sahip) return dugme(tl(x.fiyat), async () => { if (kayit.para < x.fiyat) return pencere({ baslik: x.ad, ic: e('p', {}, S('parasiz')) }); if (!await pencere({ baslik: x.ad, ic: e('p', {}, `${tl(x.fiyat)} ödenecek.`), dugmeler: [['Vazgeç', false], ['Al', true, true]] })) return; para(-x.fiyat, x.ad); kayit.esya.push(id); if (x.tur !== 'hediye') kayit[x.tur] = id; sakla(); dukkanEkrani(); await pencere({ baslik: x.ad, ic: eceDer(x.tur === 'hediye' ? 'hediye' : 'satin') }); }); if (x.tur === 'hediye') return e('span.soluk', {}, 'Ece’de'); const k = kayit[x.tur] === id; return dugme(k ? 'Kaldır' : 'Kullan', () => { kayit[x.tur] = k ? '' : id; sakla(); dukkanEkrani(); }); };
  const kisim = (ad, tur) => e('section', {}, e('h2', {}, ad), Object.entries(ESYA).filter(([, x]) => x.tur === tur).map(([id, x]) => e('div.satir', {}, tur === 'tahta' && e('div.ornek', { 'data-tahta': id }, e('i'), e('i'), e('i'), e('i')), tur === 'takim' && e('div.tas.beyaz.ornekTas', {}, tasCiz(2, id)), e('div', {}, e('b', {}, x.ad), e('p.soluk', {}, x.soz)), tus(id, x))));
  koy('dukkan', e('header.bas', {}, e('h1', {}, 'Dükkân')), e('p.soluk', {}, 'Oyun parasıyla alınır, gerçek ödeme yoktur. Buradakiler oyununu güçlendirmez. Ders, rakip dosyası ve termos çay başka: onlar işe yarar.'), kisim('Tahtalar', 'tahta'), kisim('Taş takımları', 'takim'), kisim('Hediyeler', 'hediye'));
}

// Ayarlar ve yedek
function tema() { const g = kayit.ayar.gece; if (g === 'oto') delete document.documentElement.dataset.gece; else document.documentElement.dataset.gece = g; }
const SES_ORNEK = 'Ekranda dünya sıralamasında bir büyükusta var. Lisede yan sıranda otururdu.';
async function ayarlar() {
  const a = kayit.ayar, kutu = (ad, y, not, kapali) => e('label.ayar', {}, e('input', { type: 'checkbox', checked: a[ad], disabled: kapali, onchange: ev => { a[ad] = ev.target.checked; sakla(); } }), e('span', {}, y, not && e('small', {}, not))), ses = turkceSes();
  const dosya = yedekSec(null, 'Şu an açık olan oyunun yerine geçer.');
  const c = await pencere({ baslik: 'Ayarlar', ic: [kutu('ses', 'Taş sesi'), kutu('yas', 'Yaş şakaları', 'Kapatırsan Ece başka konu bulur.'), kutu('konus', 'Metinler kendiliğinden okunsun', ses?.localService ? 'Kapalıyken “Dinle” düğmesiyle tek tek dinlersin.' : 'Cihazda Türkçe ses yüklü olmadığı için yalnız Ece konuşur.'),
    sesler().length > 0 && e('label.ayar', {}, e('span', {}, 'Öteki sesler', e('small', {}, 'Rakipler ve anlatım')), e('select', { onchange: ev => { a.okuyan = ev.target.value; sakla(); seslendir(SES_ORNEK, { zorla: true }); } }, sesler().map(v => e('option', { value: v.voiceURI, selected: v === ses }, v.name.replace(/^(Microsoft|Google) /, '$1 ').slice(0, 34) + (v.localService ? '' : ' (internetten)'))))),
    e('label.ayar', {}, e('span', {}, 'Görünüm'), e('select', { onchange: ev => { a.gece = ev.target.value; sakla(); tema(); } }, [['oto', 'Telefona göre'], ['acik', 'Defter'], ['koyu', 'Kara tahta']].map(([v, y]) => e('option', { value: v, selected: a.gece === v }, y)))),
    e('p.soluk', {}, 'İlerlemen yalnız bu cihazda durur, hiçbir yere gönderilmez. Tarayıcı verisini silersen gider; arada yedek al.'), e('div.sira', {}, dugme('Yedek al', () => { const u = URL.createObjectURL(new Blob([JSON.stringify(yedek())], { type: 'application/json' })), l = e('a', { href: u, download: 'cekirge-yedek.json' }); l.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); }), dugme('Yedekten dön', () => dosya.click()), dosya), ], dugmeler: [['Bu oyunu sil', 'sil'], ['Tamam', true, true]] });
  if (c === 'sil' && await silSor(kayit)) { oyunSil(oyunlar().find(x => x.secili).no); kapak(); }
}

// Açılış: kaldığın yer, yeni oyun, diğer oyunlar
const neredeydi = k => { const m = k.mac, t = k.turnuva; if (m) return `Yarım oyunun var: ${m.tur === 'seviye' ? 'seviye oyunu' : m.tur === 'ece' ? 'Ece ile çalışma' : m.tur === 'serbest' ? `${rakip(m.rakip).ad} ile puanlı oyun` : `${turnuva(t.id).ad}, ${benimMac(t).rakip.id && rakip(benimMac(t).rakip.id).ad}`}, ${Math.floor(m.hamleler.length / 2) + 1}. hamle.`; if (t && !t.bitti) return `${turnuva(t.id).ad}, ${t.tur + 1}. tur seni bekliyor.`; return `${k.macSayisi} puanlı oyun oynadın.`; };
const oyunAdi = k => k.basladi ? `Elo ${k.puan}` : 'Elo ölçülmedi', sonGun = k => k.son ? ` Son oynama: ${tarih(k.son)}.` : '';
function devamEt() { if (kayit.mac) return oyna(); if (!kayit.basladi) return kapak(); git(kayit.turnuva && !kayit.turnuva.bitti ? 'turnuva' : 'masa'); }
function kapak() {
  sonOyun(); tema(); const l = oyunlar(), diger = l.filter(x => !x.secili && dolu(x.k)), bosYer = l.find(x => !dolu(x.k)), dosya = bosYer && yedekSec(() => oyunlar().find(x => !dolu(x.k)).no);
  const ust = [e('div.portre', {}, eceYuz('imali')), e('h1', {}, 'Çekirge')], yedekten2 = dosya && [dugme('Yedekten dön', () => dosya.click(), 'ince'), dosya];
  if (!dolu(kayit)) return koy('giris', e('div.kapak', {}, ust, e('p', {}, 'Kırk yaşında satranca başlıyorsun. Hocan on dokuz yaşında ve haklı olmaya alışık.'), dugme('Başla', ilkSahne, 'ana'), e('p.soluk', {}, 'Hesap istemez, internetsiz çalışır, veriler cihazında kalır.'), yedekten2));
  koy('giris', e('div.kapak', {}, ust, dugme('Kaldığın yerden devam et', devamEt, 'ana'), e('p.soluk', {}, `${oyunAdi(kayit)}. ${neredeydi(kayit)}`), dugme('Yeni oyun aç', yeniOyunAc), e('p.soluk', {}, 'Tanışmadan ve seviye oyunundan başlar. Şimdiki oyunun durur.')),
    diger.length > 0 && e('section', {}, e('h2', {}, 'Diğer oyunların'), diger.map(({ no, k }) => e('div.satir', {}, e('div', {}, e('b', {}, oyunAdi(k)), e('p.soluk', {}, neredeydi(k) + sonGun(k))), dugme('Aç', () => { oyunAc(no); tema(); devamEt(); }), dugme('Sil', async () => { if (await silSor(k)) { oyunSil(no); kapak(); } }, 'ince')))),
    yedekten2 && e('div.sira', {}, yedekten2));
}
const silSor = k => pencere({ baslik: 'Bu oyun silinsin mi?', ic: e('p', {}, `${oyunAdi(k)}. Puanı, parası, raporları ve ilerlemesi gider. Geri alınamaz.`), dugmeler: [['Vazgeç', false, true], ['Sil', true]] });
async function yeniOyunAc() {
  const l = oyunlar(); let n = l.find(x => !dolu(x.k))?.no;
  if (!n) { const s = [...l].sort((a, b) => a.k.son - b.k.son); n = s[0].no; if (!await pencere({ baslik: 'Üç oyunun da dolu', ic: [e('p', {}, 'Yeni oyun birinin yerine geçecek. Seçtiğin silinir, geri alınamaz.'), e('fieldset', {}, e('legend', {}, 'Hangisi silinsin?'), s.map(({ no, k }, i) => e('label', {}, e('input', { type: 'radio', name: 'yer', checked: !i, onchange: () => { n = no; } }), ` ${oyunAdi(k)}, ${k.macSayisi} puanlı oyun.${sonGun(k)}`)))], dugmeler: [['Vazgeç', false, true], ['Sil ve yeni oyun aç', true]] })) return; }
  yeniOyun(n); await ilkSahne();
}
async function ilkSahne() { koy('giris'); await sahne('giris'); seviyeSor(); }
// Yedek dosyası seçici: yer() yedeğin yazılacağı oyunu verir
function yedekSec(yer, soru) {
  return e('input', { type: 'file', accept: 'application/json,.json', hidden: true, onchange: async ev => { const f = ev.target.files[0]; ev.target.value = ''; if (!f) return; let v = null; if (f.size < 4e6) try { v = JSON.parse(await f.text()); } catch { /* geçersiz dosya */ } document.querySelector('dialog')?.close(); if (soru && !await pencere({ baslik: 'Yedek yüklensin mi?', ic: e('p', {}, soru), dugmeler: [['Vazgeç', false, true], ['Yükle', true]] })) return; const ok = yedekten(v, yer?.()); tema(); if (ok) git('masa'); else pencere({ baslik: 'Yüklenmedi', ic: e('p', {}, 'Bu dosya Çekirge yedeği değil ya da bozuk.') }); } });
}
function seviyeSor() {
  koy('giris', ece('Önce dürüst ol. Ne kadar biliyorsun? Abartırsan ilk on hamlede anlarım.', 'imali'), e('section', {}, [['Taşların nasıl yürüdüğünü yeni öğrendim', 350], ['Eş dostla oynarım, plan yapmam', 650], ['Düzenli oynarım, birkaç açılış bilirim', 1000], ['Kulüpte ya da turnuvada oynadım', 1350]].map(([y, g]) => dugme(y, () => { yeniMac({ tur: 'seviye', ben: 1, guc: g }); oyna(); }, 'secenek')), e('div.sira', {}, dugme('Geri', kapak), dugme('Taşlar nasıl yürür?', kurallarPenceresi))));
}
oku(); tema(); setTimeout(isit, 1500); globalThis.speechSynthesis?.getVoices(); kapak();
if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(r => setTimeout(() => r.active?.postMessage('sesler'), 4000)).catch(() => {});
