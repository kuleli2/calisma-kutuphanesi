// Hindistan → Gemi. Geçici köprü: aradaki bölümler yazıldıkça yerini Hindistan → İran alır.
export async function gec(o) {
  o.metniSil(); await o.bosalt();
  await o.anlat(['Yerdeki buğday kıpırdıyor. Rüzgâr yok, ama taneler hep aynı yöne akıyor.', 'Avucundaki taş yüzyılları birer birer atlıyor. Akan artık buğday değil, su.']);
  await o.karart('gemi');
}
