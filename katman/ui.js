// Ortak küçük araçlar.
export function el(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k === 'class') n.className = v;
    else if (v === true) n.setAttribute(k, '');
    else n.setAttribute(k, v);
  }
  n.append(...kids.flat().filter((x) => x != null));
  return n;
}
const PATHS = {
  back: 'M15 5l-7 7 7 7', save: 'M12 4v11m-5-5 5 5 5-5M5 20h14', fit: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
  layers: 'M12 3 3 8l9 5 9-5-9-5zM3 13l9 5 9-5', ruler: 'M3 16 16 3l5 5L8 21l-5-5zM7 12l2 2M10 9l3 3M13 6l2 2',
  undo: 'M8 5 4 9l4 4M4 9h10a6 6 0 0 1 0 12h-3', contrast: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 3v18', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14',
  folder: 'M3 6h6l2 2h10v11H3z', file: 'M6 3h8l4 4v14H6zM14 3v4h4', close: 'M6 6l12 12M18 6 6 18',
};
export function icon(name) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(s.namespaceURI, 'path');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', PATHS[name]); s.append(p);
  return s;
}
export function badge(name) {
  const e = /\.([a-z0-9]{1,5})$/i.exec(name)?.[1].toLowerCase() || 'dosya';
  return el('b', { class: 'tur ' + (/^(dwg|dxf|dwt|dws)$/.test(e) ? 'cizim' : /^(zip|rar|7z|tar|gz|tgz|xz|bz2|iso|cab)$/.test(e) ? 'zip' : '') }, e.toUpperCase());
}
export const num = (v) => v.toLocaleString('tr-TR', { maximumFractionDigits: Math.abs(v) >= 1000 ? 1 : 3 });
export function bytes(n) {
  if (n == null) return '';
  const u = ['B', 'KB', 'MB', 'GB']; let i = 0;
  while (n >= 1024 && i < 3) { n /= 1024; i++; }
  return `${n.toLocaleString('tr-TR', { maximumFractionDigits: n < 10 && i ? 1 : 0 })} ${u[i]}`;
}
/* Arşivden gelen ad güvenilmezdir: üst klasöre çıkma, sürücü adı ve yasak karakterler ayıklanır. */
export function safePath(p) {
  return String(p).replace(/\\/g, '/').split('/').map((s) => s.replace(/[\u0000-\u001f<>:"|?*\u202a-\u202e\u2066-\u2069]/g, '_').replace(/[. ]+$/, '').trim())
    .filter((s) => s && s !== '.' && s !== '..').join('/') || 'dosya';
}
let dl;
export async function save(name, blob) {
  name = safePath(name).split('/').pop();
  if (window.claude?.use) {
    dl ??= await window.claude.use('downloads');
    if (!dl) throw new Error('Kaydetme burada kullanılamıyor.');
    await dl.save({ filename: name, data: blob });
    return;
  }
  const a = el('a', { href: URL.createObjectURL(blob), download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
export function askPassword(text) {
  return new Promise((ok) => {
    const inp = el('input', { type: 'password', autocomplete: 'off', 'aria-label': 'Parola' });
    const d = el('dialog', {}, el('form', { method: 'dialog' }, el('p', {}, text), inp,
      el('div', { class: 'row' }, el('button', { value: '', type: 'button', onclick: () => d.close('') }, 'Vazgeç'), el('button', { class: 'main', value: 'ok' }, 'Aç'))));
    d.addEventListener('close', () => { d.remove(); ok(d.returnValue === 'ok' ? inp.value : null); });
    document.body.append(d); d.showModal(); inp.focus();
  });
}
export function decodeText(buf) {
  const u = new Uint8Array(buf);
  if (u[0] === 0xff && u[1] === 0xfe) return new TextDecoder('utf-16le').decode(u);
  if (u[0] === 0xfe && u[1] === 0xff) return new TextDecoder('utf-16be').decode(u);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(u); } catch { return new TextDecoder('windows-1254').decode(u); }
}
/* İçeriği genişliğe sığdırır; iki parmak ve düğmelerle büyütür. */
export function zoomable(host, content, bar, signal, { width, changed, max = 6 } = {}) {
  let z = 1;
  const W = () => width?.() || content.scrollWidth || 1;
  const fitZ = () => Math.min(1, (host.clientWidth - 2) / W());
  const set = (n, cx = host.clientWidth / 2, cy = host.clientHeight / 2) => {
    n = Math.max(0.1, Math.min(max, n)); const f = n / z;
    const x = (host.scrollLeft + cx) * f - cx, y = (host.scrollTop + cy) * f - cy;
    z = n; content.style.zoom = z; host.scrollLeft = x; host.scrollTop = y; changed?.(z);
  };
  const b = (t, i, f) => el('button', { type: 'button', title: t, 'aria-label': t, onclick: f }, icon(i));
  bar.append(b('Küçült', 'minus', () => set(z / 1.25)), b('Büyüt', 'plus', () => set(z * 1.25)), b('Genişliğe sığdır', 'fit', () => set(fitZ())));
  let g = null;
  const mid = (t) => { const r = host.getBoundingClientRect(); return [(t[0].clientX + t[1].clientX) / 2 - r.left, (t[0].clientY + t[1].clientY) / 2 - r.top, Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY)]; };
  host.addEventListener('touchstart', (e) => { if (e.touches.length === 2) { const [x, y, d] = mid(e.touches); g = { x, y, d, f: 1 }; const r = content.getBoundingClientRect(), h = host.getBoundingClientRect(); content.style.transformOrigin = `${(x + h.left - r.left) / z}px ${(y + h.top - r.top) / z}px`; } }, { passive: true, signal });
  host.addEventListener('touchmove', (e) => { if (g && e.touches.length === 2) { e.preventDefault(); g.f = mid(e.touches)[2] / g.d; content.style.transform = `scale(${g.f})`; } }, { passive: false, signal });
  host.addEventListener('touchend', () => { if (g) { content.style.transform = ''; const { x, y, f } = g; g = null; set(z * f, x, y); } }, { signal });
  host.addEventListener('wheel', (e) => { if (e.ctrlKey) { e.preventDefault(); const r = host.getBoundingClientRect(); set(z * Math.exp(-e.deltaY * 0.01), e.clientX - r.left, e.clientY - r.top); } }, { passive: false, signal });
  set(fitZ());
  return { set, get z() { return z; }, fit: () => set(fitZ()) };
}
