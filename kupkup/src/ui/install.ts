/** One-time "add to home screen" tip, with separate texts for iOS and Android. */
import { h } from './dom';

const KEY = 'kupkup.installTip';
let deferred: (Event & { prompt: () => Promise<void> }) | null = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferred = e as Event & { prompt: () => Promise<void> };
});

export function showInstallTip() {
  const standalone = matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || (navigator as Navigator & { standalone?: boolean }).standalone;
  if (standalone || localStorage.getItem(KEY)) return;
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (ua.includes('Mac') && 'ontouchend' in document);
  const android = /Android/.test(ua);
  if (!ios && !android) return;
  setTimeout(() => {
    const close = () => { tip.remove(); localStorage.setItem(KEY, '1'); };
    const text = ios
      ? 'KüpKüp’ü ana ekrana ekle: Safari’de alttaki Paylaş ⬆️ düğmesine, sonra “Ana Ekrana Ekle”ye dokun. İnternetsiz de oynarsın!'
      : 'KüpKüp’ü ana ekrana ekle: Chrome menüsünden (⋮) “Ana ekrana ekle” ya da “Uygulamayı yükle”yi seç. İnternetsiz de oynarsın!';
    const install = h('button', { class: 'btn small green' }, 'Yükle');
    install.addEventListener('click', async () => {
      if (deferred) { await deferred.prompt(); deferred = null; }
      close();
    });
    const tip = h('div', { class: 'install-tip' },
      h('span', { style: 'font-size:30px' }, '📲'),
      h('span', {}, text),
      android ? install : '',
      h('button', { class: 'btn small x', onclick: close }, '✕'),
    );
    tip.addEventListener('pointerdown', (e) => e.stopPropagation());
    document.body.appendChild(tip);
  }, 2500);
}
