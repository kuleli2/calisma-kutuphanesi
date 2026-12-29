// Kayıtlar: albümler, şarkılar ve ses dosyaları telefonda (IndexedDB) durur; hiçbir yere gönderilmez.
const ac = () => new Promise((res, rej) => {
  const r = indexedDB.open('muzigim', 1);
  r.onupgradeneeded = () => { const d = r.result;
    d.createObjectStore('album', { keyPath: 'id' }); d.createObjectStore('sarki', { keyPath: 'id' }); d.createObjectStore('dosya'); };
  r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
});
let dbp;
export async function islem(depolar, kip, fn) {
  const d = await (dbp ||= ac());
  return new Promise((res, rej) => { const t = d.transaction(depolar, kip), r = fn(t);
    t.oncomplete = () => res(r && r.result); t.onerror = t.onabort = () => rej(t.error); });
}
export const kimlik = () => crypto.randomUUID();
export const hepsi = ad => islem([ad], 'readonly', t => t.objectStore(ad).getAll());
export const dosya = id => islem(['dosya'], 'readonly', t => t.objectStore('dosya').get(id));
export const yaz = (ad, v) => islem([ad], 'readwrite', t => { t.objectStore(ad).put(v); });

// Şarkı, dosyası ve albümdeki sırası tek işlemde yazılır; yarım kayıt kalmaz.
export async function sarkiEkle(sarki, blob, album) {
  const koy = b => islem(['sarki', 'dosya', 'album'], 'readwrite', t => {
    t.objectStore('dosya').put(b, sarki.id); t.objectStore('sarki').put(sarki); t.objectStore('album').put(album); });
  try { await koy(blob); }
  catch { // Bazı tarayıcılar seçilen dosyayı doğrudan saklayamaz; kopyasıyla yeniden denenir.
    await koy(new Blob([await blob.arrayBuffer()], { type: blob.type })); }
}
export const sil = (sarkilar, album, albumSil) => islem(['sarki', 'dosya', 'album'], 'readwrite', t => {
  for (const id of sarkilar) { t.objectStore('sarki').delete(id); t.objectStore('dosya').delete(id); for (const k of ['resim:', 'muzik:', 'kara:']) t.objectStore('dosya').delete(k + id); }
  if (albumSil) { t.objectStore('album').delete(album.id); t.objectStore('dosya').delete('resim:' + album.id); t.objectStore('dosya').delete('kapak:' + album.id); } else t.objectStore('album').put(album);
});
// Resimler: şarkı ya da albüm kimliğiyle saklanır.
export const resimYaz = (id, blob) => islem(['dosya'], 'readwrite', t => { const d = t.objectStore('dosya'); blob ? d.put(blob, 'resim:' + id) : d.delete('resim:' + id); });
export const ekYaz = (cins, id, blob) => islem(['dosya'], 'readwrite', t => { const d = t.objectStore('dosya'); blob ? d.put(blob, cins + ':' + id) : d.delete(cins + ':' + id); });
export const hamYaz = (k, blob) => islem(['dosya'], 'readwrite', t => { const d = t.objectStore('dosya'); blob ? d.put(blob, k) : d.delete(k); });
export const kapakYaz = (id, blob) => islem(['dosya'], 'readwrite', t => { const d = t.objectStore('dosya'); blob ? d.put(blob, 'kapak:' + id) : d.delete('kapak:' + id); });
export async function kalanYer() {
  try { const e = await navigator.storage.estimate(); return e.quota ? Math.max(0, e.quota - (e.usage || 0)) : null; } catch { return null; }
}

// İlmek aynı adreste durur. Yalnızca okunur; veritabanı yoksa oluşturulmadan vazgeçilir.
export function ilmek() {
  return new Promise(res => {
    const r = indexedDB.open('eserlerim'); let yok = false;
    r.onupgradeneeded = () => { yok = true; r.transaction.abort(); };
    r.onerror = e => { e.preventDefault(); res(null); };
    r.onsuccess = () => { const d = r.result;
      if (yok || !d.objectStoreNames.contains('items') || !d.objectStoreNames.contains('files')) { d.close(); return res(null); }
      const oku = (ad, f) => new Promise((a, b) => { const q = f(d.transaction(ad).objectStore(ad)); q.onsuccess = () => a(q.result); q.onerror = () => b(q.error); });
      res({ sarkilar: () => oku('items', s => s.getAll()).then(l => l.filter(i => i.kind === 'song' && i.audio)), ses: id => oku('files', s => s.get(id)), kapat: () => d.close() }); };
  });
}
