// Word, PowerPoint, PDF, e-posta, resim, metin ve eski Office biçimleri.
import { el, icon, zoomable, decodeText, askPassword, bytes } from './ui.js';

export async function openDocx(file, host, bar, signal, note) {
  const { parseAsync, renderDocument } = await import('./vendor/docx-preview.js');
  const opt = { renderAltChunks: false, experimental: true, useBase64URL: false, renderComments: false, ignoreLastRenderedPageBreak: false };
  const nodes = await renderDocument(await parseAsync(await file.arrayBuffer(), opt), opt);
  const stage = el('div', { class: 'stage paper' }); stage.append(...nodes); host.append(stage); safeLinks(stage);
  zoomable(host, stage, bar, signal, { width: () => Math.max(...[...stage.querySelectorAll('section')].map((s) => s.offsetWidth), 300) + 24 });
}
export async function openPptx(file, host, bar, signal) {
  const { PptxViewer, RECOMMENDED_ZIP_LIMITS } = await import('./vendor/pptx-renderer.js');
  const stage = el('div', { class: 'stage slides' }); stage.style.width = Math.min(1100, host.clientWidth - 24) + 'px'; host.append(stage);
  const v = await PptxViewer.open(await file.arrayBuffer(), stage, { zipLimits: RECOMMENDED_ZIP_LIMITS, externalMedia: 'block', pdfjs: false, fitMode: 'contain', lazyMedia: true, lazySlides: true, scrollContainer: host, listOptions: { windowed: true, initialSlides: 3, batchSize: 3 } });
  signal.addEventListener('abort', () => v.destroy?.()); safeLinks(stage);
  zoomable(host, stage, bar, signal, { width: () => stage.offsetWidth + 24 });
}
/* Belgedeki bağlantılar yalnızca http(s) ve sayfa içi ise çalışır, yeni sekmede açılır. */
function safeLinks(root) {
  root.addEventListener('click', (e) => {
    const a = e.target.closest?.('a'); if (!a) return;
    const h = a.getAttribute('href') || '';
    if (h.startsWith('#')) { e.preventDefault(); const t = h.length > 1 && root.querySelector('#' + CSS.escape(h.slice(1))); t?.scrollIntoView(); return; }
    if (!/^https?:/i.test(h)) { e.preventDefault(); return; }
    a.target = '_blank'; a.rel = 'noopener noreferrer';
  }, true);
}

export async function openPdf(file, host, bar, signal, note) {
  const lib = await import('./vendor/pdf.min.mjs');
  lib.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdf.worker.min.mjs', import.meta.url).href;
  const task = lib.getDocument({ data: await file.arrayBuffer(), enableXfa: false, isEvalSupported: false, standardFontDataUrl: new URL('./vendor/fonts/', import.meta.url).href, wasmUrl: new URL('./vendor/pdfwasm/', import.meta.url).href });
  let tries = 0, gaveUp = false;
  task.onPassword = async (give) => { const p = await askPassword(tries++ ? 'Parola yanlış. Yeniden dene.' : 'Bu PDF parola korumalı.'); if (p == null) { gaveUp = true; task.destroy(); } else give(p); };
  let pdf; try { pdf = await task.promise; } catch (e) { throw new Error(gaveUp ? 'Parola girilmedi, PDF açılmadı.' : 'PDF okunamadı. Dosya bozuk olabilir.'); }
  signal.addEventListener('abort', () => task.destroy());
  const stage = el('div', { class: 'stage pdf' }), first = (await pdf.getPage(1)).getViewport({ scale: 1 });
  const base = Math.min(900, Math.max(320, host.clientWidth - 24)), count = el('output', { class: 'count' }, `1 / ${pdf.numPages}`);
  bar.append(count); host.append(stage);
  const pages = Array.from({ length: pdf.numPages }, (_, i) => { const d = el('div', { class: 'page' }); d.style.width = base + 'px'; d.style.aspectRatio = first.width / first.height; d._n = i + 1; stage.append(d); return d; });
  let Z = 1; const near = new Set();
  async function draw(d) {
    const key = Z; if (d._z === key) return; d._z = key;
    try {
      const p = await pdf.getPage(d._n), v1 = p.getViewport({ scale: 1 }); d.style.aspectRatio = v1.width / v1.height;
      // çok büyük paftalarda bellek taşmasın diye tuval 16 milyon pikselle sınırlı
      let s = base / v1.width * Math.max(1, Z) * Math.min(devicePixelRatio || 1, 2.5); s = Math.min(s, Math.sqrt(16e6 / (v1.width * v1.height)));
      const vp = p.getViewport({ scale: s }), c = el('canvas', { width: Math.ceil(vp.width), height: Math.ceil(vp.height) });
      d._t?.cancel(); d._t = p.render({ canvas: c, viewport: vp }); await d._t.promise;
      if (d._z === key) d.replaceChildren(c);
    } catch (e) { if (e?.name !== 'RenderingCancelledException') { d.textContent = 'Bu sayfa çizilemedi.'; } else if (d._z === key) d._z = null; }
  }
  const io = new IntersectionObserver((es) => es.forEach((e) => { const d = e.target; if (e.isIntersecting) { near.add(d); draw(d); } else { near.delete(d); if (near.size) { d.replaceChildren(); d._z = null; d._t?.cancel(); } } }), { root: host, rootMargin: '120% 0px' });
  pages.forEach((p) => io.observe(p));
  host.addEventListener('scroll', () => { const y = host.getBoundingClientRect().top + host.clientHeight / 3; const p = [...near].filter((d) => d.getBoundingClientRect().top <= y).sort((a, b) => b._n - a._n)[0]; if (p) count.textContent = `${p._n} / ${pdf.numPages}`; }, { signal, passive: true });
  signal.addEventListener('abort', () => io.disconnect());
  let t; zoomable(host, stage, bar, signal, { width: () => base + 24, changed: (z) => { clearTimeout(t); t = setTimeout(() => { Z = z; near.forEach(draw); }, 200); } });
}

/* ---------- resim ve medya ---------- */
export async function openImage(file, ext, host, bar, signal) {
  const stage = el('div', { class: 'stage img' });
  if (ext === 'tif' || ext === 'tiff') {
    const { default: UTIF } = await import('./vendor/utif.js'), buf = await file.arrayBuffer(), ifds = UTIF.decode(buf).filter((i) => i.t256);
    for (const i of ifds.slice(0, 100)) {
      if (i.t256[0] * i.t257[0] > 1.5e8) throw new Error('Bu TIFF tarayıcıda açılamayacak kadar büyük.');
      UTIF.decodeImage(buf, i, ifds); const c = el('canvas', { width: i.width, height: i.height });
      c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(UTIF.toRGBA8(i)), i.width, i.height), 0, 0); stage.append(c);
    }
    host.append(stage);
  } else {
    // SVG de <img> içinde açılır; içindeki komutlar çalışmaz, dışarı bağlanamaz
    const url = URL.createObjectURL(ext === 'svg' ? new Blob([file], { type: 'image/svg+xml' }) : file), img = el('img', { alt: file.name });
    signal.addEventListener('abort', () => URL.revokeObjectURL(url)); img.src = url; stage.append(img); host.append(stage);
    try { await img.decode(); } catch { if (!img.naturalWidth) throw new Error('Bu resim türü tarayıcıda açılamıyor.'); }
    if (ext === 'svg' && img.naturalWidth < 600) img.style.width = '900px';
  }
  zoomable(host, stage, bar, signal, { width: () => Math.max(...[...stage.children].map((c) => c.offsetWidth)) + 24, max: 20 });
}
export function openMedia(file, kind, host, signal) {
  const url = URL.createObjectURL(file); signal.addEventListener('abort', () => URL.revokeObjectURL(url));
  const m = el(kind, { controls: true, playsinline: true }); m.src = url; host.append(el('div', { class: 'media' }, m));
  m.addEventListener('error', () => m.replaceWith(el('p', {}, 'Bu medya türü tarayıcıda oynatılamıyor.')));
}

/* ---------- metin ---------- */
export async function openText(file, host, note) {
  if (file.size > 5e6) note('Dosya büyük; ilk 5 MB gösteriliyor.');
  host.append(el('pre', { class: 'text' }, decodeText(await file.slice(0, 5e6).arrayBuffer())));
}
const paper = (host, ...kids) => host.append(el('article', { class: 'prose' }, ...kids));
const paras = (s) => s.split(/\n/).map((l) => el('p', {}, l));

export async function openRtf(file, host, note) {
  const s = new TextDecoder('latin1').decode(await file.arrayBuffer());
  let cp = +/\\ansicpg(\d+)/.exec(s)?.[1] || 1254, out = '', skip = 0, uc = 1, eat = 0; const st = [];
  let dec; try { dec = new TextDecoder('windows-' + cp); } catch { dec = new TextDecoder('windows-1254'); }
  const DROP = /^(fonttbl|colortbl|stylesheet|info|pict|object|header\w?|footer\w?|generator|themedata|colorschememapping|datastore|latentstyles|listtable|listoverridetable|rsidtbl|xmlnstbl|fldinst|bkmkstart|bkmkend|mmathPr)$/;
  const re = /\\([a-z]+)(-?\d+)? ?|\\'([0-9a-f]{2})|\\(\*)|\\([^a-z'*])|([{}])|([^\\{}\r\n]+)|[\r\n]+/gi;
  for (const m of s.matchAll(re)) {
    if (m[6] === '{') { st.push([skip, uc]); continue; }
    if (m[6] === '}') { [skip, uc] = st.pop() || [0, 1]; continue; }
    if (m[4]) { skip = 1; continue; }
    if (m[1]) {
      const w = m[1]; if (DROP.test(w)) skip = 1; if (skip) continue;
      if (w === 'par' || w === 'line' || w === 'sect' || w === 'row') out += '\n'; else if (w === 'tab' || w === 'cell') out += '\t';
      else if (w === 'uc') uc = +m[2]; else if (w === 'u') { out += String.fromCharCode((+m[2] + 65536) % 65536); eat = uc; }
      continue;
    }
    if (skip) continue;
    if (m[3]) { if (eat) { eat--; continue; } out += dec.decode(new Uint8Array([parseInt(m[3], 16)])); }
    else if (m[5]) out += m[5] === '~' ? '\u00a0' : /[\\{}]/.test(m[5]) ? m[5] : '';
    else if (m[7]) { const t = m[7].slice(eat); eat = 0; out += t; }
  }
  note('RTF dosyasının yalnızca metni gösteriliyor.'); paper(host, ...paras(out));
}

/* Eski .doc: metin parça tablosundan okunur */
export async function openDoc(file, host, note) {
  const { default: CFB } = await import('./vendor/cfb.js'); let c;
  try { c = CFB.read(new Uint8Array(await file.arrayBuffer()), { type: 'array' }); } catch { return openRtfOrText(file, host, note); }
  const find = (n) => { const e = CFB.find(c, n); return e && new Uint8Array(e.content); }, W = find('WordDocument');
  if (!W) throw new Error(find('EncryptedPackage') ? 'Bu belge parola korumalı. Parolalı Office dosyaları henüz açılamıyor.' : 'Word belgesi okunamadı.');
  const v = new DataView(W.buffer, W.byteOffset, W.byteLength), fl = v.getUint16(10, true);
  if (fl & 0x100) throw new Error('Bu belge parola korumalı. Parolalı Office dosyaları henüz açılamıyor.');
  const T = find(fl & 0x200 ? '1Table' : '0Table'); if (!T) throw new Error('Bu Word sürümü okunamıyor.');
  const t = new DataView(T.buffer, T.byteOffset, T.byteLength), n = v.getUint32(0x4c, true); let p = v.getUint32(0x1a2, true); const end = p + v.getUint32(0x1a6, true);
  let s = ''; const l1 = new TextDecoder('windows-1252'), u16 = new TextDecoder('utf-16le');
  while (p < end && t.getUint8(p) === 1) p += 3 + t.getUint16(p + 1, true);
  if (t.getUint8(p) !== 2) throw new Error('Word belgesi okunamadı.');
  const len = t.getUint32(p + 1, true), k = (len - 4) / 12; p += 5;
  for (let i = 0; i < k && s.length < n; i++) {
    const a = t.getUint32(p + 4 * i, true), b = t.getUint32(p + 4 * i + 4, true), fc = t.getUint32(p + 4 * (k + 1) + 8 * i + 2, true), o = fc & 0x3fffffff;
    s += fc & 0x40000000 ? l1.decode(W.subarray(o / 2, o / 2 + b - a)) : u16.decode(W.subarray(o, o + 2 * (b - a)));
  }
  s = s.slice(0, n).replace(/\x13[^\x13\x14\x15]*\x14/g, '').replace(/\x13[^\x15]*\x15/g, '').replace(/[\x14\x15\x01\x08\x02\x05]/g, '').replace(/\x07\x07/g, '\n').replace(/\x07/g, '\t').replace(/[\r\x0b\x0c]/g, '\n').replace(/\x1e/g, '-').replace(/\x1f/g, '');
  note('Eski .doc biçiminin yalnızca metni gösteriliyor; tablo çizgileri, resimler ve sayfa düzeni görünmez.'); paper(host, ...paras(s));
}
const openRtfOrText = async (f, h, n) => /^\{\\rtf/.test(await f.slice(0, 6).text()) ? openRtf(f, h, n) : openHtml(f, h, n);
export async function openPpt(file, host, note) {
  const { default: CFB } = await import('./vendor/cfb.js'); let e;
  try { e = CFB.find(CFB.read(new Uint8Array(await file.arrayBuffer()), { type: 'array' }), 'PowerPoint Document'); } catch { /* aşağıda bildirilir */ }
  if (!e) throw new Error('Sunu okunamadı. Dosya bozuk ya da parola korumalı olabilir.');
  const b = new Uint8Array(e.content), v = new DataView(b.buffer, b.byteOffset, b.byteLength), slides = [], outline = []; let cur;
  const walk = (p, end, inSlide, depth) => { while (p + 8 <= end && depth < 20) {
    const vi = v.getUint16(p, true), ty = v.getUint16(p + 2, true), ln = v.getUint32(p + 4, true), q = p + 8, z = Math.min(end, q + ln);
    if (ty === 4080 && vi >> 4 === 0) { let o; const old = cur; cur = null; for (let i = q; i + 8 <= z;) { const tt = v.getUint16(i + 2, true), l = v.getUint32(i + 4, true); if (tt === 1011) outline.push(o = []); else if ((tt === 4000 || tt === 4008) && o) o.push(txt(tt, i + 8, l)); i += 8 + l; } cur = old; }
    else if (ty === 1006) { slides.push(cur = []); walk(q, z, true, depth + 1); cur = null; }
    else if ((ty === 4000 || ty === 4008) && cur) cur.push(txt(ty, q, ln));
    else if ((vi & 15) === 15 && ty !== 1016 && ty !== 1008) walk(q, z, inSlide, depth + 1);
    p = q + ln; } };
  const txt = (ty, q, l) => new TextDecoder(ty === 4000 ? 'utf-16le' : 'windows-1252').decode(b.subarray(q, q + l)).replace(/[\r\x0b]/g, '\n');
  walk(0, b.length, false, 0);
  const n = Math.max(slides.length, outline.length); if (!n) throw new Error('Sunuda okunabilir metin bulunamadı.');
  note('Eski .ppt biçiminin yalnızca metni gösteriliyor; görseller ve düzen görünmez.');
  paper(host, ...Array.from({ length: n }, (_, i) => el('section', {}, el('h2', {}, `Slayt ${i + 1}`), ...[...new Set([...(outline[i] || []), ...(slides[i] || [])])].flatMap(paras))));
}

/* ODT ve ODP: içerik basitleştirilmiş düzenle gösterilir */
export async function openOdf(file, host, note, bar, signal) {
  const { default: JSZip } = await import('./vendor/jszip.js'), z = await JSZip.loadAsync(file), x = await z.file('content.xml')?.async('string');
  if (!x) throw new Error('Belge okunamadı.');
  const body = new DOMParser().parseFromString(x, 'application/xml').getElementsByTagNameNS('*', 'body')[0], urls = [];
  signal.addEventListener('abort', () => urls.forEach(URL.revokeObjectURL));
  const conv = async (n) => {
    if (n.nodeType === 3) return [document.createTextNode(n.data)]; if (n.nodeType !== 1) return [];
    const k = async () => { const o = []; for (const c of n.childNodes) o.push(...await conv(c)); return o; };
    switch (n.localName) {
      case 'p': return [el('p', {}, ...await k())]; case 'h': return [el('h' + Math.min(4, 1 + (+n.getAttribute('text:outline-level') || 1)), {}, ...await k())];
      case 'list': return [el('ul', {}, ...await k())]; case 'list-item': return [el('li', {}, ...await k())];
      case 'table': return [el('table', {}, el('tbody', {}, ...await k()))]; case 'table-row': return [el('tr', {}, ...await k())];
      case 'table-cell': return [el('td', { colspan: n.getAttribute('table:number-columns-spanned'), rowspan: n.getAttribute('table:number-rows-spanned') }, ...await k())];
      case 'tab': return [document.createTextNode('\t')]; case 's': return [document.createTextNode(' '.repeat(Math.min(200, +n.getAttribute('text:c') || 1)))]; case 'line-break': return [el('br')];
      case 'page': return [el('section', {}, el('h2', {}, n.getAttribute('draw:name') || 'Slayt'), ...await k())];
      case 'image': { const f = z.file(n.getAttribute('xlink:href') || ''); if (!f) return []; const u = URL.createObjectURL(new Blob([await f.async('uint8array')], { type: /\.svg$/i.test(f.name) ? 'image/svg+xml' : '' })); urls.push(u); return [el('img', { src: u, alt: '' })]; }
      case 'annotation': case 'tracked-changes': case 'notes': case 'sequence-decls': case 'covered-table-cell': return [];
      default: return k();
    }
  };
  note('OpenDocument dosyası sade düzenle gösteriliyor; sayfa düzeni aslından farklı olabilir.'); paper(host, ...await conv(body));
}

/* ---------- e-posta ve HTML ---------- */
async function cleanHtml(html, inline = {}) {
  const { default: P } = await import('./vendor/dompurify.js'); let blocked = 0;
  // DOMParser belgesi etkisizdir: resim yüklemez, komut çalıştırmaz
  const d = new DOMParser().parseFromString(P.sanitize(html, { WHOLE_DOCUMENT: true, FORBID_TAGS: ['form', 'input', 'button', 'textarea', 'select', 'iframe', 'object', 'embed', 'link', 'meta', 'base', 'audio', 'video', 'source'], ALLOW_UNKNOWN_PROTOCOLS: true }), 'text/html');
  const css = (s) => s.replace(/@import[^;]*;?/gi, '').replace(/url\(\s*(['"]?)(?!data:)[^)]*\)/gi, () => { blocked++; return 'none'; }).replace(/image-set\([^)]*\)/gi, 'none').replace(/position\s*:\s*fixed/gi, 'position:absolute');
  d.querySelectorAll('style').forEach((s) => { s.textContent = css(s.textContent); });
  d.querySelectorAll('*').forEach((n) => {
    if (n.hasAttribute('style')) n.setAttribute('style', css(n.getAttribute('style')));
    for (const a of ['src', 'srcset', 'background', 'poster', 'xlink:href']) if (n.hasAttribute(a)) { const v = n.getAttribute(a); if (/^cid:/i.test(v) && inline[v.slice(4)]) n.setAttribute(a, inline[v.slice(4)]); else if (!/^(data:image\/|#)/i.test(v)) { n.removeAttribute(a); blocked++; } }
  });
  const hostEl = el('div'), sh = hostEl.attachShadow({ mode: 'open' }); sh.append(document.importNode(d.documentElement, true)); safeLinks(sh);
  return { node: el('div', { class: 'html' }, hostEl), blocked };
}
export async function openHtml(file, host, note) {
  const { node, blocked } = await cleanHtml(decodeText(await file.arrayBuffer())); host.append(node);
  note(blocked ? 'Komutlar ve dışarıdan yüklenen içerik güvenlik için kapatıldı.' : 'Sayfadaki komutlar güvenlik için çalıştırılmıyor.');
}
export async function openMail(file, ext, host, note, openFile, signal) {
  const buf = await file.arrayBuffer(); let m; const urls = [];
  if (ext === 'msg') {
    const { default: MsgReader } = await import('./vendor/msgreader.js'), r = new MsgReader(buf), d = r.getFileData(); if (d.error) throw new Error('E-posta okunamadı.');
    m = { from: [d.senderName, d.senderSmtpAddress || d.senderEmail].filter(Boolean).join(' '), to: (d.recipients || []).map((x) => x.name || x.smtpAddress || x.email).join(', '), subject: d.subject, date: d.messageDeliveryTime || d.clientSubmitTime, text: d.body, html: d.bodyHtml || (d.html ? decodeText(d.html) : ''),
      att: (d.attachments || []).map((a) => { const g = r.getAttachment(a); return { name: a.fileName || g.fileName || 'ek', data: g.content, cid: a.pidContentId, type: a.attachMimeTag }; }) };
  } else {
    const { default: PostalMime } = await import('./vendor/postal-mime.js'), d = await PostalMime.parse(buf), ad = (a) => a ? [a.name, a.address].filter(Boolean).join(' ') : '';
    m = { from: ad(d.from), to: (d.to || []).map(ad).join(', '), subject: d.subject, date: d.date, text: d.text, html: d.html, att: d.attachments.map((a) => ({ name: a.filename || 'ek', data: a.content, cid: a.contentId?.replace(/[<>]/g, ''), type: a.mimeType })) };
  }
  const inline = {}; for (const a of m.att) if (a.cid && /^image\/(png|jpe?g|gif|webp|bmp)$/i.test(a.type || '')) { const u = URL.createObjectURL(new Blob([a.data], { type: a.type })); urls.push(u); inline[a.cid] = u; }
  signal.addEventListener('abort', () => urls.forEach(URL.revokeObjectURL));
  const when = m.date && !isNaN(new Date(m.date)) ? new Date(m.date).toLocaleString('tr-TR', { dateStyle: 'long', timeStyle: 'short' }) : '';
  host.append(el('header', { class: 'mail' }, el('h2', {}, m.subject || '(konu yok)'), el('p', {}, `Kimden: ${m.from || '-'}`), el('p', {}, `Kime: ${m.to || '-'}`), when && el('p', {}, when),
    m.att.length ? el('div', { class: 'atts' }, ...m.att.map((a) => el('button', { type: 'button', onclick: () => openFile(new File([a.data], a.name)) }, icon('file'), `${a.name} (${bytes(a.data?.byteLength ?? a.data?.length ?? 0)})`))) : null));
  if (m.html) { const { node, blocked } = await cleanHtml(m.html, inline); host.append(node); if (blocked) note('Dışarıdan yüklenen resimler kapatıldı; gönderen, iletiyi açtığını bu yolla öğrenemez.'); }
  else host.append(el('pre', { class: 'text' }, m.text || ''));
}
