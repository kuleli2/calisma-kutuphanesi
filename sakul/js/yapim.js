/* Yapım işleri taslağı: "Yapım işleri (kendi işlerine böl)" satırını gerçek iş kalemlerine böler.
   Süreler (iş günü) büyük bir hastaneye göre yuvarlanmış tahmindir, bir projenin programı değildir. Adlar 4D modelin parçalarıyla eşleşir (4d/src/045_yapi.js kodBul).
   [anahtar, ad, gün, öncül (anahtar[:SS:fark], * = arkası boş bütün işler), not]. Anahtarı boş satır grup başlığıdır. */
'use strict';
const YAPIM_ADI = 'Yapım işleri (kendi işlerine böl)';
const YAPIM = {
  saglik: [
    ['', 'Hazırlık ve uzun süren siparişler'],
    ['a1', 'Şantiye kurulumu', 20, '', ''],
    ['a2', 'Tedarik: sismik izolatör', 90, 'a1:SS', 'Sözleşme, üretim ve deneyler. İzolatör yoksa bu satırı ve izolatör işlerini sil.'],
    ['a3', 'Tedarik: cephe malzemeleri', 120, 'c1:SS:60', ''],
    ['a4', 'Tedarik: asansörler', 180, 'b1:SS:120', 'Sedye asansörleri dahil.'],
    ['a5', 'Tedarik: kazan, soğutma grubu ve klima santralleri', 150, 'c1:SS:40', ''],
    ['a6', 'Tedarik: trafo, jeneratör ve panolar', 190, 'c1:SS:90', ''],
    ['a7', 'Tedarik: özel kapılar ve hasta başı üniteleri', 120, 'c1:SS:150', 'Sızdırmaz ve kurşunlu kapılar ayrı üretilir.'],
    ['', 'Kazı, temel ve izolatör'],
    ['b1', 'Kazı ve iksa', 85, 'a1:SS:10', 'Zemin raporuna göre iksa ve su indirme süresini ekle.'],
    ['b2', 'Temel altı grobeton', 45, 'b1:SS:35', ''],
    ['b3', 'Temel su yalıtımı', 45, 'b2:SS:5', ''],
    ['b4', 'Radye temel', 65, 'b3:SS:10 b1:FF:20', ''],
    ['b5', 'İzolatör kolonları ve başlıkları', 35, 'b4:SS:35', ''],
    ['b6', 'Çevre perdesi ve yalıtımı', 70, 'b4:SS:30', 'İzolatörlü binada deprem boşluğunu çevreleyen perde.'],
    ['b7', 'Sismik izolatör montajı', 40, 'b4 b5:SS:15 a2', ''],
    ['b8', 'Geri dolgu', 60, 'b6', ''],
    ['', 'Taşıyıcı sistem'],
    ['c1', 'Betonarme kaba yapı', 175, 'b7', '4D Model sayfasından katlara bölebilirsin.'],
    ['c2', 'Çelik işleri: giriş saçağı, köprü, atrium', 60, 'c1 d3:SS:30', 'Yoksa sil.'],
    ['', 'Çatı ve dış cephe'],
    ['d1', 'Çatı eğim şapı ve yalıtımı', 70, 'c1', ''],
    ['d2', 'Çatı koruma ve zemin kaplaması', 45, 'd1:SS:40', ''],
    ['d3', 'Cephe iskelesi kurulması', 50, 'c1', ''],
    ['d4', 'Cephe körkasa ve taşıyıcı konstrüksiyonu', 90, 'd3:SS:5', ''],
    ['d5', 'Cephe alüminyum doğrama ve cam', 130, 'd4:SS:30 a3', ''],
    ['d6', 'Dış cephe kaplaması', 130, 'd4:SS:30 a3', ''],
    ['d7', 'Giydirme cephe ve bina girişleri', 100, 'd5:SS:40', ''],
    ['d8', 'Cephe iskelesi sökülmesi', 30, 'd6 d7', ''],
    ['', 'Duvar, sıva ve şap'],
    ['e1', 'Tuğla duvar', 200, 'c1:SS:60', ''],
    ['e2', 'Alçıpan duvar ve hafif çelik', 170, 'e1:SS:70', ''],
    ['e3', 'Kara sıva ve alçı sıva', 200, 'e1:SS:45', ''],
    ['e4', 'Islak hacim yalıtımı', 110, 'e3:SS:40', ''],
    ['e5', 'Şap', 180, 'e3:SS:40', ''],
    ['', 'Zemin, tavan ve bitişler'],
    ['f1', 'Duvar seramikleri', 160, 'e4:SS:30', ''],
    ['f2', 'Zemin seramik ve doğal taş kaplamaları', 140, 'e5:SS:70', ''],
    ['f3', 'Asma tavan (alçıpan ve metal)', 160, 'e3:SS:85 g1:SS:105', 'Tavan kapanmadan tesisat testlerini bitir.'],
    ['f4', 'Saten alçı ve boya', 130, 'f3:SS:60', ''],
    ['f5', 'Zemin kaplamaları (hijyenik PVC)', 85, 'e5 f4:SS:45', 'Şap nemini ölçmeden başlama.'],
    ['f6', 'Kapılar (ahşap, yangın, kurşunlu, sızdırmaz)', 120, 'f4:SS:15 a7', ''],
    ['f7', 'Tutunma barları, köşe koruma ve yönlendirme levhaları', 50, 'f4:SS:80', ''],
    ['f8', 'Sismik dilatasyon profilleri', 40, 'f4:SS:85', 'İzolatörlü binada hareketli birleşimler.'],
    ['f9', 'Mobilya ve sabit donanım', 45, 'f5:SS:35 f6:SS:75', ''],
    ['', 'Mekanik işler'],
    ['g1', 'Sıhhi tesisat, ısıtma ve soğutma boruları', 210, 'e1:SS:25', ''],
    ['g2', 'Yangın tesisatı boruları', 170, 'g1:SS:15', ''],
    ['g3', 'Havalandırma kanalları', 180, 'g1:SS:15', ''],
    ['g4', 'Medikal gaz boruları', 130, 'g1:SS:100', 'Kaynak, basınç ve çapraz bağlantı kontrollerini tutanağa bağla.'],
    ['g5', 'Pnömatik taşıma ve doğalgaz tesisatı', 100, 'g4:SS', ''],
    ['g6', 'Çatı klima santralleri', 80, 'd1 a5', ''],
    ['g7', 'Isı merkezi: kazan, soğutma grubu, trijenerasyon', 110, 'a5 b8', 'Trijenerasyon yoksa süreyi kısalt.'],
    ['g8', 'Oksijen tankı ve medikal gaz santrali', 40, 'g4', ''],
    ['g9', 'Bina yönetim sistemi (otomasyon)', 90, 'g3', ''],
    ['g10', 'Vitrifiye ve armatürler', 90, 'f1:SS:130 f4:SS:45', ''],
    ['g11', 'Medikal gaz prizleri ve sprinkler başlıkları', 60, 'f3 g4', ''],
    ['', 'Elektrik işleri'],
    ['h1', 'Elektrik borulama ve kablo tavaları', 210, 'g1:SS', ''],
    ['h2', 'Elektrik kablo çekimi ve busbar', 190, 'h1:SS:50', ''],
    ['h3', 'Elektrik panoları ve kesintisiz güç kaynakları', 110, 'h2:SS:90', ''],
    ['h4', 'Zayıf akım: yangın algılama, hemşire çağrı, kamera, veri', 140, 'h2:SS:90', ''],
    ['h5', 'Aydınlatma armatürü, anahtar ve priz', 75, 'f4:SS:60 h2', ''],
    ['h6', 'Trafo ve orta gerilim', 60, 'h3:SS:40 a6', ''],
    ['h7', 'Jeneratör montajı', 45, 'a6', ''],
    ['', 'Asansörler'],
    ['j1', 'Asansör rayları ve çelik işleri', 120, 'c1 a4', ''],
    ['j2', 'Asansör kabini ve kat kapıları', 60, 'j1', ''],
    ['j3', 'Asansör kumanda panosu ve deneme', 40, 'j2', ''],
    ['', 'Hastaneye özel mahaller'],
    ['i1', 'Radyasyon zırhlama (kurşun levha)', 50, 'e1', 'Zırhlama projesine göre; röntgen, tomografi, anjiyo, hibrit ameliyathane.'],
    ['i2', 'Ameliyathane ve yoğun bakım temiz oda imalatı', 100, 'g4:SS:80 e5:SS:120', 'Panel, laminer tavan, basınç farkı.'],
    ['i3', 'Görüntüleme, sterilizasyon ve mutfak mahalleri', 90, 'i1', 'Cihaz firmasının yer teslimi şartlarını önceden al.'],
    ['i4', 'Hasta başı üniteleri ve pendantlar', 60, 'f4:SS:80 a7 g4', ''],
    ['', 'Çevre ve saha işleri'],
    ['k1', 'Altyapı hatları ve yağmur suyu', 150, 'b8', ''],
    ['k2', 'Kapalı otopark zemini ve yol çizgileri', 90, 'e5:SS:130', 'Otopark yoksa sil.'],
    ['k3', 'Helikopter pisti', 45, 'd2', 'Yoksa sil.'],
    ['k4', 'Çevre düzenleme ve sert zemin', 95, 'k1 d7:SS:60', ''],
    ['k5', 'Ağaç dikimi ve bitkilendirme', 25, 'k4:SS:65', ''],
    ['', 'Test ve teslim'],
    ['m1', 'Kalıcı enerji, su ve gaz bağlantısı', 15, 'h6', 'Kurum başvurularını aylar önce yap.'],
    ['m2', 'Sistem testleri ve devreye alma', 50, 'm1:SS:5 h7 h5:SS:30 g6 g7', ''],
    ['m3', 'Bütünleşik testler ve eksiklerin tamamlanması', 20, '*', 'Hava dengeleme, jeneratör yük testi, yangın senaryosu.'],
    ['m4', 'Şantiyenin toplanması ve teslim hazırlığı', 10, 'm3', '']]
};
const yapimSayi = tip => Object.prototype.hasOwnProperty.call(YAPIM, tip) ? YAPIM[tip].filter(x => x[0]).length : 0;
/* Tek satırı böler. Satır yoksa, ilerleme girilmişse ya da bu tipin taslağı yoksa dokunmaz. */
function yapimSatiri(p) {
  if (!Object.prototype.hasOwnProperty.call(YAPIM, p.tip) || (p.nitelik !== 'yeni' && p.nitelik !== 'ilave')) return -1;
  const i = p.isler.findIndex(t => t.ad === YAPIM_ADI && !t.kayit);
  return i >= 0 && !p.isler[i].yuzde && !Motor.ozetMi(p.isler, i) ? i : -1;
}
function yapimBol(p) {
  const i = yapimSatiri(p); if (i < 0) return 0;
  const y = p.isler[i], L = YAPIM[p.tip], k = {}, bekler = new Set(), hep = [], isler = [], X = L.filter(x => x[0]);
  for (const [a, ad, gun, , not] of L) { const t = yeniIs(ad, a ? gun : 1, y.seviye + (a ? 2 : 1)); hep.push(t); if (a) { t.not = not; k[a] = t.id; isler.push(t); } }
  const coz = o => { const [a, tip, f] = o.split(':'); return { a, tip: tip || 'FS', fark: +(f || 0) }; };
  X.forEach(([, , , onc]) => onc.split(' ').filter(o => o && o !== '*').map(coz).forEach(o => { if (o.tip !== 'SS') bekler.add(o.a); }));
  /* "*": arkasından iş gelmeyen bütün işler */
  X.forEach(([a, , , onc], j) => { const o = onc === '*' ? X.slice(0, j).filter(x => !bekler.has(x[0])).map(x => ({ a: x[0], tip: 'FS', fark: 0 })) : onc.split(' ').filter(Boolean).map(coz); for (const q of o) { bekler.add(q.tip === 'SS' ? '' : q.a); isler[j].oncul.push({ id: k[q.a], tip: q.tip, fark: q.fark }); } });
  isler[0].oncul = y.oncul; isler[0].enErken = y.enErken; y.oncul = []; y.enErken = '';
  /* bölünen işi bekleyenler: başlangıca bağlı olan ilk işe, bitişe bağlı olan arkasından iş gelmeyen bütün işlere bağlanır */
  const son = X.filter(x => !bekler.has(x[0])).map(x => k[x[0]]);
  for (const t of p.isler) t.oncul = t.oncul.flatMap(o => o.id !== y.id ? [o] : o.tip === 'SS' || o.tip === 'SF' ? [{ ...o, id: isler[0].id }] : son.map(id => ({ ...o, id })));
  y.ad = 'Yapım işleri'; p.isler.splice(i + 1, 0, ...hep); return isler.length;
}
/* "Betonarme kaba yapı" satırını katlara böler; alt katlar daha uzun sayılır, toplam süre değişmez. */
const KABA_ADI = 'Betonarme kaba yapı';
const kabaSatiri = p => p.isler.findIndex((t, i) => t.ad === KABA_ADI && !t.kayit && !t.yuzde && !Motor.ozetMi(p.isler, i));
function kabaBol(p, bodrum, kat) {
  const i = kabaSatiri(p), n = bodrum + kat; if (i < 0 || !Number.isInteger(n) || bodrum < 0 || bodrum > 9 || kat < 1 || kat > 60 || n < 2 || p.isler[i].sure < n) return 0;
  const y = p.isler[i], alt = bodrum + Math.min(2, Math.floor(kat / 3)), top = n + alt * 0.8, bas = [0]; let w = 0;
  const isler = Array.from({ length: n }, (_, j) => {
    w += j < alt ? 1.8 : 1; bas.push(Math.max(bas[j] + 1, Math.min(y.sure - (n - 1 - j), Math.round(y.sure * w / top)))); const k = j - bodrum;
    return yeniIs(k < 0 ? `${-k}. bodrum kat betonarme` : k ? `${k}. kat betonarme` : 'Zemin kat betonarme', bas[j + 1] - bas[j], y.seviye + 1); });
  isler.forEach((t, j) => { if (j) t.oncul.push({ id: isler[j - 1].id, tip: 'FS', fark: 0 }); });
  isler[0].oncul = y.oncul; isler[0].enErken = y.enErken; y.oncul = []; y.enErken = '';
  /* başlangıcına gecikmeyle bağlı işler, o güne denk gelen kata bağlanır */
  for (const t of p.isler) t.oncul = t.oncul.map(o => { if (o.id !== y.id) return o; if (o.tip !== 'SS' && o.tip !== 'SF') return { ...o, id: isler[n - 1].id }; let j = 0; while (j < n - 1 && bas[j + 1] <= o.fark) j++; return { ...o, id: isler[j].id, fark: o.fark - bas[j] }; });
  p.isler.splice(i + 1, 0, ...isler); return n;
}
