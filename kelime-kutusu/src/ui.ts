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
