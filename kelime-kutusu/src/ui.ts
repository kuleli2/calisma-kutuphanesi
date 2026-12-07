import type { Kelime } from './veri/tipler';

/** Her ekran kendi içeriğini kurar; isteğe bağlı olarak ayrılırken temizlik fonksiyonu döndürür. */
export type Ekran = (kok: HTMLElement) => void | (() => void) | Promise<void | (() => void)>;

let bildirimZamani: ReturnType<typeof setTimeout> | undefined;

/** Ekranın altında kısa bir mesaj gösterir. */
export function bildir(mesaj: string, sure = 2200) {
  const el = document.getElementById('bildirim');
  if (!el) return;
  el.textContent = mesaj;
  el.classList.add('acik');
  clearTimeout(bildirimZamani);
  bildirimZamani = setTimeout(() => el.classList.remove('acik'), sure);
}

/** HTML içine güvenle metin koymak için kaçış. */
export function kac(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

export const azHareket = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Android'de kısa titreşim; desteklenmiyorsa hiçbir şey yapmaz. */
export function titret(desen: number | number[]) {
  try { navigator.vibrate?.(desen); } catch { /* yok say */ }
}


/** Almanca kelimeyi artikel rengiyle: der = mavi, die = kırmızı, das = yeşil. */
export function almancaHtml(k: Pick<Kelime, 'de' | 'deArtikel'>): string {
  if (k.deArtikel === '–') return `<span class="de">${kac(k.de)}</span>`;
  return `<span class="de art-${k.deArtikel}"><b class="artikel">${k.deArtikel}</b> ${kac(k.de)}</span>`;
}

/** Türkçe'ye uygun küçük harf + aksan sadeleştirme (arama için). */
export function sadelestir(s: string): string {
  return s.toLocaleLowerCase('tr').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i').trim();
}

/** Ekrana bir <dialog> açar; kapanınca kaldırır. */
export function pencereAc(icerik: string, sinif = ''): HTMLDialogElement {
  const d = document.createElement('dialog');
  d.className = `pencere ${sinif}`;
  d.innerHTML = icerik;
  document.body.append(d);
  d.addEventListener('close', () => d.remove());
  // arka plana dokununca kapat
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  d.showModal();
  return d;
}

export function karistir<T>(dizi: T[]): T[] {
  const a = [...dizi];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Ekranın bir noktasından emoji konfetisi saçar. */
export function konfeti(x: number, y: number, emojiler = ['⭐', '✨', '🎉', '💛', '🌟'], adet = 18) {
  if (azHareket()) adet = Math.min(adet, 5);
  for (let i = 0; i < adet; i++) {
    const s = document.createElement('span');
    s.className = 'konfeti';
    s.textContent = emojiler[i % emojiler.length];
    s.style.left = `${x}px`;
    s.style.top = `${y}px`;
    document.body.append(s);
    const aci = Math.random() * Math.PI * 2;
    const uzak = 60 + Math.random() * 140;
    const dx = Math.cos(aci) * uzak, dy = Math.sin(aci) * uzak - 60;
    s.animate(
      [{ transform: 'translate(-50%,-50%) scale(.4)', opacity: 1 }, { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(1.2) rotate(${Math.random() * 360}deg)`, opacity: 1, offset: 0.6 }, { transform: `translate(calc(-50% + ${dx * 1.1}px), calc(-50% + ${dy + 120}px)) scale(.8)`, opacity: 0 }],
      { duration: 900 + Math.random() * 400, easing: 'cubic-bezier(.2,.8,.4,1)' },
    ).finished.finally(() => s.remove());
  }
}
