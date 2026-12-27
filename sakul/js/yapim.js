/* Yapım işleri taslağı: "Yapım işleri (kendi işlerine böl)" satırını gerçek iş kalemlerine böler.
   Süreler (iş günü) ve sıra geneldir, bir projeden alınmamıştır; hepsi tahmindir. Adlar 4D modelin parçalarıyla eşleşir (4d/src/045_yapi.js kodBul).
   [anahtar, ad, gün, öncül (anahtar[:SS:fark]), not] */
'use strict';
const YAPIM_ADI = 'Yapım işleri (kendi işlerine böl)';
const YAPIM = {
  saglik: [
    ['y1', 'Şantiye kurulumu', 15, '', ''],
    ['y2', 'Kazı ve iksa', 40, 'y1:SS:10', 'Zemin raporuna göre iksa ve su indirme süresini ekle.'],
    ['y3', 'Radye temel', 35, 'y2', ''],
    ['y4', 'Sismik izolatör montajı', 25, 'y3', 'İzolatör yoksa bu satırı sil, kaba yapıyı temele bağla. Sipariş, üretim ve testler aylar sürer; erken başlat.'],
    ['y5', 'Betonarme kaba yapı', 150, 'y4', 'Kat ya da blok sayısına göre böl.'],
    ['y6', 'Geri dolgu', 15, 'y5:SS:60', ''],
    ['y7', 'Tuğla duvar ve bölmeler', 90, 'y5:SS:70', ''],
    ['y8', 'Radyasyon zırhlama (kurşun levha)', 25, 'y7', 'Zırhlama projesine göre; röntgen, tomografi, anjiyo, hibrit ameliyathane.'],
    ['y9', 'Mekanik ve elektrik kaba tesisat', 130, 'y7:SS:25', ''],
    ['y10', 'Medikal gaz boruları', 70, 'y9:SS:40', 'Kaynak, basınç ve çapraz bağlantı kontrollerini tutanağa bağla.'],
    ['y11', 'Çatı yalıtımı ve kaplaması', 30, 'y5', ''],
    ['y12', 'Dış cephe ve pencereler', 110, 'y5', ''],
    ['y13', 'Sıva ve alçı', 90, 'y9:SS:45', ''],
    ['y14', 'Şap', 50, 'y13:SS:40', ''],
    ['y15', 'Asma tavan', 80, 'y10 y13:SS:50', 'Tavan kapanmadan tesisat testlerini bitir.'],
    ['y16', 'Islak hacim seramikleri', 55, 'y14', ''],
    ['y17', 'Zemin kaplamaları (hijyenik PVC)', 60, 'y14 y12', 'Şap nemini ölçmeden başlama.'],
    ['y18', 'Boya', 70, 'y15:SS:40 y8', ''],
    ['y19', 'Kapılar', 45, 'y18:SS:30', 'Hasta, yangın, kurşunlu ve sızdırmaz kapıları ayrı sipariş et.'],
    ['y20', 'Ameliyathane ve yoğun bakım temiz oda imalatı', 60, 'y9 y10', 'Panel, laminer tavan, basınç farkı.'],
    ['y21', 'Asansörler', 60, 'y11', 'Sedye asansörlerinin üretim süresini ekle.'],
    ['y22', 'Çatı klima santralleri', 40, 'y11', ''],
    ['y23', 'Isı merkezi, trafo, jeneratör ve oksijen tankı', 50, 'y11', ''],
    ['y24', 'Son montaj: vitrifiye, armatür, hasta başı ünitesi', 50, 'y18 y16', ''],
    ['y25', 'Mobilya ve sabit donanım', 40, 'y17 y19', ''],
    ['y26', 'Helikopter pisti', 20, 'y11', 'Yoksa sil.'],
    ['y27', 'Çevre düzenleme ve sert zemin', 45, 'y12', ''],
    ['y28', 'Ağaç dikimi', 10, 'y27', ''],
    ['y29', 'Testler ve devreye alma', 45, 'y20 y21 y22 y23 y24', 'Hava dengeleme, jeneratör yük testi, yangın senaryosu.']]
};
/* Tek satırı böler. Satır yoksa, ilerleme girilmişse ya da bu tipin taslağı yoksa dokunmaz. */
function yapimSatiri(p) {
  if (!Object.prototype.hasOwnProperty.call(YAPIM, p.tip) || (p.nitelik !== 'yeni' && p.nitelik !== 'ilave')) return -1;
  const i = p.isler.findIndex(t => t.ad === YAPIM_ADI && !t.kayit);
  return i >= 0 && !p.isler[i].yuzde && !Motor.ozetMi(p.isler, i) ? i : -1;
}
function yapimBol(p) {
  const i = yapimSatiri(p); if (i < 0) return 0;
  const y = p.isler[i], L = YAPIM[p.tip], k = {}, bekler = new Set();
  const isler = L.map(([a, ad, gun, , not]) => { const t = yeniIs(ad, gun, y.seviye + 1); t.not = not; k[a] = t.id; return t; });
  L.forEach(([, , , onc], j) => { for (const o of onc.split(' ').filter(Boolean)) { const [a, tip, f] = o.split(':'); if (!tip) bekler.add(a); isler[j].oncul.push({ id: k[a], tip: tip || 'FS', fark: +(f || 0) }); } });
  isler[0].oncul = y.oncul; isler[0].enErken = y.enErken; y.oncul = []; y.enErken = '';
  /* bölünen işi bekleyenler: başlangıca bağlı olan ilk işe, bitişe bağlı olan arkasından iş gelmeyen bütün işlere bağlanır */
  const son = L.filter(x => !bekler.has(x[0])).map(x => k[x[0]]);
  for (const t of p.isler) t.oncul = t.oncul.flatMap(o => o.id !== y.id ? [o] : o.tip === 'SS' || o.tip === 'SF' ? [{ ...o, id: isler[0].id }] : son.map(id => ({ ...o, id })));
  y.ad = 'Yapım işleri'; p.isler.splice(i + 1, 0, ...isler); return isler.length;
}
