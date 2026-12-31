// Cihazlar arası aktarım: tüm veriyi tek bir metne çevirir (WhatsApp vb. ile taşınır),
// öbür cihazda yapıştırılınca kayıt kayıt birleştirir. Sunucu yoktur.
// Her kaydın "u" alanı son değişme anıdır; silinenler "deleted" içinde tarihiyle tutulur.
// Çakışmada daha yeni değişiklik kazanır. Örnekler: test/aktar.test.mjs

export const COLS = ['items', 'countdowns', 'notes', 'lists', 'projects', 'tasks'];
const KEEP_DELETED = 120 * 86400000; // silme kaydı 120 gün tutulur

// Dışarıdan gelen kayıtlar (aktarım metni, yedek dosyası) güvenilmezdir: başkası da hazırlamış olabilir.
// Kimliği Lux'un ürettiği biçimde olmayan kayıt alınmaz, beklenen türde olmayan alan atılır.
const ID = /^[\p{L}\p{N}_.:-]{1,80}$/u;
export const safeId = (id) => typeof id === 'string' && ID.test(id) && id !== '__proto__';
const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const num = (x) => typeof x === 'number' && Number.isFinite(x);
const RULES = ['once', 'daily', 'weekly', 'monthly', 'yearly', 'interval'];

function cleanRecord(r) {
  if (!isObj(r) || !safeId(r.id)) return null;
  const o = { ...r };
  if ('alerts' in o) o.alerts = Array.isArray(o.alerts) ? o.alerts.filter(num) : [0];
  if ('checklist' in o) o.checklist = Array.isArray(o.checklist) ? o.checklist.map(String) : [];
  if ('items' in o) o.items = Array.isArray(o.items) ? o.items.filter((i) => isObj(i) && safeId(i.id)) : [];
  if (o.rule != null && !(isObj(o.rule) && RULES.includes(o.rule.type))) o.rule = null;
  if (o.rule && 'days' in o.rule) o.rule = { ...o.rule, days: Array.isArray(o.rule.days) ? o.rule.days.filter(num) : [] };
  for (const k of ['at', 'u', 'end', 'seconds', 'pausedLeft']) if (o[k] != null && !num(o[k])) delete o[k];
  return o;
}

export function cleanIncoming(data) {
  const out = { ...data, deleted: {} };
  for (const c of [...COLS, 'timers']) if (c in data) out[c] = Array.isArray(data[c]) ? data[c].map(cleanRecord).filter(Boolean) : [];
  if (out.lists) out.lists = out.lists.map((l) => ({ ...l, items: l.items || [] }));
  if (out.countdowns) out.countdowns = out.countdowns.filter((c) => num(c.at));
  if (out.timers) out.timers = out.timers.filter((t) => num(t.end) && num(t.seconds));
  for (const [id, t] of Object.entries(isObj(data.deleted) ? data.deleted : {})) if (safeId(id) && num(t)) out.deleted[id] = t;
  if (!num(out.at)) delete out.at;
  return out;
}

const body = (r) => { const { u, ...rest } = r; return JSON.stringify(rest); };

// Şu anki kayıtların izi (değişiklik algılamak için)
export function snapshot(state) {
  const m = new Map();
  for (const c of COLS) for (const r of state[c] || []) m.set(r.id, body(r));
  return m;
}

// Değişen kayda "u" basar, kaybolan kaydı silinmiş olarak işaretler. Yeni izi döndürür.
export function stamp(prev, state, now = Date.now()) {
  state.deleted = state.deleted || {};
  const next = new Map();
  for (const c of COLS) for (const r of state[c] || []) {
    const b = body(r);
    if (prev.get(r.id) !== b || r.u == null) r.u = Math.max(now, (r.u || 0) + 1);
    if (state.deleted[r.id]) delete state.deleted[r.id];
    next.set(r.id, b);
  }
  for (const id of prev.keys()) if (!next.has(id)) state.deleted[id] = now;
  for (const [id, t] of Object.entries(state.deleted)) if (now - t > KEEP_DELETED) delete state.deleted[id];
  return next;
}

// ---- Metne çevirme
const PFX = 'LUX-AKTARIM:';
const b64 = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function squeeze(bytes, dir) {
  const S = dir === 'in' ? globalThis.CompressionStream : globalThis.DecompressionStream;
  const stream = new Blob([bytes]).stream().pipeThrough(new S('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

export async function pack(state, now = Date.now()) {
  const data = { v: 1, at: now, deleted: state.deleted || {} };
  for (const c of COLS) data[c] = state[c] || [];
  const raw = new TextEncoder().encode(JSON.stringify(data));
  if (globalThis.CompressionStream) return `${PFX}z:${b64(await squeeze(raw, 'in'))}`;
  return `${PFX}j:${b64(raw)}`;
}

export function looksLikePack(text) {
  return String(text || '').includes(PFX);
}

export async function unpack(text) {
  const t = String(text || '');
  const at = t.indexOf(PFX);
  if (at < 0) throw new Error('Bu bir Lux aktarım metni değil.');
  // WhatsApp araya boşluk / satır sonu koyabilir; base64 dışındakileri at
  const rest = t.slice(at + PFX.length);
  const kind = rest[0];
  const code = rest.slice(2).replace(/[^A-Za-z0-9+/=]/g, '');
  let bytes;
  try { bytes = unb64(code); } catch { throw new Error('Metin eksik ya da bozuk kopyalanmış.'); }
  if (kind === 'z') {
    if (!globalThis.DecompressionStream) throw new Error('Bu cihaz sıkıştırılmış aktarımı açamıyor.');
    try { bytes = await squeeze(bytes, 'out'); } catch { throw new Error('Metin eksik kopyalanmış. Mesajın tamamını kopyala.'); }
  }
  let data;
  try { data = JSON.parse(new TextDecoder().decode(bytes)); } catch { throw new Error('Metin eksik ya da bozuk kopyalanmış.'); }
  if (!data || data.v !== 1) throw new Error('Bu bir Lux aktarım metni değil.');
  return cleanIncoming(data);
}

// ---- Birleştirme: yerel durumu değiştirmez, yenisini ve özeti döndürür
export function merge(local, incoming) {
  const out = { ...local, deleted: { ...(local.deleted || {}) } };
  const inDel = incoming.deleted || {};
  for (const [id, t] of Object.entries(inDel)) out.deleted[id] = Math.max(out.deleted[id] || 0, t);
  const stats = { added: 0, updated: 0, removed: 0 };
  // İki cihazda ayrı ayrı açılmış aynı adlı başlıklar tek başlık olur; gelen işler yereldekine bağlanır
  const norm = (x) => String(x || '').trim().toLocaleLowerCase('tr-TR');
  const localP = new Map((local.projects || []).map((p) => [norm(p.name), p.id]));
  const localIds = new Set((local.projects || []).map((p) => p.id));
  const remap = Object.create(null); // kalıtımsal özelliklere (constructor, __proto__) düşmesin
  for (const p of incoming.projects || []) {
    const same = localP.get(norm(p.name));
    if (!localIds.has(p.id) && same && same !== p.id) remap[p.id] = same;
  }
  if (Object.keys(remap).length) {
    incoming = { ...incoming,
      projects: (incoming.projects || []).filter((p) => !remap[p.id]),
      tasks: (incoming.tasks || []).map((t) => (remap[t.pid] ? { ...t, pid: remap[t.pid] } : t)) };
  }
  for (const c of COLS) {
    const mine = new Map((local[c] || []).map((r) => [r.id, r]));
    const theirs = new Map((incoming[c] || []).map((r) => [r.id, r]));
    const res = [];
    for (const r of local[c] || []) {
      const o = theirs.get(r.id);
      const del = out.deleted[r.id] || 0;
      const best = o && (o.u || 0) > (r.u || 0) ? o : r;
      if (del >= (best.u || 0)) { stats.removed++; continue; }
      if (best !== r && body(best) !== body(r)) stats.updated++;
      res.push(best);
    }
    for (const o of incoming[c] || []) {
      if (mine.has(o.id)) continue;
      if ((out.deleted[o.id] || 0) >= (o.u || 0)) continue;
      res.push(o); stats.added++;
    }
    out[c] = res;
  }
  // geri gelen kayıtların silme izi kalmasın
  for (const c of COLS) for (const r of out[c]) delete out.deleted[r.id];
  return { state: out, stats };
}
