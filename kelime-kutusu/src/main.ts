import { registerSW } from 'virtual:pwa-register';
import './style.css';
import { kutuEkrani } from './ekranlar/kutu';
import { defterEkrani } from './ekranlar/defter';
import { oyunlarEkrani } from './ekranlar/oyunlar';
import { rozetlerEkrani } from './ekranlar/rozetler';
import { ayarlarEkrani } from './ekranlar/ayarlar';

import { bildir, type Ekran } from './ui';
import { sesAyarla } from './ses';
import { ayarlariOku } from './veri/db';

const ROTALAR: Record<string, { baslik: string; simge: string; ekran: Ekran }> = {
  kutu: { baslik: 'Kutu', simge: '🎁', ekran: kutuEkrani },
  defter: { baslik: 'Defterim', simge: '📒', ekran: defterEkrani },
  oyunlar: { baslik: 'Oyunlar', simge: '🎮', ekran: oyunlarEkrani },
  rozetler: { baslik: 'Rozetler', simge: '🏅', ekran: rozetlerEkrani },
  ayarlar: { baslik: 'Ayarlar', simge: '⚙️', ekran: ayarlarEkrani },
};

const app = document.getElementById('app')!;
app.innerHTML = `
  <main id="ekran" tabindex="-1"></main>
  <nav class="alt-menu" aria-label="Ana menü">
    ${Object.entries(ROTALAR)
      .map(([id, r]) => `<a href="#/${id}" data-rota="${id}"><span aria-hidden="true">${r.simge}</span><small>${r.baslik}</small></a>`)
      .join('')}
  </nav>
  <div id="bildirim" role="status" aria-live="polite"></div>`;

const ekranKok = document.getElementById('ekran')!;
let temizle: (() => void) | void;
let gecis = 0;
let ilkYukleme = true;

async function yonlendir() {
  const id = location.hash.replace(/^#\/?/, '').split('/')[0] || 'kutu';
  const rota = ROTALAR[id] ?? ROTALAR.kutu;
  const bu = ++gecis;
  if (typeof temizle === 'function') temizle();
  temizle = undefined;
  ekranKok.innerHTML = '';
  ekranKok.className = `ekran-${id}`;
  document.querySelectorAll<HTMLAnchorElement>('.alt-menu a').forEach((a) => {
    if (a.dataset.rota === id) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  document.title = id === 'kutu' ? 'Kelime Kutusu' : `${rota.baslik} · Kelime Kutusu`;
  window.scrollTo(0, 0);
  const sonuc = await rota.ekran(ekranKok);
  if (bu !== gecis) { if (typeof sonuc === 'function') sonuc(); return; }
  temizle = sonuc;
  // Ekran değişince ekran okuyucular ve klavye için odağı yeni başlığa taşı
  if (ilkYukleme) ilkYukleme = false;
  else ekranKok.querySelector<HTMLElement>('h1')?.setAttribute('tabindex', '-1'), ekranKok.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
}

window.addEventListener('hashchange', yonlendir);
ayarlariOku()
  .then((a) => sesAyarla(a.ses, a.sesHizi))
  .catch(() => bildir('⚠️ Kayıtlar açılamadı. Gizli sekmede olabilirsin.', 5000))
  .finally(yonlendir);

registerSW({ immediate: true, onOfflineReady: () => bildir('✅ Kelime Kutusu artık internetsiz de çalışır!') });
