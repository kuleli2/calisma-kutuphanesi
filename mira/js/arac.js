// Ekran yapı taşları. Metinler yalnız textContent ile basılır.
export function e(ad, o = {}, ...c) {
  const d = document.createElement(ad); for (const [k, v] of Object.entries(o)) { if (v == null || v === false) continue; if (k === 'class') d.className = v; else if (k.startsWith('on')) d.addEventListener(k.slice(2), v); else if (k === 'value' || k === 'checked' || k === 'disabled' || k === 'hidden') d[k] = v; else d.setAttribute(k, v === true ? '' : v); }
  d.append(...c.flat(9).filter(x => x != null && x !== false)); return d;
}
const NS = 'http://www.w3.org/2000/svg';
export function svg(ad, o = {}, ...c) { const d = document.createElementNS(NS, ad); for (const [k, v] of Object.entries(o)) d.setAttribute(k, v); d.append(...c.flat()); return d; }
const YOL = {
  geri: 'M15 5l-7 7 7 7', kapat: 'M6 6l12 12M18 6L6 18', ayar: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.8v4.4M9 14.8v4.4', paylas: 'M12 15V4M8 7.5L12 3.5l4 4M5 12v7.5h14V12',
  uzunluk: 'M4 20L20 4M2.8 16.8l4.4 4.4M16.8 2.8l4.4 4.4', dikdortgen: 'M4 6.5h16v11H4z', alan: 'M4 9l7-5 9 6-3 10H6z', say: 'M6 6v12M10.5 6v12M15 6v12M19.5 6v12M3 15L22 9', gerial: 'M8 5L4 9l4 4M4 9h9.5a5.5 5.5 0 010 11H8',
  foto: 'M4 8h3.5l1.6-2.5h5.8L16.5 8H20v11H4zM12 16.6a3.3 3.3 0 100-6.6 3.3 3.3 0 000 6.6z', metraj: 'M5 4h14v16H5zM8.5 8.5h7M8.5 12h7M8.5 15.5h4', oda: 'M9 20H4V4h16v16h-4M9 20a7 7 0 007-7v7', yukseklik: 'M5 20h14M8 20V4M8 4L5.5 7M8 4l2.5 3M19 20L8 9', terazi: 'M3 9h18v6H3zM9.5 9v6M14.5 9v6M12 13a1 1 0 100-2 1 1 0 000 2z',
  sil: 'M5 7h14M9.5 7V4.5h5V7M7 7l1 13h8l1-13', galeri: 'M4 5h16v14H4zM4 16l5-5 4 4 2.5-2.5L20 17M15.5 9.5h.01', duz: 'M4 8l16-3v14L4 16zM12 6.5v11', bosluk: 'M4 5h16v14H4zM9 9.5h6v5H9z', giydir: 'M4 5h16v14H4zM4 9.7h16M4 14.3h16M10 5v4.7M15 9.7v4.6M9 14.3V19', arti: 'M12 5v14M5 12h14', kose: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5', dosya: 'M6 3.5h8l4 4V20.5H6zM14 3.5v4h4', tamam: 'M5 12.5l4.5 4.5L19 7.5', soru: 'M9 9a3 3 0 115 2.3c-1.2.9-2 1.4-2 2.9M12 18h.01',
};
export const simge = ad => svg('svg', { viewBox: '0 0 24 24', class: 'simge', 'aria-hidden': 'true' }, svg('path', { d: YOL[ad] }));
export const dugme = (yazi, tik, o = {}) => e('button', { type: 'button', class: o.class || 'dugme', onclick: tik, disabled: o.disabled, 'aria-label': o.etiket, 'aria-pressed': o.basili == null ? null : String(o.basili) }, o.simge && simge(o.simge), yazi && e('span', {}, yazi));

let bz; export function bildir(yazi, sure = 3200, ek) { document.querySelector('.bildirim')?.remove(); clearTimeout(bz); const b = e('div', { class: 'bildirim', role: 'status' }, e('span', {}, yazi), ek && dugme(ek[0], () => { b.remove(); ek[1](); }, { class: 'bildirim-dugme' })); document.body.append(b); bz = setTimeout(() => b.remove(), sure); }
// Alttan açılan pencere. Kapanınca sonuç döner.
export function pencere(baslik, kur, o = {}) {
  return new Promise(ok => {
    const once = document.activeElement, d = e('dialog', { class: 'pencere ' + (o.class || ''), 'aria-label': baslik }); let s; const kapat = v => { s = v; d.close(); };
    d.append(e('header', {}, e('h2', {}, baslik), dugme('', () => kapat(), { class: 'ikon', simge: 'kapat', etiket: 'Kapat' })), e('div', { class: 'pencere-ic' }, kur(kapat)));
    d.addEventListener('close', () => { d.remove(); once?.focus?.({ preventScroll: true }); ok(s); }); d.addEventListener('click', x => { if (x.target === d) kapat(); }); document.body.append(d); d.showModal();
  });
}
export const sor = (baslik, yazi, evet, tehlikeli) => pencere(baslik, k => [e('p', {}, yazi), e('div', { class: 'sira' }, dugme('Vazgeç', () => k(false)), dugme(evet, () => k(true), { class: tehlikeli ? 'dugme tehlike' : 'dugme ana' }))]);
export const alanGir = (etiket, o = {}) => { const g = e('input', { type: 'text', inputmode: o.metin ? 'text' : 'decimal', value: o.value ?? '', placeholder: o.placeholder, maxlength: o.metin ? 80 : 12, autocomplete: 'off', list: o.list, onchange: o.onchange, oninput: o.oninput }); return Object.assign(e('label', { class: 'alan' }, e('span', {}, etiket), e('span', { class: 'kutu' }, g, o.birim && e('i', {}, o.birim))), { g }); };

export function indir(blob, ad) { const u = URL.createObjectURL(blob), a = e('a', { href: u, download: ad }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 30000); }
export async function paylas(blob, ad) { const f = new File([blob], ad, { type: blob.type }); if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (h) { if (h.name === 'AbortError') return; } } indir(blob, ad); bildir(ad + ' indirildi.'); }
// Türkçe harfler sadeleştirilir: bazı sistemler dosya adındaki ğ, ş, İ'yi bozuyor.
export const dosyaAdi = s => (s || '').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w -]/g, '').trim().replace(/\s+/g, '-').slice(0, 50) || 'mira';
