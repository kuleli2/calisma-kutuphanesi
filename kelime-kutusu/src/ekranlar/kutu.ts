import { bugununKartlari, cevapKaydet } from '../calisma';
import type { Ekran } from '../ui';
import { kartAc } from './kart';

/** Geçici kutu ekranı (AŞAMA 2): günün kartlarını sırayla açar. Fizikli sandık AŞAMA 3'te gelir. */
export const kutuEkrani: Ekran = async (kok) => {
  kok.innerHTML = `
    <h1 class="baslik">Kelime Kutusu</h1>
    <div class="sandik-alan"><button class="sandik-dugme" aria-label="Kart çek"><span class="sandik" aria-hidden="true">🧰</span></button></div>
    <p class="ipucu kalan"></p>`;
  const kalan = kok.querySelector<HTMLElement>('.kalan')!;
  const yaz = async () => {
    const n = (await bugununKartlari()).length;
    kalan.textContent = n ? `Bugün ${n} kart seni bekliyor. Sandığa dokun!` : '🎉 Bugünlük hepsi bitti!';
    return n;
  };
  await yaz();
  kok.querySelector<HTMLButtonElement>('.sandik-dugme')!.onclick = async (e) => {
    const kaynak = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const [k] = await bugununKartlari();
    if (!k) return;
    const sonuc = await kartAc(k, { cevap: true, kaynak });
    if (sonuc === 'biliyorum' || sonuc === 'tekrar') await cevapKaydet(k, sonuc === 'biliyorum');
    await yaz();
  };
};
