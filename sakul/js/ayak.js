/* Karbon, su ve sürdürülebilirlik verisi: her projede zorunlu bölüm.
   Y yılının verisi ertesi yıl (Y+1) 1 Nisan'da istenir, süreç 31 Ekim'de kapanır.
   Emisyon faktörü bilerek boştur: merkez ekibin kullandığı faktör girilir, uygulama değer uydurmaz. */
'use strict';
const AYAK = [
  ['Doğrudan yakıt ve gaz (Kapsam 1)', [['mot_is', 'Motorin, iş makineleri', 'L', 1], ['mot_jen', 'Motorin, jeneratör', 'L', 1], ['yakit_arac', 'Araç yakıtı', 'L', 1], ['dogalgaz', 'Doğal gaz', 'm³', 1], ['lpg', 'LPG ve tüp gaz', 'kg', 1], ['sogutucu', 'Klima gazı dolumu', 'kg', 1]]],
  ['Satın alınan enerji (Kapsam 2)', [['elektrik', 'Şebeke elektriği', 'kWh', 1], ['elek_yesil', 'Yenilenebilir kaynaklı elektrik', 'kWh', 1]]],
  ['Malzeme, nakliye ve atık (Kapsam 3)', [['beton', 'Hazır beton', 'm³', 1], ['donati', 'Donatı çeliği', 'ton', 1], ['celik', 'Yapı çeliği', 'ton', 1], ['nakliye', 'Malzeme nakliyesi', 'ton-km', 1], ['servis', 'Personel servisi', 'km', 1], ['ucak', 'İş seyahati, uçak', 'yolcu-km', 1], ['moloz', 'Moloz ve inşaat atığı', 'ton', 1], ['geri', 'Geri kazanıma giden atık', 'ton', 1], ['tehlikeli', 'Tehlikeli atık', 'kg', 1]]],
  ['Su ayak izi', [['su_seb', 'Şebeke suyu', 'm³', 1], ['su_kuyu', 'Kuyu suyu', 'm³', 1], ['su_tanker', 'Tanker suyu', 'm³', 1], ['su_geri', 'Geri kazanılan veya yağmur suyu', 'm³', 0], ['su_atik', 'Deşarj edilen atık su', 'm³', 1]]],
  ['Sosyal ve İSG', [['calisan', 'Çalışan sayısı (aylık ortalama)', 'kişi', 0, 'ort'], ['kadin', 'Kadın çalışan (aylık ortalama)', 'kişi', 0, 'ort'], ['saat', 'Çalışılan saat', 'adam-saat', 0], ['egitim', 'İSG eğitimi', 'adam-saat', 0], ['kaza', 'Kayıp günlü iş kazası', 'adet', 0], ['bagis', 'Bağış ve sosyal destek', '₺', 0]]]
];
const AYAK_KALEM = AYAK.flatMap(([g, l]) => l.map(([k, ad, birim, karbon, tur]) => ({ k, ad, birim, karbon: !!karbon, ort: tur === 'ort', grup: g })));
const AYAK_ADIM = [['talep', 'Merkezden veri talebi gelir', '04-01'], ['topla', 'Şantiye verileri tamamlanır', '05-31'], ['belge', 'Fatura, sayaç ve irsaliye kontrol edilir', '06-30'], ['gonder', 'Merkez teknik ekibe gönderilir', '07-15'], ['duzelt', 'Merkezin soruları yanıtlanır, düzeltmeler yapılır', '09-15'], ['kapat', 'Süreç kapanır', '10-31']];
const bosAyak = () => ({ ilk: +bugun().slice(0, 4), yillar: {}, ac: {} });
const bosKalem = () => ({ a: Array(12).fill(''), belge: '', yok: false, faktor: '' });
const ayakOku = (p, y, k) => ((p.ayak.yillar[y] || {}).v || {})[k] || bosKalem();
function ayakYaz(p, y, k) { const Y = p.ayak.yillar[y] = p.ayak.yillar[y] || { v: {}, adim: {} }; return Y.v[k] = Y.v[k] || bosKalem(); }
const adimOku = (p, y, [k, , md]) => Object.assign({ tarih: `${+y + 1}-${md}`, bitti: '' }, ((p.ayak.yillar[y] || {}).adim || {})[k]);
/* Projenin sürdüğü takvim yılları: bitiş yılı dâhil, çünkü son yılın verisi proje bittikten sonra istenir */
function ayakYillar(h) { const l = []; for (let y = +h.bas.slice(0, 4); y <= +h.bit.slice(0, 4) && l.length < 40; y++) l.push(y); return l; }
/* Ay: 'dis' projede yok, 'gelecek' henüz bitmedi, 'gerek' dolu olmalı */
function ayDurum(h, y, m, bg) { const ay = `${y}-${String(m + 1).padStart(2, '0')}`; return ay < h.bas.slice(0, 7) || ay > h.bit.slice(0, 7) ? 'dis' : ay >= bg.slice(0, 7) ? 'gelecek' : 'gerek'; }
function ayakDoluluk(p, h, y, bg) {
  let gerek = 0, dolu = 0; const eksik = new Set();
  for (const { k } of AYAK_KALEM) { const r = ayakOku(p, y, k); if (r.yok) continue; for (let m = 0; m < 12; m++) if (ayDurum(h, y, m, bg) === 'gerek') { gerek++; if (r.a[m] !== '') dolu++; else eksik.add(k); } }
  return { gerek, dolu, eksik: eksik.size, yuzde: gerek ? Math.floor(dolu / gerek * 100) : 100 };
}
function ayakToplam(p, y, kalem) { const l = ayakOku(p, y, kalem.k).a.filter(x => x !== ''); const t = l.reduce((a, b) => a + b, 0); return !l.length ? '' : kalem.ort ? t / l.length : t; }
/* tCO2e; yalnızca faktörü girilmiş kalemler. eksik = verisi olup faktörü olmayan kalem sayısı */
function ayakKarbon(p, y) { let t = 0, n = 0, eksik = 0; for (const K of AYAK_KALEM) { if (!K.karbon) continue; const r = ayakOku(p, y, K.k), s = ayakToplam(p, y, K); if (r.yok || s === '') continue; if (r.faktor === '') { if (s) eksik++; continue; } t += s * r.faktor / 1000; n++; } return { t, n, eksik }; }
function ayakUyari(p, h, bg) {
  const u = []; if (h.hata) return u;
  for (const y of ayakYillar(h)) {
    if (y < p.ayak.ilk) continue;
    const acik = AYAK_ADIM.map(a => [a, adimOku(p, y, a)]).filter(([, s]) => !s.bitti), gec = acik.filter(([, s]) => s.tarih < bg);
    if (adimOku(p, y, AYAK_ADIM[5]).bitti) continue;
    if (gec.length) u.push({ b: 'ayak', id: 'a' + y, yil: y, on: 0, ad: `${y} verisi`, metin: `${gec[0][0][1]}: ${trTarih(gec[0][1].tarih)} tarihi ${Motor.gunFark(gec[0][1].tarih, bg)} gün geçti${gec.length > 1 ? `, geciken ${gec.length} adım var` : ''}` });
    else if (acik.length && Motor.gunFark(bg, acik[0][1].tarih) <= 30) u.push({ b: 'ayak', id: 'a' + y, yil: y, on: 1, ad: `${y} verisi`, metin: `${acik[0][0][1]}: ${Motor.gunFark(bg, acik[0][1].tarih)} gün kaldı (${trTarih(acik[0][1].tarih)})` });
    const d = ayakDoluluk(p, h, y, bg);
    if (d.eksik) u.push({ b: 'ayak', id: 'd' + y, yil: y, on: 1, ad: `${y} aylık verileri`, metin: `${d.eksik} kalemde biten aylar boş (doluluk %${d.yuzde})` });
  }
  return u;
}
function ayakDuzenle(ham, tar, yazi) {
  const n = bosAyak(), sy = x => x === '' || x == null || !isFinite(Number(x)) ? '' : Math.min(1e12, Math.max(0, Number(x)));
  if (!ham || typeof ham !== 'object') return n;
  if (Number.isInteger(ham.ilk) && ham.ilk > 1999 && ham.ilk < 2101) n.ilk = ham.ilk;
  for (const k of Object.keys(ham.ac || {})) if (/^(grup|y20\d\d)$/.test(k)) n.ac[k] = !!ham.ac[k];
  for (const y of Object.keys(ham.yillar || {})) { if (!/^20\d\d$/.test(y)) continue; const H = ham.yillar[y] || {}, Y = n.yillar[y] = { v: {}, adim: {} };
    for (const { k } of AYAK_KALEM) { const r = H.v && H.v[k]; if (r) Y.v[k] = { a: Array.from({ length: 12 }, (_, i) => sy((r.a || [])[i])), belge: yazi(r.belge), yok: !!r.yok, faktor: sy(r.faktor) }; }
    for (const [k] of AYAK_ADIM) { const r = H.adim && H.adim[k]; if (r) { Y.adim[k] = { bitti: tar(r.bitti) }; if (tar(r.tarih)) Y.adim[k].tarih = r.tarih; } } }
  return n;
}
/* Merkez dosyası: her satırda proje adı var, projelerin dosyaları alt alta eklenebilir */
function ayakSatirlar(liste, y) {
  const s = [['Proje', 'Veri yılı', 'Grup', 'Kalem', 'Birim', ...AYLAR, 'Toplam / ortalama', 'Belge / kaynak', 'Durum', 'Emisyon faktörü (kgCO2e/birim)', 'tCO2e']], tr = x => x === '' ? '' : String(x).replace('.', ',');
  for (const { p, h } of liste) for (const K of AYAK_KALEM) { const r = ayakOku(p, y, K.k), t = ayakToplam(p, y, K), eks = !r.yok && r.a.some((v, m) => v === '' && ayDurum(h, y, m, bugun()) === 'gerek');
    s.push([p.ad, y, K.grup, K.ad, K.birim, ...r.a.map(tr), t === '' ? '' : tr(Math.round(t * 1000) / 1000), r.belge, r.yok ? 'Bu projede yok' : eks ? 'Eksik ay var' : t === '' ? 'Veri yok' : 'Tamam', tr(r.faktor), K.karbon && r.faktor !== '' && t !== '' && !r.yok ? tr(Math.round(t * r.faktor) / 1000) : '']); }
  return s;
}
/* İş programındaki satırlar. p.isler'e yazılmaz, buradan türetilir: silinemez, kritik yolu ve proje bitişini etkilemez.
   Ay toplama çubuğu projenin o yıldaki günleri; her adım bir öncekinin bitiminden kendi son tarihine kadar sürer. */
function ayakProgram(p, h, bg) {
  if (h.hata || !p.isler.length) return [];
  const ac = p.ayak.ac || {}, l = [], isg = (a, b) => h.tk.sira(Motor.gunEkle(b, 1)) - h.tk.sira(a);
  const yl = ayakYillar(h).filter(y => y >= p.ayak.ilk).map(y => {
    const d = ayakDoluluk(p, h, y, '9999-12-31'), bas = h.bas > `${y}-01-01` ? h.bas : `${y}-01-01`, bit = h.bit < `${y}-12-31` ? h.bit : `${y}-12-31`;
    const alt = [{ tur: 'veri', id: 'v' + y, yil: y, ad: 'Aylık verilerin toplanması', bas, bit, yuzde: d.gerek ? d.yuzde : 0, gec: ayakDoluluk(p, h, y, bg).eksik > 0 }];
    let once = bit;
    for (const a of AYAK_ADIM) {
      const s = adimOku(p, y, a), mil = a[0] === 'talep' || a[0] === 'kapat', ert = Motor.gunEkle(once, 1);
      alt.push({ tur: 'adim', k: a[0], id: a[0] + y, yil: y, ad: a[1], mil, bas: mil || ert > s.tarih ? s.tarih : ert, bit: s.tarih, yuzde: s.bitti ? 100 : 0, bitti: s.bitti, gec: !s.bitti && s.tarih < bg });
      once = s.tarih;
    }
    const son = adimOku(p, y, AYAK_ADIM[5]).bitti;
    return { tur: 'yil', id: 'y' + y, yil: y, ad: `${y} verisi`, alt, son, gec: !son && alt.some(x => x.gec), bas: alt.reduce((m, x) => x.bas < m ? x.bas : m, bas), bit: alt.reduce((m, x) => x.bit > m ? x.bit : m, bit), yuzde: son ? 100 : Math.floor(alt.filter(x => x.bitti).length / AYAK_ADIM.length * 100) };
  });
  if (!yl.length) return [];
  const ilkAcik = yl.find(x => !x.son), top = { tur: 'grup', id: 'grup', yil: (ilkAcik || yl[0]).yil, ad: 'Karbon, Su ve Rapor Verisi', acik: ac.grup !== false, gec: yl.some(x => x.gec), bas: yl.reduce((m, x) => x.bas < m ? x.bas : m, yl[0].bas), bit: yl.reduce((m, x) => x.bit > m ? x.bit : m, yl[0].bit), yuzde: Math.floor(yl.reduce((a, x) => a + x.yuzde, 0) / yl.length) };
  l.push(top);
  for (const y of yl) { y.acik = ac[y.id] === undefined ? y === ilkAcik : ac[y.id]; l.push(y, ...y.alt); }
  for (const x of l) { x.ozet = x.tur === 'grup' || x.tur === 'yil'; x.seviye = x.tur === 'grup' ? 0 : x.tur === 'yil' ? 1 : 2; x.sure = x.mil ? 0 : isg(x.bas, x.bit); x.gorunur = x === top || top.acik && (x.tur === 'yil' || yl.find(y => y.yil === x.yil).acik); }
  return l;
}
