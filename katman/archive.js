// ZIP, RAR, 7Z, TAR ve benzeri arşivlerin listelenmesi ve çıkarılması.
import { el, icon, badge, bytes, safePath, save, askPassword } from './ui.js';

const CP857 = 'ÇüéâäàåçêëèïîıÄÅÉæÆôöòûùİÖÜø£ØŞşáíóúñÑĞğ¿®¬½¼¡«»░▒▓│┤ÁÂÀ©╣║╗╝¢¥┐└┴┬├─┼ãÃ╚╔╩╦╠═╬¤ºªÊËÈ€ÍÎÏ┘┌█▄¦Ì▀ÓßÔÒõÕµ×ÚÛÙìÿ¯´­±\u0000¾¶§÷¸°¨·¹³²■ ';
const oem = (u) => { try { return new TextDecoder('utf-8', { fatal: true }).decode(u); } catch { return [...u].map((b) => b < 128 ? String.fromCharCode(b) : CP857[b - 128] || '_').join(''); } };
const CANCEL = Symbol('vazgeç');

async function readZip(file) {
  const { default: JSZip } = await import('./vendor/jszip.js');
  const z = await JSZip.loadAsync(file, { decodeFileName: oem });
  return Object.values(z.files).map((f) => ({ path: f.unsafeOriginalName || f.name, size: f._data?.uncompressedSize || 0, dir: f.dir, get: () => f.async('uint8array') }));
}
async function readRar(file, signal) {
  const w = new Worker(new URL('./archive-worker.js', import.meta.url), { type: 'module' });
  signal.addEventListener('abort', () => w.terminate());
  let id = 0, password; const wait = new Map();
  w.onmessage = ({ data }) => { const p = wait.get(data.id); wait.delete(data.id); data.error ? p.no(new Error(data.error)) : p.ok(data); };
  w.onerror = (e) => wait.forEach((p) => p.no(new Error(e.message)));
  const call = (m) => new Promise((ok, no) => { wait.set(++id, { ok, no }); w.postMessage({ ...m, password, id }); });
  const guard = async (fn) => {
    for (;;) try { return await fn(); } catch (e) {
      if (!/PASSWORD/.test(e.message) && !(password && /BAD_DATA|BAD_ARCHIVE|UNKNOWN/.test(e.message))) throw new Error(/VOLUME|EOPEN/.test(e.message) ? 'Bu arşiv birden çok parçadan oluşuyor; parçalı arşivler açılamıyor.' : 'Arşiv okunamadı. Dosya bozuk olabilir.');
      password = await askPassword(password ? 'Parola yanlış. Yeniden dene.' : 'Bu arşiv parola korumalı.'); if (password == null) throw CANCEL;
    }
  };
  const buffer = await file.arrayBuffer(), { list } = await guard(() => call({ open: true, buffer }));
  return list.map((f) => ({ ...f, get: async () => {
    if (f.enc && !password) { password = await askPassword('Bu dosya parola korumalı.'); if (password == null) throw CANCEL; }
    return (await guard(() => call({ path: f.path }))).bytes;
  } }));
}
const kind7z = (f) => /\.7z$/i.test(f.name);
async function readOther(file, signal, encrypted) {
  const { Archive } = await import('./vendor/libarchive.js');
  Archive.init({ workerUrl: new URL('./vendor/worker-bundle.js', import.meta.url).href });
  const time = (p, s) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('süre')), s * 1000))]);
  let a, password;
  const open = async () => { a?.close?.(); a = await time(Archive.open(file), 60); try { await a.setLocale('en_US.UTF-8'); } catch { /* bazı sürümlerde yok */ } if (password) await a.usePassword(password); };
  signal.addEventListener('abort', () => a?.close?.());
  const ask = async (again) => { password = await askPassword(again ? 'Parola yanlış. Yeniden dene.' : 'Bu arşiv parola korumalı.'); if (password == null) throw CANCEL; await open(); };
  await open();
  if (!encrypted && file.name && kind7z(file) && await time(a.hasEncryptedData(), 60) === true) throw new Error('Parolalı 7Z arşivleri açılamıyor. Parolalı ZIP ve RAR açılır.');
  if (encrypted || await time(a.hasEncryptedData(), 60) === true) await ask(false);
  let list;
  for (;;) try { list = await time(a.getFilesArray(), 120); break; } catch (e) { if (/pass|encrypt/i.test(String(e?.message))) await ask(!!password); else throw e; }
  return list.filter((x) => x.file && typeof x.file === 'object').map(({ file: f, path }) => ({ path: path + f.name, size: f.size, dir: false, get: async () => {
    for (;;) try { return new Uint8Array(await (await a.extractSingleFile(f._path)).arrayBuffer()); }
    catch (e) { const t = String(e?.message || e); if (/not supported/i.test(t)) throw new Error('Parolalı 7Z arşivleri açılamıyor. Parolalı ZIP ve RAR açılır.'); if (/pass|encrypt/i.test(t)) await ask(true); else throw new Error('Dosya arşivden çıkarılamadı.'); }
  } }));
}
async function readGz(file) {
  const name = file.name.replace(/\.gz$/i, '') || 'dosya';
  return [{ path: name, size: null, dir: false, get: async () => new Uint8Array(await new Response(file.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) }];
}

export async function openArchive(file, kind, host, bar, signal, note, openFile, memo) {
  let list = memo.list;
  if (!list) {
    try {
      if (kind === 'zip') try { list = await readZip(file); } catch (e) { list = await readOther(file, signal, /encrypt/i.test(e.message)); }
      else if (kind === 'rar') list = await readRar(file, signal);
      else if (kind === 'gz') list = await readGz(file);
      else list = await readOther(file, signal);
    } catch (e) { if (e === CANCEL) throw new Error('Parola girilmedi, arşiv açılmadı.'); throw /^[A-ZÇĞİÖŞÜ].*\.$/.test(e?.message) ? e : new Error('Arşiv okunamadı. Dosya bozuk ya da desteklenmeyen bir türde olabilir.'); }
    list.forEach((f) => { f.path = safePath(f.path); });
    if (!list.length && kind !== 'zip') throw new Error('Arşivde dosya bulunamadı. Dosya bozuk olabilir.');
    memo.list = list = list.filter((f) => !f.dir && f.path);
    memo.dir = '';
  }
  const total = list.reduce((a, f) => a + (f.size || 0), 0);
  const huge = total > 2 ** 31 || (total > 5e8 && total > file.size * 200);
  const crumbs = el('nav', { class: 'crumbs', 'aria-label': 'Klasör yolu' }), ul = el('ul', { class: 'files' }), status = el('p', { class: 'status', role: 'status' }), find = el('input', { type: 'search', placeholder: 'Arşivde ara', 'aria-label': 'Arşivde ara', oninput: () => draw() });
  const pull = async (f) => {
    if (f.size > 5e8) throw new Error('Bu dosya 500 MB\'tan büyük, tarayıcıda çıkarılamıyor.');
    try { return await f.get(); } catch (e) { throw e === CANCEL ? new Error('Parola girilmedi.') : e; }
  };
  const busy = async (msg, fn) => { status.textContent = msg; host.inert = true; try { await fn(); status.textContent = memo.info; } catch (e) { status.textContent = e?.name === 'AbortError' ? memo.info : e?.message || 'İşlem tamamlanamadı.'; } finally { host.inert = false; } };
  const within = () => list.filter((f) => f.path.startsWith(memo.dir));
  memo.info = `${list.length} dosya, açılmış boyutu ${bytes(total)}`;
  function draw() {
    const q = find.value.trim().toLocaleLowerCase('tr'), dirs = new Map(), files = [];
    for (const f of list) {
      if (q) { if (f.path.toLocaleLowerCase('tr').includes(q)) files.push([f.path, f]); continue; }
      if (!f.path.startsWith(memo.dir)) continue;
      const rest = f.path.slice(memo.dir.length), i = rest.indexOf('/');
      if (i < 0) files.push([rest, f]); else dirs.set(rest.slice(0, i), (dirs.get(rest.slice(0, i)) || 0) + 1);
    }
    const by = (a, b) => a[0].localeCompare(b[0], 'tr', { numeric: true });
    ul.replaceChildren(
      ...[...dirs].sort(by).map(([n, c]) => el('li', {}, el('button', { type: 'button', class: 'open', onclick: () => { memo.dir += n + '/'; draw(); host.scrollTop = 0; } }, icon('folder'), el('span', {}, n), el('small', {}, `${c} dosya`)))),
      ...files.sort(by).slice(0, 2000).map(([n, f]) => el('li', {}, el('button', { type: 'button', class: 'open', onclick: () => busy(`${n} açılıyor`, async () => openFile(new File([await pull(f)], f.path.split('/').pop()))) }, badge(n), el('span', {}, n), el('small', {}, bytes(f.size))),
        el('button', { type: 'button', class: 'get', title: 'Kaydet', 'aria-label': `${n} dosyasını kaydet`, onclick: () => busy(`${n} çıkarılıyor`, async () => save(f.path, new Blob([await pull(f)]))) }, icon('save')))));
    if (!ul.children.length) ul.append(el('li', { class: 'none' }, q ? 'Eşleşen dosya yok.' : 'Arşiv boş.'));
    const parts = memo.dir.split('/').filter(Boolean);
    crumbs.replaceChildren(el('button', { type: 'button', onclick: () => { memo.dir = ''; draw(); } }, file.name), ...parts.map((p, i) => el('button', { type: 'button', onclick: () => { memo.dir = parts.slice(0, i + 1).join('/') + '/'; draw(); } }, p)));
  }
  const unique = (used, p) => { let n = p, i = 2; while (used.has(n.toLowerCase())) n = p.replace(/(\.[^./]*)?$/, (x) => ` (${i})${x}`), i++; used.add(n.toLowerCase()); return n; };
  const toZip = () => busy('Hazırlanıyor', async () => {
    const { default: JSZip } = await import('./vendor/jszip.js'); const z = new JSZip(), fs = within(), used = new Set(); let i = 0;
    for (const f of fs) { status.textContent = `${++i} / ${fs.length} çıkarılıyor`; z.file(unique(used, f.path.slice(memo.dir.length)), await pull(f)); }
    status.textContent = 'ZIP yazılıyor';
    await save((memo.dir ? memo.dir.split('/').at(-2) : file.name.replace(/\.[^.]+$/, '')) + '.zip', await z.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 5 } }));
  });
  const toFolder = () => busy('Klasör bekleniyor', async () => {
    const root = await showDirectoryPicker({ mode: 'readwrite' }), base = await root.getDirectoryHandle(safePath(memo.dir ? memo.dir.split('/').at(-2) : file.name.replace(/\.[^.]+$/, '')), { create: true });
    const fs = within(), used = new Set(); let i = 0;
    for (const f of fs) {
      status.textContent = `${++i} / ${fs.length} çıkarılıyor`;
      const parts = unique(used, f.path.slice(memo.dir.length)).split('/'), name = parts.pop(); let d = base;
      for (const p of parts) d = await d.getDirectoryHandle(p, { create: true });
      const w = await (await d.getFileHandle(name, { create: true })).createWritable(); await w.write(await pull(f)); await w.close();
    }
    memo.info = `${fs.length} dosya "${base.name}" klasörüne çıkarıldı`;
  });
  const acts = el('div', { class: 'acts' });
  if (huge) note('Bu arşiv açıldığında olağan dışı büyük. Güvenlik için toplu çıkarma kapalı, dosyaları tek tek açabilirsin.');
  else if (list.length) {
    if (window.showDirectoryPicker && window.top === window.self) acts.append(el('button', { type: 'button', class: 'main', onclick: toFolder }, 'Tümünü klasöre çıkar'));
    if (kind !== 'zip') acts.append(el('button', { type: 'button', class: acts.children.length ? '' : 'main', onclick: toZip }, 'Hepsini ZIP olarak kaydet'));
  }
  status.textContent = memo.info;
  host.append(el('div', { class: 'arc' }, crumbs, el('div', { class: 'row' }, find, acts), status, ul)); draw();
}
