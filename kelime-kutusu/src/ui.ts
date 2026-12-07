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
