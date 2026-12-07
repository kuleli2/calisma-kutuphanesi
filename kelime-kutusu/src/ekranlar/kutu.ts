import type { Ekran } from '../ui';

export const kutuEkrani: Ekran = (kok) => {
  kok.innerHTML = `
    <h1 class="baslik">Kelime Kutusu</h1>
    <div class="sandik-alan"><div class="sandik" aria-hidden="true">🧰</div></div>
    <p class="ipucu">Çok yakında: telefonu salla, kartlar dökülsün!</p>`;
};
