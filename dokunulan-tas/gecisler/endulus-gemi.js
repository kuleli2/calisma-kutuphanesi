// Endülüs → Gemi. Geçici köprü: ikinci dönem yazılınca yerini Endülüs → Kastilya alır.
export async function gec(o) {
  o.metniSil(); await o.bosalt();
  await o.anlat(['Topraktaki soluk kareler uzaklaşıyor. Tarlalar, ırmaklar, sonra yalnız su.', 'Avucundaki taş yüzyılları birer birer atlıyor.']);
  await o.karart('gemi');
}
