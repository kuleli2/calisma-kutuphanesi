// Dedenin evi → Olmamış bir gün
export async function gec(o) {
  o.metniSil();
  await o.anlat(['Telgrafı katlayıp yerine koyuyorsun. Lamba yanıyor.', 'Karşı sandalyeye geçiyorsun, bir kez olsun oradan bakmak için. Buradan her şey ters görünüyor.', 'Ya kamarot o akşam tepsiyi boş getirseydi?']);
  await o.karart('ev');
}
