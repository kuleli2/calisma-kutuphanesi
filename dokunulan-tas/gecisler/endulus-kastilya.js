// Endülüs → Kastilya
export async function gec(o) {
  o.metniSil(); await o.bosalt();
  await o.anlat(['Ordunun toprakta bıraktığı kareler sürülmüş tarla oluyor. Bir açık, bir koyu.', 'İki yüzyıl sonra biri o tarlaya bakıp tahtayı boyuyor.']);
  await o.karart('kastilya');
}
