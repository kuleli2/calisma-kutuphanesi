// Dosya türünü belirler ve uygun görüntüleyiciye verir. Dosyalar cihazdan çıkmaz.
import { el, icon, bytes, save, badge } from './ui.js';

const $ = (i) => document.getElementById(i);
const home = $('home'), viewer = $('viewer'), title = $('title'), tools = $('tools'), notes = $('notes');
const stack = [], recent = []; let ctl;

const TEXT = 'txt log md json xml yml yaml ini cfg conf js mjs ts jsx tsx css scss py java c h cpp hpp cs php rb go rs sh bat ps1 sql kml gpx ics vcf lsp scr gcode nc srt tex toml properties env'.split(' ');
const EXT = {
  docx: 'docx', docm: 'docx', dotx: 'docx', doc: 'doc', dot: 'doc', rtf: 'rtf', odt: 'odf', odp: 'odf',
  xlsx: 'sheet', xlsm: 'sheet', xltx: 'sheet', xlsb: 'sheet', xls: 'sheet', ods: 'sheet', csv: 'sheet', tsv: 'sheet',
  pptx: 'pptx', pptm: 'pptx', ppsx: 'pptx', potx: 'pptx', ppt: 'ppt', pps: 'ppt', pdf: 'pdf', dwg: 'cad', dxf: 'cad', dwt: 'cad', dws: 'cad',
  zip: 'zip', cbz: 'zip', kmz: 'zip', jar: 'zip', rar: 'rar', cbr: 'rar', '7z': 'arc', tar: 'arc', tgz: 'arc', tbz2: 'arc', txz: 'arc', bz2: 'arc', xz: 'arc', iso: 'arc', cab: 'arc', cpio: 'arc', gz: 'gz',
  jpg: 'img', jpeg: 'img', png: 'img', gif: 'img', webp: 'img', bmp: 'img', avif: 'img', svg: 'img', ico: 'img', tif: 'img', tiff: 'img', heic: 'img',
  mp4: 'video', webm: 'video', mov: 'video', m4v: 'video', mp3: 'audio', wav: 'audio', ogg: 'audio', m4a: 'audio', flac: 'audio', opus: 'audio', eml: 'mail', msg: 'mail', html: 'html', htm: 'html',
};
/* Uzantı yanlış ya da eksik olabilir; ilk baytlar da kontrol edilir. */
async function detect(file) {
  let ext = /\.([a-z0-9]{1,10})$/i.exec(file.name)?.[1].toLowerCase() || '';
  const u = new Uint8Array(await file.slice(0, 600).arrayBuffer()), s = String.fromCharCode(...u.subarray(0, 300)), is = (x) => s.startsWith(x);
  if (/\.tar\.(gz|bz2|xz)$/i.test(file.name)) return ['arc', ext];
  if (is('%PDF-')) return ['pdf', 'pdf'];
  if (/^AC10\d\d/.test(s)) return ['cad', 'dwg'];
  if (is('Rar!\x1a\x07')) return ['rar', 'rar'];
  if (is("7z\xbc\xaf'\x1c")) return ['arc', '7z'];
  if (is('\x89PNG')) return ['img', 'png']; if (is('\xff\xd8\xff')) return ['img', 'jpg']; if (is('GIF8')) return ['img', 'gif'];
  if (is('II*\0') || is('MM\0*')) return ['img', 'tif'];
  if (is('{\\rtf')) return ['rtf', 'rtf'];
  if (is('PK\x03\x04') || is('PK\x05\x06')) {
    if (['docx', 'sheet', 'pptx', 'odf', 'zip'].includes(EXT[ext]) && !['csv', 'tsv', 'xls'].includes(ext)) return [EXT[ext], ext];
    try {
      const { default: Z } = await import('./vendor/jszip.js'), z = await Z.loadAsync(file);
      if (z.file('word/document.xml')) return ['docx', 'docx']; if (z.file(/^xl\/workbook\./)[0]) return ['sheet', 'xlsx']; if (z.file('ppt/presentation.xml')) return ['pptx', 'pptx'];
    } catch { /* arşiv olarak denenir */ }
    return ['zip', 'zip'];
  }
  if (is('\xd0\xcf\x11\xe0')) {
    if (['docx', 'sheet', 'pptx'].includes(EXT[ext]) && !['xls', 'xlsb'].includes(ext)) throw new Error('Bu belge parola korumalı. Parolalı Office dosyaları henüz açılamıyor.');
    if (['doc', 'sheet', 'ppt', 'mail'].includes(EXT[ext])) return [EXT[ext], ext];
    throw new Error('Bu Office dosyasının türü anlaşılamadı.');
  }
  if (is('\x1f\x8b')) return [ext === 'tgz' ? 'arc' : 'gz', 'gz'];
  if (/^\s*0\s+SECTION/.test(s) || is('AutoCAD Binary DXF')) return ['cad', 'dxf'];
  if (ext === 'doc' || ext === 'xls') return /<html|<!doctype|<table/i.test(s) ? ['html', 'html'] : [ext === 'xls' ? 'sheet' : 'text', ext];
  if (EXT[ext]) return [EXT[ext], ext];
  if (TEXT.includes(ext) || !u.some((b) => b === 0)) return ['text', ext];
  throw new Error(`Bu dosya türü desteklenmiyor${ext ? ` (.${ext})` : ''}.`);
}

const note = (t) => notes.append(el('p', {}, el('span', {}, t), el('button', { type: 'button', 'aria-label': 'Kapat', onclick: (e) => e.currentTarget.parentNode.remove() }, icon('close'))));

async function show() {
  ctl?.abort(); ctl = new AbortController(); const signal = ctl.signal, item = stack.at(-1);
  viewer.replaceChildren(); viewer.className = ''; viewer.inert = false; tools.replaceChildren(); notes.replaceChildren();
  home.hidden = !!item; viewer.hidden = $('bar').hidden = !item;
  if (!item) { drawRecent(); document.title = 'Katman'; return; }
  const { file } = item; title.textContent = document.title = file.name;
  const host = el('div', { class: 'host' }), wait = el('p', { class: 'wait' }, 'Açılıyor'); viewer.append(host, wait);
  const live = (f) => (...a) => { if (!signal.aborted) f(...a); }, say = live(note);
  try {
    const [kind, ext] = await detect(file); if (signal.aborted) return; const bar = tools;
    if (file.size > 3e8) say('Dosya çok büyük; telefonda açılması uzun sürebilir ya da başarısız olabilir.');
    if (kind === 'cad') await (await import('./cad.js')).openCad(file, host, bar, signal, say);
    else if (kind === 'sheet') await (await import('./sheet.js')).openSheet(file, ext, host, bar, signal, say);
    else if (['zip', 'rar', 'arc', 'gz'].includes(kind)) await (await import('./archive.js')).openArchive(file, kind, host, bar, signal, say, open, item.memo ??= {});
    else {
      const d = await import('./docs.js'); if (signal.aborted) return;
      await ({ docx: () => d.openDocx(file, host, bar, signal, say), pptx: () => d.openPptx(file, host, bar, signal), pdf: () => d.openPdf(file, host, bar, signal, say), doc: () => d.openDoc(file, host, say), ppt: () => d.openPpt(file, host, say),
        rtf: () => d.openRtf(file, host, say), odf: () => d.openOdf(file, host, say, bar, signal), img: () => d.openImage(file, ext, host, bar, signal), video: () => d.openMedia(file, 'video', host, signal), audio: () => d.openMedia(file, 'audio', host, signal),
        mail: () => d.openMail(file, ext, host, say, open, signal), html: () => d.openHtml(file, host, say), text: () => d.openText(file, host, say) })[kind]();
    }
  } catch (e) {
    if (signal.aborted) return; console.error(e);
    host.replaceChildren(el('div', { class: 'fail' }, el('h2', {}, 'Açılamadı'), el('p', {}, /[.)]$/.test(e?.message || '') && /[a-zçğıöşü]/.test(e.message) && !/[<>{}]|undefined|null|reading/.test(e.message) ? e.message : 'Dosya okunamadı. Bozuk ya da desteklenmeyen bir sürüm olabilir.')));
  } finally { wait.remove(); }
}
export function open(file, { root = false } = {}) {
  const swap = root && stack.length > 0;
  if (root) { stack.length = 0; const i = recent.findIndex((f) => f.name === file.name && f.size === file.size); if (i >= 0) recent.splice(i, 1); recent.unshift(file); recent.length = Math.min(recent.length, 20); }
  stack.push({ file }); try { history[swap ? 'replaceState' : 'pushState']({ n: stack.length }, ''); } catch { /* gömülü pencerede olmayabilir */ } return show();
}
function openMany(files) { files = [...files]; if (!files.length) return; if (files.length > 1) files.slice(1).forEach((f) => recent.unshift(f)); open(files[0], { root: true }); }
const back = () => { if (history.state?.n) history.back(); else { stack.pop(); show(); } };
addEventListener('popstate', (e) => { const n = e.state?.n || 0;
  if (n && n >= stack.length) { history.back(); return; } // artık geçerli olmayan geçmiş adımı
  stack.length = n; show(); });

function drawRecent() {
  $('recent').hidden = !recent.length;
  $('recentList').replaceChildren(...recent.map((f) => el('li', {}, el('button', { type: 'button', class: 'open', onclick: () => open(f, { root: true }) }, badge(f.name), el('span', {}, f.name), el('small', {}, bytes(f.size))))));
}
$('back').append(icon('back')); $('back').onclick = back;
$('save').append(icon('save')); $('save').onclick = async () => { const f = stack.at(-1)?.file; if (f) try { await save(f.name, f); } catch { note('Kaydedilmedi.'); } };
$('pick').onchange = (e) => { openMany(e.target.files); e.target.value = ''; };
addEventListener('dragover', (e) => { e.preventDefault(); document.body.classList.add('drag'); });
addEventListener('dragleave', (e) => { if (!e.relatedTarget) document.body.classList.remove('drag'); });
addEventListener('drop', (e) => { e.preventDefault(); document.body.classList.remove('drag'); openMany(e.dataTransfer.files); });
addEventListener('paste', (e) => { if (e.clipboardData.files.length) openMany(e.clipboardData.files); });

/* Bilgisayarda çift tıkla, telefonda "Paylaş" ile açma (kurulu uygulama) */
window.launchQueue?.setConsumer(async (p) => { if (p.files?.length) openMany(await Promise.all(p.files.map((h) => h.getFile()))); });
if ('serviceWorker' in navigator && document.querySelector('link[rel=manifest]')) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
  if (new URLSearchParams(location.search).has('paylasilan')) (async () => {
    const c = await caches.open('paylasilan'), files = [];
    for (const k of await c.keys()) { const r = await c.match(k); files.push(new File([await r.blob()], decodeURIComponent(r.headers.get('x-ad') || 'dosya'))); await c.delete(k); }
    history.replaceState(null, '', './'); openMany(files);
  })();
}
show();
