// Tablo dosyalarını ayrı bir işçide okur; bozuk ya da kötü niyetli dosya ana sayfayı etkilemez.
import XLSX from './vendor/xlsx.js';
import JSZip from './vendor/jszip.js';
let wb, map = {}, zip;
const decode = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&amp;/g, '&');
const p2 = (n) => String(n).padStart(2, '0');
// Kütüphanenin biçimleyemediği noktalı Türkçe tarih biçimleri
function dateText(k) {
  const d = XLSX.SSF.parse_date_code(k.v), z = String(k.z).toLowerCase(); if (!d) return String(k.v);
  const day = /[dy]/.test(z) || !/[hs]/.test(z), time = /h/.test(z) ? `${p2(d.H)}:${p2(d.M)}${/s/.test(z) ? ':' + p2(d.S) : ''}` : '';
  return [day ? `${p2(d.d)}.${p2(d.m)}.${d.y}` : '', time].filter(Boolean).join(' ');
}
self.onmessage = async ({ data }) => {
  try {
    if (data.open) {
      const o = { cellStyles: true, cellFormula: true, cellHTML: false, sheetStubs: true, dateNF: 'dd.mm.yyyy' };
      wb = data.text != null ? XLSX.read(data.text, { ...o, type: 'string', raw: true }) : XLSX.read(data.buffer, { ...o, type: 'array' });
      let styles, theme;
      if (data.ooxml) try {
        zip = await JSZip.loadAsync(data.buffer);
        const get = (p) => zip.file(p)?.async('string');
        styles = await get('xl/styles.xml'); theme = await get('xl/theme/theme1.xml');
        const rels = {}, r = await get('xl/_rels/workbook.xml.rels') || '', w = await get('xl/workbook.xml') || '';
        for (const m of r.matchAll(/<Relationship\s[^>]*>/g)) rels[/\bId="([^"]*)"/.exec(m[0])?.[1]] = /Target="([^"]*)"/.exec(m[0])?.[1];
        for (const m of w.matchAll(/<sheet\s[^>]*>/g)) { const t = rels[/r:id="([^"]*)"/.exec(m[0])?.[1]]; if (t) map[decode(/\bname="([^"]*)"/.exec(m[0])[1])] = t.startsWith('/') ? t.slice(1) : 'xl/' + t; }
      } catch { /* biçim okunamazsa değerler yine gösterilir */ }
      const vis = wb.Workbook?.Sheets || [];
      self.postMessage({ id: data.id, sheets: wb.SheetNames.map((name, i) => ({ name, hidden: !!vis[i]?.Hidden })), styles, theme });
      return;
    }
    const ws = wb.Sheets[data.sheet], ref = ws?.['!ref'];
    if (!ref) { self.postMessage({ id: data.id, empty: true }); return; }
    const R = XLSX.utils.decode_range(ref), xf = new Map();
    let drawings = false, freeze;
    const p = map[data.sheet];
    if (p && zip) {
      const x = await zip.file(p)?.async('string') || '';
      for (const m of x.matchAll(/<c\s([^>]*?)\/?>/g)) { const r = /\br="([A-Z]+\d+)"/.exec(m[1]), s = /\bs="(\d+)"/.exec(m[1]); if (r && s) xf.set(r[1], +s[1]); }
      drawings = /<drawing\s/.test(x);
    }
    const cells = [], maxR = Math.min(R.e.r, 199999), maxC = Math.min(R.e.c, 399);
    for (let r = R.s.r; r <= maxR; r++) for (let c = R.s.c; c <= maxC; c++) {
      const a = XLSX.utils.encode_cell({ r, c }), k = ws[a], s = xf.get(a);
      if (!k && s == null) continue;
      let v = '', n = false;
      if (k && k.t !== 'z') {
        n = k.t === 'n'; v = k.w ?? (k.v == null ? '' : n && k.z && XLSX.SSF.is_date(String(k.z)) ? dateText(k) : String(k.v));
        if (n && !XLSX.SSF.is_date(String(k.z || ''))) v = v.replace(/[.,]/g, (q) => q === '.' ? ',' : '.');
        if (k.t === 'b') v = k.v ? 'DOĞRU' : 'YANLIŞ';
      }
      if (v !== '' || s != null || k?.f) cells.push([r, c, v, n ? 1 : k?.t === 'b' || k?.t === 'e' ? 2 : 0, s ?? -1, k?.f || '', k?.l?.Target || '', k?.c?.map((q) => q.t).join('\n') || '']);
    }
    let last = -1; for (const c of cells) if (c[2] !== '' || c[5]) last = Math.max(last, c[0]);
    for (const m of ws['!merges'] || []) if (m.s.r <= last) last = Math.max(last, m.e.r);
    self.postMessage({ id: data.id, cells: cells.filter((c) => c[0] <= last + 1), rows: Math.min(maxR, last + 1), cols: maxC, merges: ws['!merges'] || [], drawings,
      cut: maxR < R.e.r || maxC < R.e.c, w: (ws['!cols'] || []).slice(0, 400).map((c) => c && (c.hidden ? 0 : c.wpx)), h: (ws['!rows'] || []).map((c) => c && (c.hidden ? 0 : c.hpx)) });
  } catch (e) { self.postMessage({ id: data.id, error: String(e?.message || e) }); }
};
