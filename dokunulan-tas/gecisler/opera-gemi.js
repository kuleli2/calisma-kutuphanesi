// Paris → Gemi. Geçici köprü: dördüncü dönem yazılınca yerini Paris → New York alır.
export async function gec(o) {
  o.metniSil(); await o.bosalt();
  await o.anlat(['Perde iniyor. Kadife karanlıkta dalgalanıyor, sonra gerçekten dalga oluyor.', 'Yetmiş yıl, bir vapur düdüğü kadar sürüyor.']);
  await o.karart('gemi');
}
