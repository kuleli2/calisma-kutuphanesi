// Uşak → Gemi
export async function gec(o) {
  o.metniSil(); await o.bosalt();
  await o.anlat(['Otomobilin ışıkları denizi buluyor. Yol orada bitiyor.', 'Deniz bitmiyor. Beş yıl sonra başka bir denizde, başka bir salonda, zemin yine sallanıyor.']);
  await o.karart('gemi');
}
