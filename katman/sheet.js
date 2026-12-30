// Excel, ODS ve CSV tabloları.
import { el, decodeText, zoomable, askPassword } from './ui.js';

const kids = (n, name) => n ? [...n.children].filter((c) => !name || c.localName === name) : [];
const kid = (n, name) => kids(n, name)[0];
const INDEXED = ['000000', 'FFFFFF', 'FF0000', '00FF00', '0000FF', 'FFFF00', 'FF00FF', '00FFFF', '000000', 'FFFFFF', 'FF0000', '00FF00', '0000FF', 'FFFF00', 'FF00FF', '00FFFF', '800000', '008000', '000080', '808000', '800080', '008080', 'C0C0C0', '808080', '9999FF', '993366', 'FFFFCC', 'CCFFFF', '660066', 'FF8080', '0066CC', 'CCCCFF', '000080', 'FF00FF', 'FFFF00', '00FFFF', '800080', '800000', '008080', '0000FF', '00CCFF', 'CCFFFF', 'CCFFCC', 'FFFF99', '99CCFF', 'FF99CC', 'CC99FF', 'FFCC99', '3366FF', '33CCCC', '99CC00', 'FFCC00', 'FF9900', 'FF6600', '666699', '969696', '003366', '339966', '003300', '333300', '993300', '993366', '333399', '333333'];
function parseStyles(sx, tx) {
  if (!sx) return [];
  const P = new DOMParser(), S = P.parseFromString(sx, 'application/xml').documentElement;
  const th = tx ? [...P.parseFromString(tx, 'application/xml').getElementsByTagNameNS('*', 'clrScheme')[0]?.children || []].map((c) => c.firstElementChild?.getAttribute('lastClr') || c.firstElementChild?.getAttribute('val') || '000000') : [];
  [th[0], th[1], th[2], th[3]] = [th[1], th[0], th[3], th[2]];
  const color = (n) => {
    if (!n) return null;
    let h = n.getAttribute('rgb')?.slice(-6);
    if (!h && n.hasAttribute('theme')) h = th[+n.getAttribute('theme')];
    if (!h && n.hasAttribute('indexed')) h = INDEXED[+n.getAttribute('indexed')];
    if (!h || !/^[0-9a-f]{6}$/i.test(h)) return null;
    const t = +n.getAttribute('tint') || 0;
    return '#' + [0, 2, 4].map((i) => { const v = parseInt(h.slice(i, i + 2), 16); return Math.round(t < 0 ? v * (1 + t) : v + (255 - v) * t).toString(16).padStart(2, '0'); }).join('');
  };
  const fonts = kids(kid(S, 'fonts')).map((f) => {
    let s = ''; const on = (n) => { const k = kid(f, n); return k && k.getAttribute('val') !== '0'; };
    if (on('b')) s += 'font-weight:700;'; if (on('i')) s += 'font-style:italic;';
    if (on('u') || on('strike')) s += `text-decoration:${on('u') ? 'underline ' : ''}${on('strike') ? 'line-through' : ''};`;
    const c = color(kid(f, 'color')), z = +kid(f, 'sz')?.getAttribute('val'); if (c) s += `color:${c};`; if (z) s += `font-size:${z}pt;`;
    const nm = kid(f, 'name')?.getAttribute('val')?.replace(/[^\p{L}\p{N} -]/gu, ''); if (nm) s += `font-family:"${nm}",Carlito,Arial,sans-serif;`;
    return s;
  });
  const fills = kids(kid(S, 'fills')).map((f) => { const p = kid(f, 'patternFill'), t = p?.getAttribute('patternType'); const c = t && t !== 'none' ? color(kid(p, 'fgColor')) : color(kid(kid(kid(f, 'gradientFill'), 'stop'), 'color')); return c ? `background:${c};` : ''; });
  const W = { hair: '1px dotted', dotted: '1px dotted', dashed: '1px dashed', medium: '2px solid', thick: '3px solid', double: '3px double', mediumDashed: '2px dashed' };
  const borders = kids(kid(S, 'borders')).map((b) => ['left', 'right', 'top', 'bottom'].map((d) => { const k = kid(b, d), t = k?.getAttribute('style'); return t && t !== 'none' ? `border-${d}:${W[t] || '1px solid'} ${color(kid(k, 'color')) || '#000'};` : ''; }).join(''));
  return kids(kid(S, 'cellXfs')).map((x) => {
    const g = (n) => +x.getAttribute(n) || 0, a = kid(x, 'alignment'); let s = (fonts[g('fontId')] || '') + (fills[g('fillId')] || '') + (borders[g('borderId')] || '');
    const h = a?.getAttribute('horizontal'), v = a?.getAttribute('vertical');
    if (h && h !== 'general') s += `text-align:${/center/i.test(h) ? 'center' : h === 'right' ? 'right' : h === 'justify' ? 'justify' : 'left'};`;
    s += `vertical-align:${v === 'center' ? 'middle' : v === 'top' ? 'top' : 'bottom'};`;
    if (a?.getAttribute('wrapText') === '1') s += 'white-space:pre-wrap;overflow-wrap:break-word;';
    const ind = +a?.getAttribute('indent') || 0; if (ind) s += `padding-left:${3 + ind * 9}px;`;
    const rot = +a?.getAttribute('textRotation') || 0; if (rot === 90 || rot === 255) s += `writing-mode:vertical-rl;${rot === 90 ? 'transform:rotate(180deg);' : ''}`;
    return s;
  });
}
const colName = (c) => { let s = ''; for (c++; c; c = Math.floor((c - 1) / 26)) s = String.fromCharCode(65 + (c - 1) % 26) + s; return s; };

export async function openSheet(file, ext, host, bar, signal, note) {
  const w = new Worker(new URL('./sheet-worker.js', import.meta.url), { type: 'module' });
  signal.addEventListener('abort', () => w.terminate());
  let id = 0; const wait = new Map();
  w.onmessage = ({ data }) => { const p = wait.get(data.id); wait.delete(data.id); data.error ? p?.no(new Error(data.error)) : p?.ok(data); };
  w.onerror = (e) => wait.forEach((p) => p.no(new Error(e.message)));
  const call = (m) => new Promise((ok, no) => { wait.set(++id, { ok, no }); w.postMessage({ ...m, id }); });
  const buffer = await file.arrayBuffer(), sig = new Uint8Array(buffer, 0, Math.min(4, buffer.byteLength));
  const csv = ['csv', 'tsv'].includes(ext);
  let info;
  try { info = await call(csv ? { open: true, text: decodeText(buffer) } : { open: true, buffer, ooxml: sig[0] === 0x50 && sig[1] === 0x4b }); }
  catch (e) { throw new Error(/password|encrypt/i.test(e.message) ? 'Bu tablo parola korumalı. Parolalı Office dosyaları henüz açılamıyor.' : 'Tablo okunamadı. Dosya bozuk olabilir.'); }
  const css = parseStyles(info.styles, info.theme);
  if (css.length) {
    // hücre biçimleri tek tek değil sınıf olarak uygulanır
    const sheet = el('style'); sheet.textContent = css.map((s, i) => `.grid td.x${i}{${s}}`).join('\n'); host.append(sheet);
  }
  const tabs = el('nav', { class: 'tabs', 'aria-label': 'Sayfalar' }), line = el('output', { class: 'cellbar' }, 'Hücreye dokununca içeriği ve formülü burada görünür.'), box = el('div', { class: 'gridbox' }), stage = el('div', { class: 'stage' });
  box.append(stage); host.append(line, box, tabs); host.classList.add('sheet');
  const Z = zoomable(box, stage, bar, signal, { width: () => 1 });
  const links = info.sheets.map((s) => el('button', { type: 'button', onclick: () => show(s.name) }, s.name + (s.hidden ? ' (gizli)' : '')));
  tabs.append(...links); let warned = false;
  async function show(name) {
    links.forEach((b, i) => b.setAttribute('aria-current', info.sheets[i].name === name));
    stage.replaceChildren(el('p', { class: 'wait' }, 'Hazırlanıyor'));
    const d = await call({ sheet: name });
    if (d.empty || !d.cells.length) { stage.replaceChildren(el('p', { class: 'wait' }, 'Bu sayfa boş.')); return; }
    if (d.drawings && !warned) { warned = true; note('Bu dosyadaki grafik ve resimler gösterilmiyor, yalnızca hücreler görünür.'); }
    if (d.cut) note('Sayfa çok büyük; ilk 200.000 satır ve 400 sütun gösteriliyor.');
    let cols = 0; const byRow = new Map();
    for (const c of d.cells) { if (c[2] !== '' || c[5] || /background|border/.test(css[c[4]] || '')) cols = Math.max(cols, c[1]); if (!byRow.has(c[0])) byRow.set(c[0], new Map()); byRow.get(c[0]).set(c[1], c); }
    const covered = new Set(), span = new Map();
    for (const m of d.merges) { if (m.e.r - m.s.r > 5000) continue; cols = Math.max(cols, Math.min(m.e.c, d.cols)); span.set(m.s.r + ',' + m.s.c, m); for (let r = m.s.r; r <= m.e.r; r++) for (let c = m.s.c; c <= m.e.c; c++) if (r !== m.s.r || c !== m.s.c) covered.add(r + ',' + c); }
    const shown = []; for (let c = 0; c <= cols; c++) if (d.w[c] !== 0) shown.push(c);
    const wd = (c) => Math.max(20, d.w[c] || 72), body = el('tbody');
    const t = el('table', { class: 'grid' }, el('colgroup', {}, el('col', { style: 'width:44px' }), ...shown.map((c) => el('col', { style: `width:${wd(c)}px` }))),
      el('thead', {}, el('tr', {}, el('th'), ...shown.map((c) => el('th', {}, colName(c))))), body);
    t.style.width = 44 + shown.reduce((a, c) => a + wd(c), 0) + 'px';
    let next = 0;
    const more = el('button', { type: 'button', class: 'more', onclick: () => fill() }, 'Sonraki 1000 satırı göster');
    const fill = () => {
      const f = document.createDocumentFragment(), end = Math.min(d.rows + 1, next + 1000);
      for (let r = next; r < end; r++) {
        if (d.h[r] === 0) continue;
        const tr = el('tr', {}, el('th', {}, String(r + 1))); if (d.h[r]) tr.style.height = d.h[r] + 'px';
        const row = byRow.get(r);
        for (const c of shown) {
          const k = r + ',' + c; if (covered.has(k)) continue;
          const v = row?.get(c), td = document.createElement('td');
          if (v) { td.textContent = v[2]; td.className = (v[4] >= 0 ? 'x' + v[4] : '') + (v[3] === 1 ? ' n' : v[3] === 2 ? ' m' : ''); td._c = v; if (v[7]) td.classList.add('note'); }
          const m = span.get(k); if (m) { td.colSpan = shown.filter((q) => q >= m.s.c && q <= m.e.c).length || 1; let n = 0; for (let q = m.s.r; q <= m.e.r; q++) if (d.h[q] !== 0) n++; td.rowSpan = n || 1; }
          tr.append(td);
        }
        f.append(tr);
      }
      body.append(f); next = end; more.hidden = next > d.rows;
    };
    fill(); let sel;
    t.addEventListener('click', (e) => { const td = e.target.closest('td'); if (!td) return; sel?.classList.remove('sel'); sel = td; td.classList.add('sel'); const v = td._c; line.textContent = v ? `${colName(v[1])}${v[0] + 1}:  ${v[2]}${v[5] ? `   =${v[5]}` : ''}${v[6] ? `   Bağlantı: ${v[6]}` : ''}${v[7] ? `   Not: ${v[7]}` : ''}` : ''; });
    stage.replaceChildren(t, more); box.scrollTo(0, 0); if (innerWidth < 600 && Z.z === 1) Z.set(0.85);
    box.scrollTo(0, 0);
  }
  await show((info.sheets.find((s) => !s.hidden) || info.sheets[0]).name);
}
