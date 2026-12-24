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
const bosAyak = () => ({ ilk: +bugun().slice(0, 4), yillar: {} });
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
