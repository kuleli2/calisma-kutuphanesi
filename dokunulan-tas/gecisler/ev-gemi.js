// Ev → Gemi. Yolculuğun arası yazıldıkça bu geçiş ev → 1. bölüm olur.
export async function gec(o) {
  o.metniSil(); await o.dagit(o.ilkTas);
  await o.anlat(['Taş avucunda ılık. Ötekiler tek tek yerinden kalkıyor.', 'Tahta kalıyor. Oda gidiyor.']);
  await o.karart('gemi');
}
