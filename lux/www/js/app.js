// Lux — arayüz. Tek dosya, çerçevesiz; ekranlar şablon metinlerle çizilir.
import { parse, parseCountdown } from './parse.js';
import { nextOccurrence, nextAlert, formatWhen, formatRule, formatOffset, hm, AYLAR, GUNLER } from './rules.js';
import { load, save, uid, entries, importJSON } from './store.js';
import { readShared, sharedItems } from './shared.js';
import { snapshot, stamp, pack, unpack, merge, looksLikePack } from './aktar.js';
import { native, voice, isNative } from './native.js';

// Güvenlik: Lux tek cihaz için ayarlı. Dışarıdan (WhatsApp/paylaşım) gelen TOPLU aktarım alınmaz.
// Cihazlar arası aktarımı yeniden açmak istersen bu değeri true yap.
const AKTARIM_ACIK = false;
import { startSky, playArrival } from './fx.js';

let state = load();
const ui = { tab: 'home', notesSeg: 'isler', pid: null, showDone: false, sheet: null, listen: null, toast: null, alarm: null, q: '' };
const MIN = 60000, DAY = 86400000;

// ---------------------------------------------------------------- yardımcılar
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (sel) => document.querySelector(sel);
const pad = (n) => String(n).padStart(2, '0');
const dateStr = (t) => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const timeStr = (t) => { const d = new Date(t); return hm(d.getHours(), d.getMinutes()); };
const dayStart = (t) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
const lower = (s) => String(s || '').toLocaleLowerCase('tr-TR');
const cdParts = (ms) => { const sec = Math.max(0, Math.floor(ms / 1000)); return { d: Math.floor(sec / 86400), rest: dur(sec % 86400).padStart(5, '0') }; };
const cdText = (ms) => { if (ms <= 0) return 'Geldi'; const { d, rest } = cdParts(ms); return d ? `${d} gün ${rest}` : rest; };
const fullDate = (t) => { const d = new Date(t); return `${d.getDate()} ${AYLAR[d.getMonth()]} ${d.getFullYear()} · ${GUNLER[(d.getDay() + 6) % 7]} ${hm(d.getHours(), d.getMinutes())}`; };
const dur = (sec) => { sec = Math.max(0, Math.round(sec)); const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60; return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`; };

// Her kayıtta değişiklik anı tutulur; aktarımda daha yeni olan kazanır (aktar.js)
let snap = snapshot(state);
function commit() {
  snap = stamp(snap, state, Date.now());
  save(state);
  native.sync(entries(state));
}

const I = {
  gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg>',
  home: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  plan: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="17" rx="3"/><path d="M8 2v4M16 2v4M3 10h18"/></svg>',
  note: '<svg viewBox="0 0 24 24"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/></svg>',
  list: '<svg viewBox="0 0 24 24"><path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/></svg>',
  mic: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  bell: '<svg viewBox="0 0 24 24"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"/></svg>',
  repeat: '<svg viewBox="0 0 24 24"><path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9"/></svg>',
  timer: '<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/></svg>',
  hourglass: '<svg viewBox="0 0 24 24"><path d="M6 2h12M6 22h12M7 2c0 5 10 5 10 10S7 17 7 22M17 2c0 5-10 5-10 10s10 5 10 10"/></svg>',
  folder: '<svg viewBox="0 0 24 24"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
  dots: '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/></svg>',
  sync: '<svg viewBox="0 0 24 24"><path d="M4 9a8 8 0 0 1 14-3l2 2M20 4v4h-4M20 15a8 8 0 0 1-14 3l-2-2M4 20v-4h4"/></svg>',
  spark: '<svg viewBox="0 0 24 24"><path d="M12 3l1.8 5.4L19 10l-5.2 1.6L12 17l-1.8-5.4L5 10l5.2-1.6z"/></svg>',
  paste: '<svg viewBox="0 0 24 24"><rect x="5" y="4" width="14" height="17" rx="3"/><path d="M9 4a3 3 0 0 1 6 0M12 10v6M9.5 13.5L12 16l2.5-2.5"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
};

// ---------------------------------------------------------------- zaman hesapları
function occurrencesBetween(rule, a, b, cap = 24) {
  const out = [];
  let t = nextOccurrence(rule, a - 1);
  while (t != null && t <= b && out.length < cap) { out.push(t); t = nextOccurrence(rule, t); }
  return out;
}

// Rutinin şu anki dönemi: en son gerçekleşen tekrar (henüz yoksa 'ilk')
function periodKey(it, now = Date.now()) {
  const from = now - 400 * DAY;
  let t = nextOccurrence(it.rule, from), last = null, n = 0;
  while (t != null && t <= now && n++ < 600) { last = t; t = nextOccurrence(it.rule, t); }
  return last == null ? 'ilk' : String(last);
}
function routineChecks(it) {
  const k = periodKey(it);
  return it.checks && it.checks.key === k ? it.checks.done : [];
}

function nextOf(it, now = Date.now()) {
  if (it.paused) return null;
  if (it.rule && it.rule.type === 'once' && it.doneAt) return null;
  return nextOccurrence(it.rule, now);
}

function upcoming(now = Date.now()) {
  const list = [];
  for (const it of state.items) { const t = nextOf(it, now); if (t != null) list.push({ t, it }); }
  for (const tm of state.timers) if (tm.end > now) list.push({ t: tm.end, timer: tm });
  for (const tk of state.tasks) { if (tk.done || !tk.rule) continue; const t = nextOccurrence(tk.rule, now); if (t != null) list.push({ t, task: tk }); }
  return list.sort((a, b) => a.t - b.t);
}

// ---------------------------------------------------------------- şablonlar
const T = (h, m) => ({ h, m });
const TEMPLATES = [
  { group: 'Resmî ödemeler', name: 'MTV', sub: 'Ocak ve Temmuz son günü, 1 hafta ve 1 gün önceden', make: () => [
    { title: 'MTV 1. taksit – son gün', body: 'e-Devlet, GİB veya bankadan ödenebilir.', rule: { type: 'yearly', month: 1, day: 31, ...T(10, 0), every: 1 }, alerts: [0, 1440, 10080] },
    { title: 'MTV 2. taksit – son gün', body: 'e-Devlet, GİB veya bankadan ödenebilir.', rule: { type: 'yearly', month: 7, day: 31, ...T(10, 0), every: 1 }, alerts: [0, 1440, 10080] },
  ] },
  { group: 'Resmî ödemeler', name: 'Emlak vergisi', sub: 'Mayıs 31 ve Kasım 30, 1 hafta ve 1 gün önceden', make: () => [
    { title: 'Emlak vergisi 1. taksit – son gün', body: 'Belediyenin sitesinden veya bankadan ödenebilir.', rule: { type: 'yearly', month: 5, day: 31, ...T(10, 0), every: 1 }, alerts: [0, 1440, 10080] },
    { title: 'Emlak vergisi 2. taksit – son gün', body: 'Belediyenin sitesinden veya bankadan ödenebilir.', rule: { type: 'yearly', month: 11, day: 30, ...T(10, 0), every: 1 }, alerts: [0, 1440, 10080] },
  ] },
  { group: 'Araç', name: 'Araç muayenesi', sub: 'Tarihi sen gir; 2 yılda bir, 2 hafta önceden', ask: true, make: () => [
    { title: 'Araç muayenesi', body: 'Randevuyu önceden al.', rule: { type: 'yearly', month: 1, day: 1, ...T(10, 0), every: 2 }, alerts: [0, 1440, 20160] } ] },
  { group: 'Araç', name: 'Araç bakımı', sub: 'Yılda bir, 1 hafta önceden', ask: true, make: () => [
    { title: 'Araç bakımı', body: '', rule: { type: 'yearly', month: 1, day: 1, ...T(10, 0), every: 1 }, alerts: [0, 10080] } ] },
  { group: 'Araç', name: 'Trafik sigortası / kasko', sub: 'Poliçe bitişinden 2 hafta önce', ask: true, make: () => [
    { title: 'Trafik sigortası yenileme', body: 'Teklifleri karşılaştır.', rule: { type: 'yearly', month: 1, day: 1, ...T(10, 0), every: 1 }, alerts: [0, 1440, 20160] } ] },
  { group: 'Kişisel', name: 'Doktor randevusu', sub: '1 gün ve 2 saat önceden', ask: true, make: () => [
    { title: 'Doktor randevusu', body: '', rule: { type: 'once', at: dayStart(Date.now()) + DAY + 10 * 60 * MIN }, alerts: [0, 120, 1440] } ] },
  { group: 'Kişisel', name: 'Evlilik yıl dönümü', sub: 'Her yıl, 1 hafta ve 1 gün önceden', ask: true, make: () => [
    { title: 'Evlilik yıl dönümü', body: '', rule: { type: 'yearly', month: 1, day: 1, ...T(9, 0), every: 1 }, alerts: [0, 1440, 10080] } ] },
  { group: 'Kişisel', name: 'Doğum günü', sub: 'Her yıl, 1 hafta ve 1 gün önceden', ask: true, make: () => [
    { title: 'Doğum günü: ', body: '', rule: { type: 'yearly', month: 1, day: 1, ...T(9, 0), every: 1 }, alerts: [0, 1440, 10080] } ] },
  { group: 'Kişisel', name: 'İlaç', sub: 'Her gün aynı saatte', ask: true, make: () => [
    { title: 'İlaç', body: '', rule: { type: 'daily', ...T(9, 0) }, alerts: [0] } ] },
  { group: 'Ev', name: 'Fatura / kira', sub: 'Her ay, 3 gün ve 1 gün önceden', ask: true, make: () => [
    { title: 'Kira', body: '', rule: { type: 'monthly', day: 1, ...T(10, 0), every: 1 }, alerts: [0, 1440, 4320] } ] },
  { group: 'Ev', name: 'Haftalık ev rutini', sub: 'Cumartesi, maddeli', ask: true, make: () => [
    { kind: 'routine', title: 'Haftalık ev işleri', rule: { type: 'weekly', days: [6], ...T(10, 0) }, alerts: [0], checklist: ['Çamaşır', 'Market listesini gözden geçir', 'Çiçekleri sula', 'Faturaları kontrol et'] } ] },
  { group: 'İş', name: 'Hafta başı planı', sub: 'Pazartesi 09:00, maddeli', ask: true, make: () => [
    { kind: 'routine', title: 'Hafta başı planı', rule: { type: 'weekly', days: [1], ...T(9, 0) }, alerts: [0], checklist: ['Gelen kutusunu boşalt', 'Haftanın 3 önceliğini yaz', 'Toplantıları kontrol et', 'Bekleyen yanıtları hatırla'] } ] },
  { group: 'İş', name: 'Gün sonu kapanışı', sub: 'Hafta içi 17:30, maddeli', ask: true, make: () => [
    { kind: 'routine', title: 'Gün sonu kapanışı', rule: { type: 'weekly', days: [1, 2, 3, 4, 5], ...T(17, 30) }, alerts: [0], checklist: ['Yarının ilk işini yaz', 'Açık kalanları not al', 'Masayı topla'] } ] },
  { group: 'İş', name: 'Haftalık rapor', sub: 'Cuma 15:00', ask: true, make: () => [
    { kind: 'routine', title: 'Haftalık rapor', rule: { type: 'weekly', days: [5], ...T(15, 0) }, alerts: [0, 60], checklist: ['Yapılanları topla', 'Sorunları yaz', 'Raporu gönder'] } ] },
  { group: 'İş', name: 'Ay sonu kapanışı', sub: 'Ayın son günü 14:00, 2 gün önceden', ask: true, make: () => [
    { kind: 'routine', title: 'Ay sonu kapanışı', rule: { type: 'monthly', day: -1, ...T(14, 0), every: 1 }, alerts: [0, 2880], checklist: ['Masrafları gir', 'Faturaları kes / kontrol et', 'Aylık raporu gönder', 'Gelecek ayı planla'] } ] },
  { group: 'İş', name: 'Çeyrek dönem', sub: '3 ayda bir, ayın 1’i', ask: true, make: () => [
    { kind: 'routine', title: 'Çeyrek dönem değerlendirmesi', rule: { type: 'monthly', day: 1, ...T(10, 0), every: 3 }, alerts: [0, 10080], checklist: ['Hedefleri gözden geçir', 'Sonuçları yaz', 'Sonraki çeyreği planla'] } ] },
];

// ---------------------------------------------------------------- ekranlar
function greeting() {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return 'Günaydın.';
  if (h >= 12 && h < 17) return 'İyi günler.';
  if (h >= 17 && h < 22) return 'İyi akşamlar.';
  return 'İyi geceler.';
}
function todayLabel() {
  const d = new Date();
  return `${GUNLER[(d.getDay() + 6) % 7]}, ${d.getDate()} ${AYLAR[d.getMonth()]}`;
}

function top(title, eyebrow, left = '', right = '') {
  return `<header class="top">${left}<div style="flex:1;min-width:0"><div class="eyebrow">${esc(eyebrow)}</div><h1 class="serif">${esc(title)}</h1></div>${right}</header>`;
}

function shortWhen(t, now = Date.now()) {
  if (t - dayStart(now) < 7 * DAY) return formatWhen(t, now);
  const d = new Date(t);
  return `${d.getDate()} ${AYLAR[d.getMonth()].slice(0, 3)}${d.getFullYear() !== new Date(now).getFullYear() ? ' ' + d.getFullYear() : ''}`;
}

function itemIcon(it) {
  if (it.kind === 'routine') return I.check;
  if (it.rule && it.rule.type !== 'once') return I.repeat;
  return I.bell;
}

// Sola kaydırarak silinebilen satır sarmalayıcısı
const sw = (kind, id, html) => `<div class="swipe" data-sw="${kind}" data-sid="${esc(id)}"><span class="swipe-bg" aria-hidden="true">Sil</span>${html}</div>`;

function itemRow(it, t, now) {
  const once = it.rule && it.rule.type === 'once';
  const past = t != null && t < now;
  let sub = it.kind === 'routine' && it.checklist && it.checklist.length
    ? `${routineChecks(it).length}/${it.checklist.length} · ${formatRule(it.rule)}`
    : (once ? (it.body || 'Bir kez') : formatRule(it.rule));
  if (it.paused) sub = 'Duraklatıldı · ' + sub;
  const lead = once
    ? `<span class="chk ${it.doneAt ? 'on' : ''}" data-act="toggleDone" data-id="${esc(it.id)}" role="checkbox" aria-checked="${!!it.doneAt}" aria-label="Tamamlandı"></span>`
    : `<span class="ic">${itemIcon(it)}</span>`;
  return sw('item', it.id, `<div class="row ${past ? 'past' : ''} ${it.doneAt ? 'done' : ''}" data-act="openItem" data-id="${esc(it.id)}" role="button" tabindex="0">
    ${lead}<span class="bd"><span class="tt">${esc(it.title)}</span><span class="sb">${esc(sub)}</span></span>
    <span class="rt">${t != null ? esc(timeStr(t)) : ''}</span></div>`);
}

function timerRow(tm, now) {
  const left = (tm.end - now) / 1000;
  const p = Math.min(1, Math.max(0, 1 - left / tm.seconds));
  return sw('timer', tm.id, `<div class="row" data-act="openTimer" data-id="${esc(tm.id)}" role="button">
    <span class="ic">${I.timer}</span>
    <span class="bd"><span class="tt">${esc(tm.title)}</span><span class="progress"><i data-prog="${esc(tm.id)}" style="width:${(p * 100).toFixed(1)}%"></i></span></span>
    <span class="rt" data-remain="${esc(tm.id)}">${left > 0 ? dur(left) : 'Bitti'}</span></div>`);
}

function homeView() {
  const now = Date.now();
  const up = upcoming(now);
  const nx = up[0];
  let next;
  if (nx) {
    const src = nx.timer || nx.task || nx.it;
    const title = nx.timer ? nx.timer.title : nx.task ? nx.task.text : nx.it.title;
    const rule = nx.task ? nx.task.rule : nx.it && nx.it.rule;
    const sub = nx.timer ? `Sayaç · ${dur((nx.t - now) / 1000)} kaldı` : `${nx.task ? projName(nx.task.pid) + ' · ' : ''}${formatWhen(nx.t, now)}${rule.type !== 'once' ? ' · ' + formatRule(rule) : ''}`;
    next = `<div class="card next" data-act="${nx.timer ? 'openTimer' : nx.task ? 'openTask' : 'openItem'}" data-id="${esc(src.id)}" role="button">
      <i class="orb"></i><div class="eyebrow">Sıradaki</div><div class="t serif">${esc(title)}</div><div class="w">${esc(sub)}</div></div>`;
  } else {
    next = `<div class="card empty"><span class="serif">Işık bekliyor.</span>Ortadaki düğmeye dokun ve söyle:<br>“yarın 9'da dişçi”, “5 dakika sayaç”, “markete süt ekle”.</div>`;
  }
  const quick = `<div class="tpl-grid" style="grid-template-columns:repeat(4,minmax(0,1fr));margin-top:12px">
    ${[['newReminder', I.bell, 'Hatırlat'], ['newNote', I.note, 'Not'], ['newTimer', I.timer, 'Sayaç'], ['openTemplates', I.spark, 'Şablon']].map(([a, ic, l]) =>
      `<button class="tpl" style="min-height:76px;align-items:center;justify-content:center;gap:8px;padding:12px 4px" data-act="${a}"><span class="ic" style="display:grid;place-items:center">${ic.replace('<svg', '<svg style="width:22px;height:22px;stroke:var(--accent);fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round"')}</span><span style="font-size:12.5px;color:var(--text)">${l}</span></button>`).join('')}
  </div>
  <button class="btn ghost paste" data-act="pasteIn">${I.paste}Kopyaladığımı ekle</button>`;

  const timers = state.timers.filter((t) => t.end > now - 60000);
  const timersHtml = timers.length ? `<div class="section"><h2>Sayaçlar</h2></div><div class="card rows" style="padding:4px 16px">${timers.map((t) => timerRow(t, now)).join('')}</div>` : '';

  const cds = state.countdowns.slice().sort((x, y) => x.at - y.at);
  const cdHtml = cds.length ? `<div class="section"><h2>Geri sayımlar</h2></div><div class="card rows" style="padding:4px 16px">${cds.map((c) =>
    sw('cd', c.id, `<div class="row ${c.at <= now ? 'past' : ''}" data-act="openCountdown" data-id="${esc(c.id)}" role="button"><span class="ic">${I.hourglass}</span>
      <span class="bd"><span class="tt">${esc(c.title)}</span><span class="sb">${esc(shortWhen(c.at, now))}</span></span>
      <span class="rt" style="text-align:right;line-height:1.15"><span data-cdd="${esc(c.id)}">${c.at > now ? cdParts(c.at - now).d : 'Geldi'}</span><span data-cdu="${esc(c.id)}" style="font-size:12px"> ${c.at > now ? 'gün' : ''}</span><br><small data-cdr="${esc(c.id)}" style="font-size:12px;color:var(--muted)">${c.at > now ? cdParts(c.at - now).rest : ''}</small></span></div>`)).join('')}</div>` : '';

  const a = dayStart(now), b = a + DAY - 1;
  const today = [];
  for (const it of state.items) {
    if (it.paused) continue;
    for (const t of occurrencesBetween(it.rule, a, b, it.rule.type === 'interval' ? 30 : 4)) today.push({ t, it });
  }
  for (const tk of state.tasks) {
    if (tk.done || !tk.rule) continue;
    for (const t of occurrencesBetween(tk.rule, a, b, 4)) today.push({ t, tk });
  }
  today.sort((x, y) => x.t - y.t);
  const todayHtml = today.length
    ? `<div class="card rows" style="padding:4px 16px">${today.map(({ t, it, tk }) => tk ? taskRow(tk, now, t, true) : itemRow(it, t, now)).join('')}</div>`
    : `<div class="card empty" style="padding:18px">Bugün için kayıt yok.</div>`;

  const soon = up.filter((x) => x.it && x.t > b && x.t < b + 7 * DAY).slice(0, 6);
  const soonHtml = soon.length ? `<div class="section"><h2>Bu hafta</h2></div><div class="card rows" style="padding:4px 16px">${soon.map(({ t, it }) =>
    itemRow(it, t, now).replace(/<span class="rt">[^<]*<\/span>/, `<span class="rt" style="font-size:13px">${esc(shortWhen(t, now))}</span>`)).join('')}</div>` : '';

  return top(greeting(), todayLabel(), '', `<button class="icon-btn" data-act="tab" data-tab="settings" aria-label="Ayarlar">${I.gear}</button>`) +
    `<main>${next}${quick}${timersHtml}${cdHtml}<div class="section"><h2>Bugün</h2></div>${todayHtml}${soonHtml}</main>`;
}

function planView() {
  const now = Date.now();
  const withT = state.items.map((it) => ({ it, t: nextOf(it, now) }));
  const onceUp = withT.filter((x) => x.it.rule.type === 'once' && x.t != null).sort((a, b) => a.t - b.t);
  const rep = withT.filter((x) => x.it.rule.type !== 'once' && x.it.kind !== 'routine').sort((a, b) => (a.t ?? Infinity) - (b.t ?? Infinity));
  const rout = withT.filter((x) => x.it.kind === 'routine').sort((a, b) => (a.t ?? Infinity) - (b.t ?? Infinity));
  const past = withT.filter((x) => x.it.rule.type === 'once' && x.t == null).sort((a, b) => (b.it.rule.at || 0) - (a.it.rule.at || 0)).slice(0, 30);
  const row = ({ it, t }) => itemRow(it, t, now).replace(/<span class="rt">[^<]*<\/span>/, `<span class="rt" style="font-size:13px">${t != null ? esc(shortWhen(t, now)) : ''}</span>`);
  const block = (title, arr, act = '') => arr.length ? `<div class="section"><h2>${title}</h2>${act}</div><div class="card rows" style="padding:4px 16px">${arr.map(row).join('')}</div>` : '';
  const empty = !state.items.length ? `<div class="card empty" style="margin-top:12px"><span class="serif">Plan boş.</span>Yeni bir hatırlatma ekle ya da hazır şablonlardan seç: MTV, emlak vergisi, araç muayenesi, iş rutinleri…</div>` : '';
  return top('Plan', 'Hatırlatmalar ve rutinler', '', `<button class="icon-btn" data-act="newReminder" aria-label="Yeni">${I.plus}</button>`) +
    `<main><div class="btns" style="margin-top:0"><button class="btn" data-act="newReminder">Yeni hatırlatma</button><button class="btn ghost" data-act="openTemplates">Şablonlar</button></div>
    ${empty}${block('Yaklaşan', onceUp)}${(() => {
      const tk = state.tasks.filter((t) => t.rule && !t.done).map((t) => ({ t, at: nextOccurrence(t.rule, now) })).filter((x) => x.at != null).sort((a, b) => a.at - b.at);
      return tk.length ? `<div class="section"><h2>İşlerden</h2></div><div class="card rows" style="padding:4px 16px">${tk.map(({ t }) => taskRow(t, now, null, false)).join('')}</div>` : '';
    })()}${block('Tekrarlayan', rep)}${block('Rutinler', rout)}${block('Geçmiş', past, past.length ? '<button data-act="clearPast">Temizle</button>' : '')}</main>`;
}

function notesHtml() {
  const q = lower(ui.q).trim();
  const ns = state.notes.filter((n) => !q || lower(n.text).includes(q)).sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.updated - a.updated);
  if (!ns.length) return `<div class="card empty"><span class="serif">${q ? 'Bulunamadı.' : 'Not yok.'}</span>${q ? '' : 'Mikrofona “not al …” de ya da Hızlı “Not” düğmesine bas.'}</div>`;
  return ns.map((n) => sw('note', n.id, `<button class="note" data-act="openNote" data-id="${esc(n.id)}"><p>${esc(n.text)}</p><small>${n.pinned ? '★ ' : ''}${esc(formatWhen(n.updated))}</small></button>`)).join('');
}
const notesSeg = () => `<div class="seg" style="margin:0 0 12px"><button class="${ui.notesSeg === 'isler' ? 'on' : ''}" data-act="nSeg" data-v="isler">İşler</button><button class="${ui.notesSeg === 'notlar' ? 'on' : ''}" data-act="nSeg" data-v="notlar">Notlar</button></div>`;
function notesView() {
  if (ui.notesSeg === 'isler') return islerView();
  return top('Notlar', `${state.notes.length} not`, '', `<button class="icon-btn" data-act="newNote" aria-label="Yeni not">${I.plus}</button>`) +
    `<main>${notesSeg()}<input class="search" id="q" placeholder="Notlarda ara" value="${esc(ui.q)}" autocomplete="off"><div id="noteList" style="margin-top:12px">${notesHtml()}</div></main>`;
}

// ---------------------------------------------------------------- İşler: proje başlıkları ve altlarındaki takip işleri
const projName = (pid) => { const p = state.projects.find((x) => x.id === pid); return p ? p.name : ''; };
const projTasks = (pid) => state.tasks.filter((t) => t.pid === pid);
const sortedProjects = () => state.projects.slice().sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.name.localeCompare(b.name, 'tr'));

function taskSub(t, now) {
  const parts = [];
  if (t.rule) {
    const nx = t.done ? null : nextOccurrence(t.rule, now);
    parts.push(t.rule.type === 'once' ? (nx ? formatWhen(nx, now) : 'Hatırlatma geçti') : `${formatRule(t.rule)}${nx ? ' · ' + shortWhen(nx, now) : ''}`);
  }
  if (t.note) parts.push(t.note.split('\n')[0]);
  return parts.join(' · ');
}
function taskRow(t, now, at = null, withProj = false) {
  const sub = withProj ? `${projName(t.pid)}${t.rule && t.rule.type !== 'once' ? ' · ' + formatRule(t.rule) : ''}` : taskSub(t, now);
  const right = at != null ? esc(timeStr(at)) : t.rule && !t.done ? `<span class="bellmark" aria-label="Hatırlatmalı">${I.bell}</span>` : '';
  return sw('task', t.id, `<div class="row ${t.done ? 'done' : ''} ${at != null && at < now ? 'past' : ''}" data-act="openTask" data-id="${esc(t.id)}" role="button">
    <span class="chk ${t.done ? 'on' : ''}" data-act="toggleTask" data-id="${esc(t.id)}" role="checkbox" aria-checked="${!!t.done}" aria-label="Bitti"></span>
    <span class="bd"><span class="tt">${esc(t.text)}</span>${sub ? `<span class="sb">${esc(sub)}</span>` : ''}</span><span class="rt">${right}</span></div>`);
}

function islerView() {
  const now = Date.now();
  const ps = sortedProjects();
  const open = state.tasks.filter((t) => !t.done).length;
  const rows = ps.map((p) => {
    const ts = projTasks(p.id), o = ts.filter((t) => !t.done);
    const nxs = o.filter((t) => t.rule).map((t) => nextOccurrence(t.rule, now)).filter((x) => x != null).sort((a, b) => a - b);
    const sub = o.length ? `${o.length} açık iş${nxs.length ? ' · hatırlatma ' + shortWhen(nxs[0], now) : ''}` : ts.length ? 'Hepsi bitti' : 'Henüz iş yok';
    return sw('proj', p.id, `<div class="row" data-act="openProject" data-id="${esc(p.id)}" role="button"><span class="ic">${I.folder}</span>
      <span class="bd"><span class="tt">${esc(p.name)}</span><span class="sb">${esc(sub)}</span></span><span class="rt">${o.length || ''}</span></div>`);
  }).join('');
  const body = ps.length ? `<div class="card rows" style="padding:4px 16px">${rows}</div>`
    : `<div class="card empty"><span class="serif">Başlık yok.</span>İş ve projelerini başlık olarak ekle; altına takip ettiğin işleri yaz.</div>`;
  return top('İşler', `${ps.length} başlık · ${open} açık iş`, '', `<button class="icon-btn" data-act="newProject" aria-label="Yeni başlık">${I.plus}</button>`) +
    `<main>${notesSeg()}${body}
    <div class="btns"><button class="btn ghost" data-act="newProject">Yeni başlık</button><button class="btn ghost" data-act="bulkProjects">Toplu ekle</button></div>
    <div class="btns"><button class="btn ghost" data-act="openAktar">${I.sync}Telefon ↔ bilgisayar aktar</button></div></main>`;
}

function projectView() {
  const p = state.projects.find((x) => x.id === ui.pid);
  if (!p) { ui.tab = 'notes'; return notesView(); }
  const now = Date.now();
  const ts = projTasks(p.id);
  const open = ts.filter((t) => !t.done).sort((a, b) => (b.created || 0) - (a.created || 0));
  const done = ts.filter((t) => t.done).sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0));
  const openHtml = open.length ? `<div class="card rows" style="padding:4px 16px">${open.map((t) => taskRow(t, now)).join('')}</div>`
    : `<div class="card empty" style="padding:18px">Açık iş yok.</div>`;
  const doneHtml = done.length ? `<div class="section"><h2>Bitenler (${done.length})</h2><button data-act="toggleShowDone">${ui.showDone ? 'Gizle' : 'Göster'}</button></div>
    ${ui.showDone ? `<div class="card rows" style="padding:4px 16px">${done.map((t) => taskRow(t, now)).join('')}</div><div class="btns"><button class="btn ghost" data-act="clearDoneTasks">Bitenleri sil</button></div>` : ''}` : '';
  return top(p.name, `${open.length} açık iş`, `<button class="icon-btn" data-act="tab" data-tab="notes" aria-label="Geri">${I.back}</button>`,
    `<button class="icon-btn" data-act="projectMenu" aria-label="Başlık ayarları">${I.dots}</button>`) +
    `<main><div class="addrow"><input class="inp" id="newTask" placeholder="Yeni iş yaz, Enter" autocomplete="off" enterkeyhint="done"><button class="btn" data-act="addTask">Ekle</button></div>
    ${openHtml}${doneHtml}</main>`;
}

function listsView() {
  const body = state.lists.length ? `<div class="card rows" style="padding:4px 16px">${state.lists.map((l) => {
    const open = l.items.filter((i) => !i.done).length;
    return `<div class="row" data-act="openList" data-id="${esc(l.id)}" role="button"><span class="ic">${I.list}</span><span class="bd"><span class="tt">${esc(l.name)}</span><span class="sb">${open ? `${open} öğe bekliyor` : 'Boş'}</span></span><span class="rt">${open || ''}</span></div>`;
  }).join('')}</div>` : `<div class="card empty"><span class="serif">Liste yok.</span>“Markete süt ve ekmek ekle” demen yeter.</div>`;
  return top('Listeler', 'Alışveriş ve yapılacaklar', '', `<button class="icon-btn" data-act="newList" aria-label="Yeni liste">${I.plus}</button>`) + `<main>${body}</main>`;
}

function settingsView() {
  const st = native.status();
  const brand = lower(st && st.brand);
  let brandTip = '';
  if (/xiaomi|redmi|poco/.test(brand)) brandTip = 'Xiaomi: Ayarlar › Uygulamalar › Lux › Otomatik başlatma açık; Pil tasarrufu › Kısıtlama yok.';
  else if (/samsung/.test(brand)) brandTip = 'Samsung: Ayarlar › Pil › Arka plan kullanım sınırları › Lux’u “Hiç uyumayan uygulamalar”a ekle.';
  else if (/huawei|honor/.test(brand)) brandTip = 'Huawei/Honor: Pil › Uygulama başlatma › Lux › Manuel yönet, hepsini aç.';
  else if (/oppo|realme|oneplus|vivo/.test(brand)) brandTip = 'Pil ayarlarında Lux için arka plan kısıtlamasını kapat ve otomatik başlatmaya izin ver.';
  const rowS = (ok, title, why, key) => `<div class="status"><span class="dot ${ok ? '' : 'bad'}"></span><span class="bd">${title}<small>${why}</small></span>${ok ? '' : `<button data-act="openSetting" data-w="${key}">Aç</button>`}</div>`;
  const perm = st ? [
    rowS(st.notif, 'Bildirimler', st.notif ? 'Açık' : 'Kapalıysa hatırlatma görünmez.', 'notif'),
    rowS(st.exact, 'Tam saatinde alarm', st.exact ? 'Açık: hatırlatmalar dakikasında çalar.' : 'Kapalıysa Android birkaç dakika geciktirebilir.', 'exact'),
    rowS(st.fullscreen, 'Kilit ekranında göster', st.fullscreen ? 'Açık' : 'Kapalıysa yalnız bildirim olarak görünür.', 'fullscreen'),
    rowS(st.battery, 'Pil kısıtlaması yok', st.battery ? 'Açık' : 'Önerilir; bazı telefonlar uygulamayı uyutur.', 'battery'),
    rowS(st.voice, 'Ses tanıma', st.voice ? 'Telefonun kendi tanıyıcısı kullanılıyor.' : 'Telefonda ses tanıma servisi bulunamadı (Google uygulaması gerekir).', 'voice'),
  ].join('') : `<div class="hint" style="margin:0 0 6px">Bilgisayardasın. Hatırlatmalar yalnız bu sekme açıkken çalar; zamanında olmasını telefondaki Lux sağlar.</div>
    ${window.Notification ? rowS(Notification.permission === 'granted', 'Masaüstü bildirimi', Notification.permission === 'granted' ? 'Açık: sekme arkadayken de bildirim gelir.' : 'Sekme arkadayken haber almak için aç.', 'webnotif') : ''}`;
  return top('Ayarlar', 'Lux', `<button class="icon-btn" data-act="tab" data-tab="home" aria-label="Geri">${I.back}</button>`) + `<main>
    <div class="section"><h2>Tema</h2></div>
    <div class="theme-pick">
      <button class="g ${state.theme === 'altin' ? 'on' : ''}" data-act="theme" data-t="altin"><b>Altın</b><span>Yıldızlı gece</span></button>
      <button class="x ${state.theme === 'gotik' ? 'on' : ''}" data-act="theme" data-t="gotik"><b>Gotik</b><span>Sis ve ruh ışığı</span></button>
    </div>
    <div class="section"><h2>Zamanında çalması için</h2></div>
    <div class="card" style="padding:6px 18px">${perm}</div>
    ${brandTip ? `<p class="hint" style="margin:10px 4px 0">${esc(brandTip)}</p>` : ''}
    <div class="section"><h2>Telefon ↔ bilgisayar</h2></div>
    <div class="card" style="padding:16px 18px"><p class="hint" style="margin:0 0 12px">Bilgisayarda aynı Lux: <b>kuleli2.github.io/calisma-kutuphanesi/lux/www</b>. Verileri iki cihaz arasında WhatsApp mesajıyla taşırsın; yapıştırınca birleşir.</p>
      <button class="btn ghost" style="width:100%" data-act="openAktar">Aktar</button></div>
    <div class="section"><h2>Yedek</h2></div>
    <div class="card" style="padding:16px 18px">
      <p class="hint" style="margin:0 0 12px">Veriler yalnız bu cihazda. Telefon Google yedeğini açıksa uygulamayla birlikte yedeklenir. Elle yedek için dosyayı Drive'a veya kendine gönder.</p>
      <div class="btns" style="margin:0"><button class="btn ghost" data-act="exportData">Dışa aktar</button><button class="btn ghost" data-act="importData">Geri yükle</button></div>
      <input type="file" id="importFile" accept="application/json,.json" class="hidden">
    </div>
    <div class="section"><h2>Söyleyebileceklerin</h2></div>
    <div class="card" style="padding:14px 18px;font-size:14px;line-height:1.9;color:var(--muted)">
      “yarın sabah 9'da dişçi”<br>“her pazartesi 10'da toplantı”<br>“her ayın 15'i kira”<br>“her yıl 31 temmuz MTV”<br>
      “her gün 9 ile 21 arası 2 saatte bir su iç”<br>“20 dakika sonra fırını kapat”<br>“çay için 5 dakika sayaç”<br>“tatile kadar geri sayım 15 temmuz”<br>“markete süt ve ekmek ekle”<br>“not al: kombi servisi 0212…”
    </div>
    <p class="hint" style="text-align:center;margin:22px 0 0">Lux ${esc(native.version())} · İnternet ve ücretli servis kullanmaz.</p>
  </main>`;
}

function dock() {
  const tabs = [['home', I.home, 'Bugün'], ['plan', I.plan, 'Plan'], null, ['notes', I.note, 'İşler'], ['lists', I.list, 'Listeler']];
  return `<nav class="dock">${tabs.map((t) => t
    ? `<button class="tab ${ui.tab === t[0] || (ui.tab === 'settings' && t[0] === 'home') || (ui.tab === 'project' && t[0] === 'notes') ? 'on' : ''}" data-act="tab" data-tab="${t[0]}">${t[1]}${t[2]}</button>`
    : `<div class="mic-wrap"><button class="mic" data-act="mic" aria-label="Konuş">${I.mic}</button></div>`).join('')}</nav>`;
}

function render() {
  const view = { home: homeView, plan: planView, notes: notesView, project: projectView, lists: listsView, settings: settingsView }[ui.tab] || homeView;
  const main = document.querySelector('#app main');
  const y = main ? main.scrollTop : 0;
  $('#app').innerHTML = view() + dock() + '<div id="layer"></div>';
  const m2 = document.querySelector('#app main');
  if (m2 && ui.keepScroll) m2.scrollTop = y;
  ui.keepScroll = false;
  renderLayer();
}
const rerender = () => { ui.keepScroll = true; render(); };

// ---------------------------------------------------------------- katmanlar
function renderLayer() {
  const L = $('#layer'); if (!L) return;
  let h = '';
  if (ui.sheet) h += `<div class="scrim" data-act="closeSheet"></div><div class="sheet" role="dialog"><div class="grab"></div>${sheetHtml()}</div>`;
  if (ui.listen) h += listenHtml();
  if (ui.toast) h += toastHtml();
  L.innerHTML = h;
  if (ui.sheet && ui.sheet.focus) { const el = L.querySelector(ui.sheet.focus); if (el) setTimeout(() => el.focus(), 60); ui.sheet.focus = null; }
}

// ---- Düzenleme taslağı
function ruleToDraft(rule) {
  const now = Date.now();
  const d = { rtype: 'once', date: dateStr(now + DAY), time: '09:00', days: [], mday: 1, every: 1, intMin: 120, fromH: 9, toH: 21 };
  if (!rule) return d;
  const t = rule.h != null ? hm(rule.h, rule.m) : '09:00';
  switch (rule.type) {
    case 'once': return { ...d, rtype: 'once', date: dateStr(rule.at), time: timeStr(rule.at) };
    case 'daily': return { ...d, rtype: 'daily', time: t };
    case 'weekly': return { ...d, rtype: 'weekly', time: t, days: rule.days || [] };
    case 'monthly': return { ...d, rtype: 'monthly', time: t, mday: rule.day, every: rule.every || 1 };
    case 'yearly': {
      const y = rule.anchor || new Date().getFullYear();
      return { ...d, rtype: 'yearly', time: t, date: `${y}-${pad(rule.month)}-${pad(rule.day)}`, every: rule.every || 1 };
    }
    case 'interval':
      if (rule.fromH == null && rule.everyMin % 1440 === 0) {
        const nx = nextOccurrence(rule, now) || rule.start;
        return { ...d, rtype: 'ndays', nd: rule.everyMin / 1440, date: dateStr(nx), time: timeStr(nx) };
      }
      return { ...d, rtype: 'interval', intMin: rule.everyMin, fromH: rule.fromH ?? 9, toH: rule.toH ?? 21 };
  }
  return d;
}
function draftToRule(d) {
  const [h, m] = (d.time || '09:00').split(':').map(Number);
  const now = new Date();
  switch (d.rtype) {
    case 'once': { const [y, mo, da] = d.date.split('-').map(Number); return { type: 'once', at: new Date(y, mo - 1, da, h, m).getTime() }; }
    case 'daily': return { type: 'daily', h, m };
    case 'weekly': return { type: 'weekly', days: d.days.length ? d.days.slice().sort() : [(now.getDay() + 6) % 7 + 1], h, m };
    case 'monthly': return { type: 'monthly', day: Number(d.mday), h, m, every: Number(d.every) || 1, anchor: `${now.getFullYear()}-${now.getMonth() + 1}` };
    case 'yearly': { const [y, mo, da] = d.date.split('-').map(Number); return { type: 'yearly', month: mo, day: da, h, m, every: Number(d.every) || 1, anchor: y }; }
    case 'ndays': {
      const [y, mo, da] = d.date.split('-').map(Number);
      return { type: 'interval', start: new Date(y, mo - 1, da, h, m).getTime(), everyMin: Math.max(1, Math.round(Number(d.nd) || 1)) * 1440 };
    }
    case 'none': return null;
    case 'interval': {
      const fromH = Number(d.fromH), toH = Number(d.toH);
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), fromH, 0).getTime();
      return { type: 'interval', start, everyMin: Number(d.intMin), fromH, toH };
    }
  }
}
function itemDraft(it) {
  return {
    id: it.id, kind: it.kind || 'reminder', title: it.title || '', body: it.body || '',
    alerts: (it.alerts && it.alerts.length ? it.alerts : [0]).slice(), paused: !!it.paused,
    checklist: (it.checklist || []).join('\n'), tpl: it.tpl, src: it.src || '', ...ruleToDraft(it.rule),
  };
}

const ALERTS = [[0, 'Tam zamanında'], [10, '10 dk'], [60, '1 saat'], [120, '2 saat'], [1440, '1 gün'], [2880, '2 gün'], [4320, '3 gün'], [10080, '1 hafta'], [20160, '2 hafta']];
const RTYPES = [['once', 'Bir kez'], ['daily', 'Her gün'], ['weekly', 'Haftalık'], ['monthly', 'Aylık'], ['yearly', 'Yıllık'], ['interval', 'Aralıklı']];
const chips = (arr, on, act, extra = '') => `<div class="chips">${arr.map(([v, l]) => `<button class="chip ${on(v) ? 'on' : ''}" data-act="${act}" data-v="${esc(v)}" ${extra}>${esc(l)}</button>`).join('')}</div>`;
const sel = (f, opts, val) => `<select class="inp" data-f="${f}">${opts.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(val) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;

function editSheet(d) {
  const timeF = `<div class="field"><label>Saat</label><input class="inp" type="time" data-f="time" value="${esc(d.time)}"></div>`;
  let when = '';
  if (d.rtype === 'once') when = `<div class="two"><div class="field"><label>Tarih</label><input class="inp" type="date" data-f="date" value="${esc(d.date)}"></div>${timeF}</div>`;
  if (d.rtype === 'daily') when = timeF;
  if (d.rtype === 'weekly') when = `<div class="field"><span class="lbl">Günler</span>${chips(['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map((g, i) => [i + 1, g]), (v) => d.days.includes(Number(v)), 'dDay')}
      <div class="chips" style="margin-top:4px"><button class="chip" data-act="dDays" data-v="1,2,3,4,5">Hafta içi</button><button class="chip" data-act="dDays" data-v="6,7">Hafta sonu</button></div></div>${timeF}`;
  if (d.rtype === 'monthly') when = `<div class="two"><div class="field"><label>Ayın günü</label>${sel('mday', [...Array.from({ length: 31 }, (_, i) => [i + 1, `${i + 1}.`]), [-1, 'Son gün']], d.mday)}</div>${timeF}</div>
      <div class="field"><label>Sıklık</label>${sel('every', [[1, 'Her ay'], [2, '2 ayda bir'], [3, '3 ayda bir'], [6, '6 ayda bir']], d.every)}</div>`;
  if (d.rtype === 'yearly') when = `<div class="two"><div class="field"><label>İlk / sıradaki tarih</label><input class="inp" type="date" data-f="date" value="${esc(d.date)}"></div>${timeF}</div>
      <div class="field"><label>Sıklık</label>${sel('every', [[1, 'Her yıl'], [2, '2 yılda bir'], [3, '3 yılda bir']], d.every)}</div>`;
  if (d.rtype === 'interval') {
    const hrs = Array.from({ length: 25 }, (_, i) => [i, `${pad(i)}:00`]);
    when = `<div class="field"><label>Ne sıklıkla</label>${sel('intMin', [[15, '15 dakikada bir'], [30, '30 dakikada bir'], [60, 'Saatte bir'], [90, '1,5 saatte bir'], [120, '2 saatte bir'], [180, '3 saatte bir'], [240, '4 saatte bir']], d.intMin)}</div>
      <div class="two"><div class="field"><label>Başlangıç</label>${sel('fromH', hrs.slice(0, 24), d.fromH)}</div><div class="field"><label>Bitiş</label>${sel('toH', hrs.slice(1), d.toH)}</div></div>`;
  }
  const routine = d.kind === 'routine';
  return `<h3 class="serif">${d.id ? 'Düzenle' : routine ? 'Yeni rutin' : 'Yeni hatırlatma'}</h3>
    <div class="field"><label>Başlık</label><input class="inp" data-f="title" value="${esc(d.title)}" placeholder="Ne hatırlatayım?" autocomplete="off"></div>
    <div class="seg" style="margin:0 0 14px"><button class="${!routine ? 'on' : ''}" data-act="dKind" data-v="reminder">Hatırlatma</button><button class="${routine ? 'on' : ''}" data-act="dKind" data-v="routine">Rutin (maddeli)</button></div>
    <div class="field"><span class="lbl">Tekrar</span>${chips(RTYPES, (v) => v === d.rtype, 'dType')}</div>
    ${when}
    <div class="field"><span class="lbl">Haber ver</span>${chips(ALERTS, (v) => d.alerts.includes(Number(v)), 'dAlert')}</div>
    ${routine ? `<div class="field"><label>Maddeler (her satıra bir tane)</label><textarea class="inp" data-f="checklist" rows="5">${esc(d.checklist)}</textarea></div>` : ''}
    <div class="field"><label>Not</label><input class="inp" data-f="body" value="${esc(d.body)}" placeholder="İsteğe bağlı" autocomplete="off"></div>
    ${d.src ? `<div class="field"><span class="lbl">Gelen metin</span><div class="quote">${esc(d.src)}</div></div>` : ''}
    ${d.err ? `<p class="hint" style="color:var(--danger)">${esc(d.err)}</p>` : ''}
    <div class="btns"><button class="btn" data-act="saveItem">Kaydet</button></div>
    ${d.id ? `<div class="btns"><button class="btn ghost" data-act="pauseItem">${d.paused ? 'Sürdür' : 'Duraklat'}</button><button class="btn danger" data-act="deleteItem">Sil</button></div>` : ''}`;
}

function routineSheet(it) {
  const done = routineChecks(it);
  const now = Date.now();
  const nx = nextOf(it, now);
  return `<h3 class="serif">${esc(it.title)}</h3>
    <p class="hint">${esc(formatRule(it.rule))}${nx ? ' · sıradaki: ' + esc(formatWhen(nx, now)) : ''}. İşaretler her tekrarda sıfırlanır.</p>
    <div class="card rows" style="padding:4px 16px;margin-bottom:14px">${(it.checklist || []).map((c, i) =>
      `<div class="row ${done.includes(i) ? 'done' : ''}" data-act="checkItem" data-i="${i}" role="checkbox" aria-checked="${done.includes(i)}"><span class="chk ${done.includes(i) ? 'on' : ''}"></span><span class="bd"><span class="tt">${esc(c)}</span></span></div>`).join('') || '<div class="empty">Madde yok.</div>'}</div>
    <div class="btns"><button class="btn ghost" data-act="editRoutine">Düzenle</button><button class="btn" data-act="closeSheet">Kapat</button></div>`;
}

// ---- Başka uygulamadan gelen ya da kopyalanan metin
function sharedSheet(s) {
  const head = `<h3 class="serif">${s.step === 'list' ? 'Hangi listeye?' : 'Ne yapayım?'}</h3><div class="quote">${esc(s.text)}</div>`;
  if (s.step === 'list') {
    const n = sharedItems(s.text).length;
    return `${head}<p class="hint">${n} öğe eklenecek.</p>
      <div class="chips" style="margin-bottom:14px">${state.lists.map((l) => `<button class="chip" data-act="shList" data-id="${esc(l.id)}">${esc(l.name)}</button>`).join('')}<button class="chip" data-act="shList" data-id="">+ Yeni liste</button></div>
      <div class="btns"><button class="btn ghost" data-act="shBack">Geri</button></div>`;
  }
  const f = s.found[s.sel];
  const others = `<div class="btns"><button class="btn ghost" data-act="shNote">Not al</button><button class="btn ghost" data-act="shStep">Listeye ekle</button></div>`;
  if (!f) return `${head}<p class="hint">Gün ya da saat bulamadım.</p>
    <div class="btns"><button class="btn" data-act="shNote">Not al</button></div>
    <div class="btns"><button class="btn ghost" data-act="shEdit">Zaman seç</button><button class="btn ghost" data-act="shStep">Listeye ekle</button></div>`;
  const pick = s.found.length > 1 ? `<div class="field"><span class="lbl">Birden çok zaman var, hangisi?</span><div class="chips">${s.found.map((x, i) =>
    `<button class="chip ${i === s.sel ? 'on' : ''}" data-act="shPick" data-i="${i}">${esc(x.rule.type === 'once' ? formatWhen(x.rule.at) : formatRule(x.rule))}</button>`).join('')}</div></div>` : '';
  const when = f.rule.type === 'once'
    ? `<div class="two"><div class="field"><label>Tarih</label><input class="inp" type="date" data-f="date" value="${esc(s.date)}"></div><div class="field"><label>Saat</label><input class="inp" type="time" data-f="time" value="${esc(s.time)}"></div></div>`
    : `<p class="hint">${esc(formatRule(f.rule))}</p>`;
  const warn = s.err || (f.past ? 'Bu zaman geçmiş. İleri bir zaman seç.' : '');
  return `${head}${pick}
    <div class="field"><label>Başlık</label><input class="inp" data-f="title" value="${esc(s.title)}" autocomplete="off"></div>${when}
    ${warn ? `<p class="hint" style="color:var(--danger)">${esc(warn)}</p>` : f.timed ? '' : `<p class="hint">Metinde saat yok; ${esc(s.time || '09:00')} yazdım. Değiştirebilirsin.</p>`}
    <div class="btns"><button class="btn" data-act="shRemind">Hatırlat</button></div>${others}
    <div class="btns"><button class="btn ghost" data-act="shEdit">Ayrıntılı ayarla</button></div>`;
}
function pickShared(s, i) {
  const f = s.found[i]; s.sel = i; s.err = '';
  s.title = f ? f.title : s.fallback;
  if (f && f.rule.type === 'once') { s.date = dateStr(f.rule.at); s.time = timeStr(f.rule.at); }
}
function openShared(raw, from) {
  if (looksLikePack(raw)) { if (!AKTARIM_ACIK) { toast({ k: 'Aktarım kapalı', v: 'Lux tek cihaz için ayarlı; dışarıdan gelen aktarım alınmıyor.' }, 5000); return; } importPack(raw).then((r) => { if (r.err) toast({ k: 'Aktarılamadı', v: r.err }, 6000); }); return; }
  const r = readShared(raw);
  if (!r.text) { toast({ k: 'Boş geldi', v: 'Eklenecek yazı bulamadım' }, 3500); return; }
  const s = { type: 'shared', from, text: r.text, found: r.found, fallback: r.title };
  pickShared(s, 0);
  voice.cancel();
  openSheet(s);
}
// Paylaşarak gelindiyse kaydettikten sonra önceki uygulamaya döner
function doneShared(s, t) {
  commit(); ui.sheet = null; rerender();
  if (s.from === 'share' && isNative) native.leave(`${t.k}: ${t.v}${t.s ? ' · ' + t.s : ''}`);
  else toast(t);
}

function noteSheet(s) {
  return `<h3 class="serif">${s.id ? 'Not' : 'Yeni not'}</h3>
    <div class="field"><textarea class="inp" id="noteText" data-f="text" rows="8" placeholder="Yaz…">${esc(s.text)}</textarea></div>
    <div class="btns"><button class="btn" data-act="saveNote">Kaydet</button></div>
    ${s.id ? `<div class="btns"><button class="btn ghost" data-act="pinNote">${s.pinned ? 'Sabitlemeyi kaldır' : 'Sabitle'}</button><button class="btn ghost" data-act="noteToReminder">Hatırlatma yap</button><button class="btn danger" data-act="deleteNote">Sil</button></div>` : ''}`;
}

function listSheet(l) {
  const open = l.items.filter((i) => !i.done), done = l.items.filter((i) => i.done);
  const r = (i) => sw('li', i.id, `<div class="row ${i.done ? 'done' : ''}" data-act="toggleListItem" data-i="${esc(i.id)}" role="checkbox" aria-checked="${!!i.done}"><span class="chk ${i.done ? 'on' : ''}"></span><span class="bd"><span class="tt">${esc(i.t)}</span></span></div>`);
  return `<div style="display:flex;gap:10px;align-items:center;margin-bottom:12px"><input class="inp serif" data-f="name" value="${esc(l.name)}" style="font-size:26px;height:54px;background:transparent;border-color:transparent;padding:0"></div>
    <div style="display:flex;gap:8px;margin-bottom:12px"><input class="inp" id="newItem" placeholder="Ekle (virgülle birden çok)" autocomplete="off" enterkeyhint="done"><button class="btn" data-act="addListItem" style="height:50px">Ekle</button></div>
    <div class="card rows" style="padding:4px 16px;margin-bottom:12px">${open.map(r).join('') || '<div class="empty" style="padding:14px">Hepsi tamam.</div>'}${done.map(r).join('')}</div>
    <div class="btns">${done.length ? '<button class="btn ghost" data-act="clearDone">İşaretlileri sil</button>' : ''}<button class="btn danger" data-act="deleteList">Listeyi sil</button></div>`;
}

function countdownForm(s) {
  return `<h3 class="serif">${s.id ? 'Geri sayımı düzenle' : 'Sayaç'}</h3>
    ${s.id ? '' : `<div class="seg" style="margin:0 0 14px"><button data-act="tMode" data-v="dur">Süre</button><button class="on" data-act="tMode" data-v="date">Tarihe kadar</button></div>`}
    <div class="field"><label>Ne için</label><input class="inp" data-f="title" value="${esc(s.title)}" placeholder="Tatil, düğün, sınav…" autocomplete="off"></div>
    <div class="two"><div class="field"><label>Tarih</label><input class="inp" type="date" data-f="date" value="${esc(s.date)}"></div><div class="field"><label>Saat</label><input class="inp" type="time" data-f="time" value="${esc(s.time)}"></div></div>
    <div class="field"><span class="lbl">Haber ver</span>${chips([[0, 'Geldiğinde'], [1440, '1 gün önce'], [10080, '1 hafta önce'], [43200, '1 ay önce']], (v) => s.alerts.includes(Number(v)), 'cAlert')}</div>
    ${s.err ? `<p class="hint" style="color:var(--danger)">${esc(s.err)}</p>` : ''}
    <div class="btns"><button class="btn" data-act="saveCountdown">${s.id ? 'Kaydet' : 'Geri sayımı başlat'}</button></div>`;
}

function countdownSheet(c) {
  const { d, rest } = cdParts(c.at - Date.now());
  const past = c.at <= Date.now();
  return `<h3 class="serif">${esc(c.title)}</h3>
    <div style="text-align:center;margin:6px 0 18px">
      <div class="serif" style="font-size:84px;line-height:1" data-cdd="${esc(c.id)}">${past ? 'Geldi' : d}</div>
      <div class="muted" style="font-size:15px;margin-top:2px" data-cdu="${esc(c.id)}">${past ? '' : 'gün'}</div>
      <div style="font-size:26px;margin-top:10px;font-variant-numeric:tabular-nums;color:var(--accent)" data-cdr="${esc(c.id)}">${past ? '' : rest}</div>
      <div class="muted" style="margin-top:10px;font-size:14px">${esc(fullDate(c.at))}</div></div>
    <div class="btns"><button class="btn ghost" data-act="editCountdown">Düzenle</button><button class="btn danger" data-act="deleteCountdown">Sil</button></div>
    <div class="btns"><button class="btn" data-act="closeSheet">Kapat</button></div>`;
}

function timerSheet(s) {
  if (s.mode === 'date') return countdownForm(s);
  const presets = [[1, '1 dk'], [3, '3 dk'], [5, '5 dk'], [10, '10 dk'], [15, '15 dk'], [20, '20 dk'], [25, '25 dk'], [30, '30 dk'], [45, '45 dk'], [60, '1 saat']];
  return `<h3 class="serif">Sayaç</h3>
    <div class="seg" style="margin:0 0 14px"><button class="on" data-act="tMode" data-v="dur">Süre</button><button data-act="tMode" data-v="date">Tarihe kadar</button></div>
    <div class="field"><label>Ad</label><input class="inp" data-f="title" value="${esc(s.title)}" placeholder="Çay, fırın, mola…" autocomplete="off"></div>
    <div class="field"><span class="lbl">Süre</span>${chips(presets, (v) => Number(v) === Number(s.min), 'tPreset')}</div>
    <div class="field"><label>Ya da dakika yaz</label><input class="inp" type="number" inputmode="decimal" min="0.1" step="any" data-f="min" value="${esc(s.min)}"></div>
    <div class="btns"><button class="btn" data-act="startTimer">Başlat</button></div>`;
}

function runningTimerSheet(tm) {
  return `<h3 class="serif">${esc(tm.title)}</h3>
    <div style="text-align:center;margin:8px 0 18px"><div class="serif" style="font-size:72px;line-height:1;font-variant-numeric:tabular-nums" data-remain="${esc(tm.id)}">${dur((tm.end - Date.now()) / 1000)}</div>
    <div class="muted" style="margin-top:8px;font-size:14px">${esc(timeStr(tm.end))}'de bitecek</div></div>
    <div class="btns"><button class="btn ghost" data-act="timerAdd" data-v="1">+1 dk</button><button class="btn ghost" data-act="timerAdd" data-v="5">+5 dk</button></div>
    <div class="btns"><button class="btn danger" data-act="timerStop">Durdur</button><button class="btn" data-act="closeSheet">Kapat</button></div>`;
}

function templatesSheet() {
  const groups = [...new Set(TEMPLATES.map((t) => t.group))];
  return `<h3 class="serif">Şablonlar</h3><p class="hint">Hazır olanlar hemen eklenir; tarih isteyenler önce açılır, sen düzenlersin.</p>` +
    groups.map((g) => `<div class="section" style="margin-top:10px"><h2>${g}</h2></div><div class="tpl-grid">${TEMPLATES.map((t, i) => t.group !== g ? '' :
      `<button class="tpl" data-act="useTemplate" data-i="${i}"><b>${esc(t.name)}</b><span>${esc(t.sub)}</span></button>`).join('')}</div>`).join('');
}

const TRTYPES = [['none', 'Yok'], ['once', 'Bir kez'], ['daily', 'Her gün'], ['weekly', 'Haftalık'], ['monthly', 'Aylık'], ['ndays', 'Her N günde']];
function taskSheet(s) {
  const d = s.d;
  const timeF = `<div class="field"><label>Saat</label><input class="inp" type="time" data-f="time" value="${esc(d.time)}"></div>`;
  let when = '';
  if (d.rtype === 'once') when = `<div class="two"><div class="field"><label>Tarih</label><input class="inp" type="date" data-f="date" value="${esc(d.date)}"></div>${timeF}</div>`;
  if (d.rtype === 'daily') when = timeF;
  if (d.rtype === 'weekly') when = `<div class="field"><span class="lbl">Günler</span>${chips(['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map((g, i) => [i + 1, g]), (v) => d.days.includes(Number(v)), 'dDay')}</div>${timeF}`;
  if (d.rtype === 'monthly') when = `<div class="two"><div class="field"><label>Ayın günü</label>${sel('mday', [...Array.from({ length: 31 }, (_, i) => [i + 1, `${i + 1}.`]), [-1, 'Son gün']], d.mday)}</div>${timeF}</div>`;
  if (d.rtype === 'ndays') when = `<div class="field"><label>Kaç günde bir</label><input class="inp" type="number" inputmode="numeric" min="1" max="365" data-f="nd" value="${esc(d.nd || 3)}"></div>
    <div class="two"><div class="field"><label>İlk hatırlatma</label><input class="inp" type="date" data-f="date" value="${esc(d.date)}"></div>${timeF}</div>`;
  const ps = sortedProjects();
  return `<h3 class="serif">${s.id ? 'İş' : 'Yeni iş'}</h3>
    <div class="field"><label>İş</label><input class="inp" data-f="text" value="${esc(d.text)}" placeholder="Ne takip edilecek?" autocomplete="off"></div>
    <div class="field"><label>Ayrıntı</label><textarea class="inp" data-f="note" rows="3" placeholder="Kime sorulacak, ne bekleniyor… (isteğe bağlı)">${esc(d.note)}</textarea></div>
    <div class="field"><span class="lbl">Hatırlat</span>${chips(TRTYPES, (v) => v === d.rtype, 'dType')}</div>
    ${when}
    ${ps.length > 1 ? `<div class="field"><label>Başlık</label>${sel('pid', ps.map((p) => [p.id, p.name]), d.pid)}</div>` : ''}
    ${d.err ? `<p class="hint" style="color:var(--danger)">${esc(d.err)}</p>` : ''}
    <div class="btns"><button class="btn" data-act="saveTask">Kaydet</button></div>
    ${s.id ? `<div class="btns"><button class="btn ghost" data-act="taskDoneToggle">${d.done ? 'Açık işe çevir' : 'Bitti olarak işaretle'}</button><button class="btn danger" data-act="deleteTask">Sil</button></div>` : ''}`;
}
function projectSheet(p) {
  return `<h3 class="serif">Başlık</h3>
    <div class="field"><label>Ad</label><input class="inp" data-f="name" value="${esc(p.name)}" autocomplete="off"></div>
    <div class="btns"><button class="btn" data-act="saveProject">Kaydet</button></div>
    <div class="btns"><button class="btn ghost" data-act="moveProject" data-v="-1">Yukarı taşı</button><button class="btn ghost" data-act="moveProject" data-v="1">Aşağı taşı</button></div>
    <div class="btns"><button class="btn danger" data-act="deleteProject">Başlığı ve işlerini sil</button></div>`;
}
function bulkSheet(s) {
  return `<h3 class="serif">${s.single ? 'Yeni başlık' : 'Toplu ekle'}</h3>
    <p class="hint">${s.single ? 'Başlığın adını yaz. İstersen alt satırlara başında tire (-) ile işlerini de ekle.' : ''} Her satır bir başlık olur. Başında tire (-) olan satırlar bir üstteki başlığın işi olur. Aynı adlı başlık varsa yenisi açılmaz, işler ona eklenir. Baştaki “1-”, “2.” gibi numaralar atılır.</p>
    <div class="field"><textarea class="inp" id="bulkText" data-f="text" rows="10" placeholder="Hastane projesi&#10;- Teklifleri topla&#10;- Hakediş kontrolü&#10;Depo projesi">${esc(s.text || '')}</textarea></div>
    ${s.err ? `<p class="hint" style="color:var(--danger)">${esc(s.err)}</p>` : ''}
    <div class="btns"><button class="btn" data-act="saveBulk">Ekle</button></div>`;
}
function aktarSheet(s) {
  if (!AKTARIM_ACIK) return `<h3 class="serif">Yedek</h3>
    <p class="hint">Lux tek cihaz için ayarlı. Verini yedeklemek istersen aşağıdakini kendine gönder ya da kopyala; güvenlik için dışarıdan gelen aktarım metni <b>alınmıyor</b>.</p>
    <div class="btns"><button class="btn" data-act="aktarSend">${isNative ? 'Gönder (WhatsApp…)' : 'Gönder / kopyala'}</button><button class="btn ghost" data-act="aktarCopy">Kopyala</button></div>
    <p class="hint" style="margin-top:14px">WhatsApp\'a giden her şey senin hesabından geçer; gizli kalması gereken bilgileri buraya yazma.</p>`;
  return `<h3 class="serif">Aktar</h3>
    <p class="hint">Sunucu yok; veriyi bir mesajla sen taşırsın. <b>Gönderen cihazda:</b> “Gönder”e bas, WhatsApp'ta kendine gönder. <b>Alan cihazda:</b> mesajın tamamını kopyala, aşağıya yapıştır, “Birleştir”e bas. İki tarafta yapılan değişiklikler birleşir; aynı işi iki yerde değiştirdiysen son değiştirilen kalır.</p>
    <div class="btns"><button class="btn" data-act="aktarSend">${isNative ? 'Gönder (WhatsApp…)' : 'Gönder / kopyala'}</button><button class="btn ghost" data-act="aktarCopy">Kopyala</button></div>
    <div class="section" style="margin-top:18px"><h2>Gelen metin</h2></div>
    <div class="field"><textarea class="inp" id="aktarIn" data-f="text" rows="4" placeholder="LUX-AKTARIM:… ile başlayan mesajı buraya yapıştır">${esc(s.text || '')}</textarea></div>
    ${s.err ? `<p class="hint" style="color:var(--danger)">${esc(s.err)}</p>` : ''}
    <div class="btns"><button class="btn ghost" data-act="aktarClip">Panodan al</button><button class="btn" data-act="aktarMerge">Birleştir</button></div>
    <p class="hint" style="margin-top:14px">Mesajda işlerin açık hâli değil, şifresiz ama okunması zor bir kod olur. Yine de WhatsApp'a giden her şey senin hesabından geçer; gizli kalması gereken bilgileri buraya yazma.</p>`;
}

function sheetHtml() {
  const s = ui.sheet;
  switch (s.type) {
    case 'edit': return editSheet(s.d);
    case 'routine': { const it = state.items.find((x) => x.id === s.id); return it ? routineSheet(it) : ''; }
    case 'note': return noteSheet(s);
    case 'task': return taskSheet(s);
    case 'project': { const p = state.projects.find((x) => x.id === s.id); return p ? projectSheet({ ...p, name: s.name ?? p.name }) : ''; }
    case 'bulk': return bulkSheet(s);
    case 'aktar': return aktarSheet(s);
    case 'shared': return sharedSheet(s);
    case 'list': { const l = state.lists.find((x) => x.id === s.id); return l ? listSheet(l) : ''; }
    case 'timer': return timerSheet(s);
    case 'countdown': { const c = state.countdowns.find((x) => x.id === s.id); return c ? countdownSheet(c) : ''; }
    case 'runningTimer': { const tm = state.timers.find((x) => x.id === s.id); return tm ? runningTimerSheet(tm) : ''; }
    case 'templates': return templatesSheet();
  }
  return '';
}

// ---- Dinleme ekranı
const MODES = [['auto', 'Otomatik'], ['reminder', 'Hatırlat'], ['note', 'Not'], ['timer', 'Sayaç']];
function listenHtml() {
  const l = ui.listen;
  const said = l.text ? esc(l.text) : (l.state === 'error' ? esc(l.err) : (l.state === 'typing' ? 'Yaz ve gönder.' : 'Dinliyorum…'));
  return `<div class="listen" role="dialog" aria-label="Lux dinliyor">
    <div class="said serif ${l.text ? '' : 'wait'}" id="said">${said}</div>
    ${l.state === 'typing' || l.state === 'error' ? `<div class="typebox"><input class="inp" id="typeIn" placeholder="ör. yarın 9'da dişçi" autocomplete="off" enterkeyhint="send"><button class="btn" data-act="sendTyped">Gönder</button></div>` : ''}
    <div class="orb" data-act="${l.state === 'listening' ? 'stopListen' : 'restartListen'}"><i id="lvl"></i></div>
    <div class="lbl">${l.state === 'listening' ? 'Bitince dokun ya da sus' : l.state === 'error' ? 'Tekrar denemek için ışığa dokun' : 'Konuşmak için ışığa dokun'}</div>
    <div style="margin-top:18px">${chips(MODES, (v) => v === l.mode, 'lMode')}</div>
    <div class="row2"><button class="btn ghost" data-act="cancelListen">Vazgeç</button>${l.state !== 'typing' ? '<button class="btn ghost" data-act="typeInstead">Yazarak</button>' : ''}</div>
  </div>`;
}

function toastHtml() {
  const t = ui.toast;
  return `<div class="toast" role="status"><div class="bd"><div class="k">${esc(t.k)}</div><div class="v serif">${esc(t.v)}</div>${t.s ? `<div class="s">${esc(t.s)}</div>` : ''}</div>
    ${t.edit ? '<button data-act="toastEdit">Düzenle</button>' : ''}${t.undo ? '<button data-act="toastUndo">Geri al</button>' : ''}</div>`;
}
let toastTimer = 0;
function toast(t, ms = 5200) {
  ui.toast = t; renderLayer();
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { ui.toast = null; renderLayer(); }, ms);
}

// ---------------------------------------------------------------- ses
function openListen(mode = 'auto') {
  ui.sheet = null;
  ui.listen = { mode, text: '', state: voice.available() ? 'listening' : 'typing', err: '' };
  renderLayer();
  native.vibrate(20);
  if (ui.listen.state === 'listening') voice.start(onVoice);
  else setTimeout(() => { const i = $('#typeIn'); i && i.focus(); }, 80);
}

function onVoice(type, text) {
  const l = ui.listen; if (!l) return;
  if (type === 'level') {
    const v = Math.max(0, Math.min(1, (Number(text) + 2) / 12));
    const el = $('#lvl'); if (el) el.style.setProperty('--lv', (0.85 + v * 0.6).toFixed(3));
    return;
  }
  if (type === 'partial') { l.text = text; const s = $('#said'); if (s) { s.textContent = text || 'Dinliyorum…'; s.classList.toggle('wait', !text); } return; }
  if (type === 'final') { finishListen(text); return; }
  if (type === 'error') {
    const msgs = { permission: 'Mikrofon izni yok. İzin verip tekrar dene.', unavailable: 'Telefonda ses tanıma yok. Yazarak da söyleyebilirsin.', 7: 'Anlayamadım. Bir daha söyler misin?', 6: 'Bir şey duymadım.', 9: 'Mikrofon izni yok.', 2: 'Ses tanıma için internet gerekebilir; yazarak da olur.', 'no-speech': 'Bir şey duymadım.' };
    if (l.text) { finishListen(l.text); return; }
    l.state = 'error'; l.err = msgs[text] || 'Ses alınamadı. Tekrar dene ya da yaz.';
    renderLayer();
  }
}

function finishListen(text) {
  const mode = ui.listen ? ui.listen.mode : 'auto';
  ui.listen = null; renderLayer();
  text = String(text || '').trim();
  if (text) handleText(text, mode);
}

function findList(name) {
  const n = lower(name);
  let l = state.lists.find((x) => lower(x.name) === n);
  if (!l && /^(market|alışveriş|bakkal|manav)$/.test(n)) l = state.lists.find((x) => /^(market|alışveriş)$/.test(lower(x.name)));
  return l;
}

function handleText(text, mode) {
  if ((mode === 'auto' || mode === 'timer') && /geri say[ıi]m|kaç gün kald/i.test(text) && !/\d+\s*(?:dk|dakika|saniye|sn|saat)/i.test(text)) {
    const cd = parseCountdown(text, Date.now());
    if (!cd) { openSheet({ type: 'timer', mode: 'date', title: '', date: dateStr(Date.now() + 7 * DAY), time: '00:00', alerts: [0], err: 'Tarihi anlayamadım; aşağıdan seç.' }); return; }
    const c = { id: 'cd:' + uid(), title: cd.title, at: cd.at, alerts: [0], created: Date.now() };
    state.countdowns.push(c); commit(); rerender();
    toast({ k: 'Geri sayım başladı', v: c.title, s: fullDate(c.at),
      edit: () => act.editCountdown(null, null, c),
      undo: () => { state.countdowns = state.countdowns.filter((x) => x !== c); commit(); rerender(); } }, 6000);
    return;
  }
  const r = parse(text, Date.now(), mode);
  if (r.kind === 'note') {
    const n = { id: uid(), text: r.title || text, created: Date.now(), updated: Date.now() };
    state.notes.unshift(n); commit(); if (ui.tab === 'notes') rerender();
    toast({ k: 'Not alındı', v: n.text.length > 60 ? n.text.slice(0, 58) + '…' : n.text, undo: () => { state.notes = state.notes.filter((x) => x.id !== n.id); commit(); rerender(); } });
    return;
  }
  if (r.kind === 'list') {
    let l = findList(r.list), created = false;
    if (!l) { l = { id: uid(), name: r.list, items: [] }; state.lists.push(l); created = true; }
    const added = r.items.map((t) => ({ id: uid(), t, done: false }));
    l.items.unshift(...added); commit(); if (ui.tab === 'lists') rerender();
    toast({ k: `${l.name} listesi`, v: r.items.join(', '), s: `${added.length} öğe eklendi`, undo: () => {
      if (created) state.lists = state.lists.filter((x) => x !== l); else l.items = l.items.filter((i) => !added.includes(i));
      commit(); rerender();
    } });
    return;
  }
  if (r.kind === 'timer') {
    if (!r.seconds) { openSheet({ type: 'timer', title: r.title === 'Sayaç' ? '' : r.title, min: 5 }); return; }
    const tm = startTimer(r.title, r.seconds);
    toast({ k: 'Sayaç kuruldu', v: `${tm.title} · ${dur(r.seconds)}`, s: `${timeStr(tm.end)}'de çalacak`, undo: () => stopTimer(tm.id) });
    return;
  }
  // hatırlatma
  if (r.needsTime || !r.rule) {
    openSheet({ type: 'edit', d: { ...itemDraft({ title: r.title, alerts: [0], rule: null }), err: 'Zamanı anlayamadım; aşağıdan seç.' } });
    return;
  }
  const it = { id: uid(), kind: 'reminder', title: r.title || 'Hatırlatma', body: '', rule: r.rule, alerts: [0], created: Date.now() };
  state.items.push(it); commit(); rerender();
  const nx = nextOccurrence(it.rule, Date.now());
  toast({ k: 'Hatırlatma kuruldu', v: it.title, s: it.rule.type === 'once' ? formatWhen(nx) : `${formatRule(it.rule)} · ilki ${formatWhen(nx)}`,
    edit: () => openSheet({ type: 'edit', d: itemDraft(it) }),
    undo: () => { state.items = state.items.filter((x) => x.id !== it.id); commit(); rerender(); } }, 7000);
}

// ---------------------------------------------------------------- sayaç
function startTimer(title, seconds) {
  const tm = { id: 'timer:' + uid(), title: title || 'Sayaç', seconds, end: Date.now() + seconds * 1000, created: Date.now() };
  state.timers.push(tm); commit(); rerender();
  return tm;
}
function stopTimer(id) {
  state.timers = state.timers.filter((t) => t.id !== id);
  native.remove(id);
  commit(); rerender();
}

// ---------------------------------------------------------------- alarm anı
let stopFx = null;
function showAlarm(o) {
  ui.listen = null; ui.sheet = null;
  closeAlarm(true);
  ui.alarm = o;
  const el = document.createElement('div');
  el.className = 'alarm'; el.id = 'alarm';
  const isTimer = o.kind === 'timer';
  const it = state.items.find((x) => x.id === o.id);
  const routine = it && it.kind === 'routine' && it.checklist && it.checklist.length;
  el.innerHTML = `<canvas></canvas><div class="card2" role="alertdialog">
    <div class="k">${isTimer ? 'Süre doldu' : o.off > 0 ? 'Lux haber veriyor' : 'Lux hatırlatıyor'}</div>
    <div class="tt serif">${esc(o.title || 'Hatırlatma')}</div>
    ${o.text ? `<div class="sb">${esc(o.text)}</div>` : ''}
    <div class="btns" style="margin-top:4px"><button class="btn ghost" data-act="alarmSnooze">10 dk ertele</button><button class="btn" data-act="alarmOk">${routine ? 'Maddeleri aç' : 'Tamam'}</button></div></div>`;
  document.body.appendChild(el);
  stopFx = playArrival(el.querySelector('canvas'), state.theme, () => el.querySelector('.card2').classList.add('in'));
  native.vibrate(60);
}
function closeAlarm(silent) {
  if (stopFx) { stopFx(); stopFx = null; }
  const el = $('#alarm'); if (el) el.remove();
  if (!silent) ui.alarm = null;
}

// ---------------------------------------------------------------- olaylar
function openSheet(s) { ui.sheet = s; ui.listen = null; renderLayer(); }
function closeSheet() { ui.sheet = null; renderLayer(); }

function readField(el) {
  const s = ui.sheet; if (!s) return;
  const f = el.dataset.f;
  if (s.type === 'edit' || s.type === 'task') s.d[f] = el.value;
  else if (s.type === 'list') { const l = state.lists.find((x) => x.id === s.id); if (l && f === 'name') { l.name = el.value.trim() || l.name; commit(); } }
  else s[f] = el.value;
}

// ---- İşler eylemleri
function taskDraft(t, pid) {
  const d = { id: t.id, text: t.text || '', note: t.note || '', pid: t.pid || pid, done: !!t.done, ...ruleToDraft(t.rule), nd: 3 };
  if (!t.rule) d.rtype = 'none';
  else Object.assign(d, ruleToDraft(t.rule));
  if (d.rtype === 'interval') d.rtype = 'ndays';
  return d;
}
function addProjects(names) {
  let order = state.projects.reduce((m, p) => Math.max(m, p.order ?? 0), 0);
  const made = [];
  for (const n of names) {
    const name = n.trim(); if (!name) continue;
    let p = state.projects.find((x) => lower(x.name) === lower(name));
    if (!p) { p = { id: 'p:' + uid(), name, order: ++order, created: Date.now() }; state.projects.push(p); made.push(p); }
  }
  return made;
}
async function importPack(text) {
  let data;
  try { data = await unpack(text); } catch (e) { return { err: e.message }; }
  const old = JSON.parse(JSON.stringify(state));
  const { state: merged, stats } = merge(state, data);
  state = { ...merged, timers: state.timers, theme: state.theme };
  snap = snapshot(state);
  save(state); native.sync(entries(state));
  ui.sheet = null; render();
  const sum = [stats.added && `${stats.added} yeni`, stats.updated && `${stats.updated} güncellenen`, stats.removed && `${stats.removed} silinen`].filter(Boolean).join(', ');
  toast({ k: 'Birleştirildi', v: sum || 'Değişiklik yoktu', s: `Gönderilme: ${formatWhen(data.at)}`, undo: () => { state = old; snap = snapshot(state); save(state); native.sync(entries(state)); render(); } }, 8000);
  return { ok: true };
}

const act = {
  tab: (el) => { ui.tab = el.dataset.tab; ui.sheet = null; render(); },
  nSeg: (el) => { ui.notesSeg = el.dataset.v; render(); },
  newProject: () => openSheet({ type: 'bulk', text: '', single: true, focus: '#bulkText' }),
  bulkProjects: () => openSheet({ type: 'bulk', text: '', focus: '#bulkText' }),
  saveBulk: () => {
    const s = ui.sheet;
    const lines = String(s.text || '').split('\n').map((x) => x.replace(/\s+$/, '')).filter((x) => x.trim());
    if (!lines.length) { s.err = 'Bir şey yazmadın.'; renderLayer(); return; }
    let cur = null, np = 0, nt = 0;
    for (const raw of lines) {
      const isTask = /^\s*[-–•*]\s+/.test(raw) || (/^\s{2,}\S/.test(raw) && cur);
      const clean = raw.replace(/^\s*(?:[-–•*]|\d{1,2}\s*[-_.)]\s*)\s*/, '').trim();
      if (!clean) continue;
      if (isTask && cur) { state.tasks.push({ id: 't:' + uid(), pid: cur.id, text: clean, created: Date.now() + nt }); nt++; }
      else { const before = state.projects.length; addProjects([clean]); cur = state.projects.find((x) => lower(x.name) === lower(clean)); if (state.projects.length > before) np++; }
    }
    commit(); closeSheet(); rerender();
    toast({ k: 'Eklendi', v: `${np} başlık${nt ? `, ${nt} iş` : ''}` }, 3500);
  },
  openProject: (el) => { ui.tab = 'project'; ui.pid = el.dataset.id; ui.showDone = false; render(); },
  projectMenu: () => { const p = state.projects.find((x) => x.id === ui.pid); if (p) openSheet({ type: 'project', id: p.id, name: p.name }); },
  saveProject: () => { const s = ui.sheet; const p = state.projects.find((x) => x.id === s.id); if (p && (s.name || '').trim()) p.name = s.name.trim(); commit(); closeSheet(); rerender(); },
  moveProject: (el) => {
    const ps = sortedProjects(); const i = ps.findIndex((x) => x.id === ui.sheet.id); const j = i + Number(el.dataset.v);
    if (i < 0 || j < 0 || j >= ps.length) return;
    [ps[i], ps[j]] = [ps[j], ps[i]]; ps.forEach((p, k) => { p.order = k + 1; });
    commit(); toast({ k: 'Taşındı', v: ps[j].name, s: `${j + 1}. sırada` }, 2000);
  },
  deleteProject: () => {
    const p = state.projects.find((x) => x.id === ui.sheet.id); if (!p) return;
    swipeDelete('proj', p.id); ui.tab = 'notes'; closeSheet(); render();
  },
  addTask: () => {
    const inp = $('#newTask'); if (!inp || !inp.value.trim() || !ui.pid) return;
    const lines = inp.value.split('\n').map((x) => x.trim()).filter(Boolean);
    lines.forEach((text, k) => state.tasks.push({ id: 't:' + uid(), pid: ui.pid, text, created: Date.now() + k }));
    commit(); render(); const n = $('#newTask'); if (n) n.focus();
  },
  toggleTask: (el) => {
    const t = state.tasks.find((x) => x.id === el.dataset.id); if (!t) return;
    t.done = !t.done; t.doneAt = t.done ? Date.now() : null;
    if (t.done) { native.remove(t.id); native.vibrate(15); }
    commit(); rerender();
  },
  openTask: (el, e) => {
    if (e && e.target.closest('[data-act="toggleTask"]')) return;
    const t = state.tasks.find((x) => x.id === el.dataset.id); if (!t) return;
    openSheet({ type: 'task', id: t.id, d: taskDraft(t) });
  },
  saveTask: () => {
    const s = ui.sheet, d = s.d;
    const text = (d.text || '').trim();
    if (!text) { d.err = 'İşi yaz.'; renderLayer(); return; }
    if (d.rtype === 'weekly' && !d.days.length) { d.err = 'En az bir gün seç.'; renderLayer(); return; }
    if ((d.rtype === 'once' || d.rtype === 'ndays') && !d.date) { d.err = 'Tarih seç.'; renderLayer(); return; }
    const rule = draftToRule(d);
    if (rule && rule.type === 'once' && rule.at <= Date.now()) { d.err = 'Bu zaman geçmiş. İleri bir saat seç.'; renderLayer(); return; }
    let t = s.id && state.tasks.find((x) => x.id === s.id);
    if (t) Object.assign(t, { text, note: (d.note || '').trim(), rule, pid: d.pid || t.pid });
    else state.tasks.push(t = { id: 't:' + uid(), pid: d.pid || ui.pid, text, note: (d.note || '').trim(), rule, created: Date.now() });
    if (!rule) native.remove(t.id);
    commit(); closeSheet(); rerender();
    const nx = rule && nextOccurrence(rule, Date.now());
    if (nx) toast({ k: 'Hatırlatma kuruldu', v: text, s: rule.type === 'once' ? formatWhen(nx) : `${formatRule(rule)} · ilki ${formatWhen(nx)}` }, 4000);
  },
  taskDoneToggle: () => { const el = { dataset: { id: ui.sheet.id } }; closeSheet(); act.toggleTask(el); },
  deleteTask: () => { const id = ui.sheet.id; closeSheet(); swipeDelete('task', id); },
  toggleShowDone: () => { ui.showDone = !ui.showDone; rerender(); },
  clearDoneTasks: () => {
    const gone = projTasks(ui.pid).filter((t) => t.done);
    state.tasks = state.tasks.filter((t) => !gone.includes(t)); commit(); rerender();
    toast({ k: 'Silindi', v: `${gone.length} biten iş`, undo: () => { state.tasks.push(...gone); commit(); rerender(); } });
  },
  openAktar: () => openSheet({ type: 'aktar', text: '' }),
  aktarSend: async () => {
    const txt = await pack(state);
    const r = await native.shareText(txt, 'Lux aktarım');
    if (r === 'copied') toast({ k: 'Kopyalandı', v: 'WhatsApp\'a yapıştırıp gönder', s: `${txt.length.toLocaleString('tr-TR')} karakter` }, 4500);
    else if (r === 'fail') toast({ k: 'Kopyalanamadı', v: 'Tarayıcı izin vermedi' }, 4000);
  },
  aktarCopy: async () => {
    const txt = await pack(state);
    const r = await native.copy(txt, 'Lux aktarım');
    toast(r === 'fail' ? { k: 'Kopyalanamadı', v: 'Tarayıcı izin vermedi' } : { k: 'Kopyalandı', v: 'Şimdi WhatsApp\'a yapıştır', s: `${txt.length.toLocaleString('tr-TR')} karakter` }, 4000);
  },
  aktarClip: async () => {
    if (!AKTARIM_ACIK) { toast({ k: 'Aktarım kapalı', v: 'Lux tek cihaz için ayarlı.' }, 4000); return; }
    const c = await native.clip();
    if (c.secret) { ui.sheet.err = 'Panodaki şey şifre olarak işaretli, alınmadı.'; renderLayer(); return; }
    ui.sheet.text = c.text || ''; ui.sheet.err = c.text ? '' : 'Panoda yazı yok. Mesajı kopyalayıp yapıştır.'; renderLayer();
  },
  aktarMerge: async () => {
    if (!AKTARIM_ACIK) { toast({ k: 'Aktarım kapalı', v: 'Lux tek cihaz için ayarlı.' }, 4000); return; }
    const s = ui.sheet; const text = s.text || ($('#aktarIn') && $('#aktarIn').value) || '';
    if (!looksLikePack(text)) { s.err = 'Bu bir Lux aktarım metni değil. “LUX-AKTARIM:” ile başlayan mesajın tamamını yapıştır.'; renderLayer(); return; }
    const r = await importPack(text);
    if (r.err) { s.err = r.err; renderLayer(); }
  },
  mic: () => openListen('auto'),
  theme: (el) => { setTheme(el.dataset.t); rerender(); },
  openSetting: (el) => { if (el.dataset.w === 'webnotif') { Notification.requestPermission().then(() => rerender()); return; } native.openSetting(el.dataset.w); },

  newReminder: () => openSheet({ type: 'edit', d: itemDraft({ alerts: [0], rule: null }), focus: '[data-f="title"]' }),
  newNote: () => openSheet({ type: 'note', text: '', focus: '#noteText' }),
  newTimer: () => openSheet({ type: 'timer', title: '', min: 5 }),
  openTemplates: () => openSheet({ type: 'templates' }),
  newList: () => { const l = { id: uid(), name: 'Yeni liste', items: [] }; state.lists.push(l); commit(); rerender(); openSheet({ type: 'list', id: l.id, focus: '[data-f="name"]' }); },

  openItem: (el, e) => {
    if (e.target.closest('[data-act="toggleDone"]')) return;
    const it = state.items.find((x) => x.id === el.dataset.id); if (!it) return;
    if (it.kind === 'routine' && it.checklist && it.checklist.length) openSheet({ type: 'routine', id: it.id });
    else openSheet({ type: 'edit', d: itemDraft(it) });
  },
  toggleDone: (el) => {
    const it = state.items.find((x) => x.id === el.dataset.id); if (!it) return;
    it.doneAt = it.doneAt ? null : Date.now(); commit(); rerender();
  },
  editRoutine: () => { const it = state.items.find((x) => x.id === ui.sheet.id); if (it) openSheet({ type: 'edit', d: itemDraft(it) }); },
  checkItem: (el) => {
    const it = state.items.find((x) => x.id === ui.sheet.id); if (!it) return;
    const k = periodKey(it), i = Number(el.dataset.i);
    const done = it.checks && it.checks.key === k ? it.checks.done.slice() : [];
    const at = done.indexOf(i); if (at >= 0) done.splice(at, 1); else done.push(i);
    it.checks = { key: k, done }; commit(); renderLayer(); rerender();
    if (done.length === it.checklist.length) { native.vibrate(30); toast({ k: 'Rutin tamam', v: it.title }, 2500); }
  },

  dKind: (el) => { ui.sheet.d.kind = el.dataset.v; renderLayer(); },
  dType: (el) => {
    const d = ui.sheet.d; d.rtype = el.dataset.v; d.err = '';
    if (d.rtype === 'weekly' && !d.days.length) d.days = [(new Date().getDay() + 6) % 7 + 1];
    renderLayer();
  },
  dDay: (el) => { const d = ui.sheet.d, v = Number(el.dataset.v); d.days = d.days.includes(v) ? d.days.filter((x) => x !== v) : [...d.days, v]; renderLayer(); },
  dDays: (el) => { ui.sheet.d.days = el.dataset.v.split(',').map(Number); renderLayer(); },
  dAlert: (el) => { const d = ui.sheet.d, v = Number(el.dataset.v); d.alerts = d.alerts.includes(v) ? d.alerts.filter((x) => x !== v) : [...d.alerts, v].sort((a, b) => a - b); renderLayer(); },
  saveItem: () => {
    const d = ui.sheet.d;
    const title = d.title.trim();
    if (!title) { d.err = 'Bir başlık yaz.'; renderLayer(); return; }
    if (d.rtype === 'weekly' && !d.days.length) { d.err = 'En az bir gün seç.'; renderLayer(); return; }
    if (d.rtype === 'interval' && Number(d.toH) <= Number(d.fromH)) { d.err = 'Bitiş saati başlangıçtan sonra olmalı.'; renderLayer(); return; }
    if ((d.rtype === 'once' || d.rtype === 'yearly') && !d.date) { d.err = 'Tarih seç.'; renderLayer(); return; }
    const rule = draftToRule(d);
    if (rule.type === 'once' && rule.at <= Date.now()) { d.err = 'Bu zaman geçmiş. İleri bir saat seç.'; renderLayer(); return; }
    const alerts = d.alerts.length ? d.alerts : [0];
    const checklist = d.kind === 'routine' ? d.checklist.split('\n').map((x) => x.trim()).filter(Boolean) : [];
    let it = d.id && state.items.find((x) => x.id === d.id);
    if (it) Object.assign(it, { kind: d.kind, title, body: d.body.trim(), rule, alerts, checklist, doneAt: rule.type === 'once' && rule.at > Date.now() ? null : it.doneAt });
    else { it = { id: uid(), kind: d.kind, title, body: d.body.trim(), rule, alerts, checklist, created: Date.now(), tpl: d.tpl, ...(d.src ? { src: d.src } : {}) }; state.items.push(it); }
    commit(); closeSheet(); rerender();
    const nx = nextAlert(rule, alerts, Date.now());
    toast({ k: 'Kaydedildi', v: title, s: nx ? `${nx.off ? formatOffset(nx.off) + ' haber: ' : ''}${formatWhen(nx.t)}` : 'Sıradaki zaman yok' }, 4000);
  },
  pauseItem: () => { const it = state.items.find((x) => x.id === ui.sheet.d.id); if (!it) return; it.paused = !it.paused; commit(); closeSheet(); rerender(); },
  deleteItem: () => {
    const it = state.items.find((x) => x.id === ui.sheet.d.id); if (!it) return;
    const idx = state.items.indexOf(it);
    state.items.splice(idx, 1); native.remove(it.id); commit(); closeSheet(); rerender();
    toast({ k: 'Silindi', v: it.title, undo: () => { state.items.splice(idx, 0, it); commit(); rerender(); } });
  },
  clearPast: () => {
    const now = Date.now();
    const gone = state.items.filter((x) => x.rule.type === 'once' && nextOf(x, now) == null);
    state.items = state.items.filter((x) => !gone.includes(x)); commit(); rerender();
    toast({ k: 'Geçmiş temizlendi', v: `${gone.length} kayıt`, undo: () => { state.items.push(...gone); commit(); rerender(); } });
  },

  useTemplate: (el) => {
    const t = TEMPLATES[Number(el.dataset.i)];
    const made = t.make().map((x) => ({ kind: 'reminder', checklist: [], ...x, tpl: t.name }));
    if (t.ask) {
      const d = itemDraft(made[0]);
      if (made[0].rule.type === 'yearly') d.date = ''; // tarihi kullanıcı girsin
      d.err = d.rtype === 'yearly' ? 'Tarihi gir.' : '';
      openSheet({ type: 'edit', d, focus: d.rtype === 'yearly' ? '[data-f="date"]' : '[data-f="title"]' });
      return;
    }
    const items = made.map((x) => ({ ...x, id: uid(), created: Date.now() }));
    state.items.push(...items); commit(); closeSheet(); rerender();
    const nx = items.map((i) => nextOccurrence(i.rule, Date.now())).sort((a, b) => a - b)[0];
    toast({ k: `${t.name} eklendi`, v: items.length > 1 ? `${items.length} hatırlatma` : items[0].title, s: nx ? `İlki: ${formatWhen(nx)}` : '',
      undo: () => { state.items = state.items.filter((x) => !items.includes(x)); commit(); rerender(); } });
  },

  pasteIn: async () => {
    const c = await native.clip();
    if (c.secret) { toast({ k: 'Eklenmedi', v: 'Kopyalanan şey şifre olarak işaretli' }, 4000); return; }
    if (!c.text || !c.text.trim()) { toast({ k: 'Boş', v: 'Kopyalanmış yazı yok' }, 3500); return; }
    openShared(c.text, 'paste');
  },
  shPick: (el) => { pickShared(ui.sheet, Number(el.dataset.i)); renderLayer(); },
  shStep: () => { ui.sheet.step = 'list'; renderLayer(); },
  shBack: () => { ui.sheet.step = null; renderLayer(); },
  shRemind: () => {
    const s = ui.sheet, f = s.found[s.sel];
    const fail = (m) => { s.err = m; renderLayer(); };
    const title = (s.title || '').trim();
    if (!title) return fail('Bir başlık yaz.');
    let rule = f.rule;
    if (rule.type === 'once') {
      if (!s.date || !s.time) return fail('Tarih ve saat seç.');
      rule = draftToRule({ rtype: 'once', date: s.date, time: s.time });
      if (rule.at <= Date.now()) return fail('Bu zaman geçmiş. İleri bir zaman seç.');
    }
    const it = { id: uid(), kind: 'reminder', title, body: '', src: s.text, rule, alerts: [0], created: Date.now() };
    state.items.push(it);
    doneShared(s, { k: 'Hatırlatma kuruldu', v: title, s: formatWhen(nextOccurrence(rule, Date.now())),
      undo: () => { state.items = state.items.filter((x) => x.id !== it.id); native.remove(it.id); commit(); rerender(); } });
  },
  shEdit: () => {
    const s = ui.sheet, f = s.found[s.sel];
    const d = itemDraft({ title: s.title, alerts: [0], rule: f ? f.rule : null });
    if (f && f.rule.type === 'once') { d.date = s.date; d.time = s.time; }
    d.src = s.text;
    openSheet({ type: 'edit', d });
  },
  shNote: () => {
    const s = ui.sheet, n = { id: uid(), text: s.text, created: Date.now(), updated: Date.now() };
    state.notes.unshift(n);
    doneShared(s, { k: 'Not alındı', v: n.text.length > 60 ? n.text.slice(0, 58) + '…' : n.text,
      undo: () => { state.notes = state.notes.filter((x) => x.id !== n.id); commit(); rerender(); } });
  },
  shList: (el) => {
    const s = ui.sheet; let l = state.lists.find((x) => x.id === el.dataset.id), created = false;
    if (!l) { l = { id: uid(), name: 'Yeni liste', items: [] }; state.lists.push(l); created = true; }
    const added = sharedItems(s.text).map((t) => ({ id: uid(), t, done: false }));
    l.items.unshift(...added);
    doneShared(s, { k: 'Listeye eklendi', v: l.name, s: `${added.length} öğe`, undo: () => {
      if (created) state.lists = state.lists.filter((x) => x !== l); else l.items = l.items.filter((i) => !added.includes(i));
      commit(); rerender();
    } });
  },

  openNote: (el) => { const n = state.notes.find((x) => x.id === el.dataset.id); if (n) openSheet({ type: 'note', id: n.id, text: n.text, pinned: n.pinned }); },
  saveNote: () => {
    const s = ui.sheet, text = (s.text || '').trim();
    if (!text) { closeSheet(); return; }
    const n = s.id && state.notes.find((x) => x.id === s.id);
    if (n) { n.text = text; n.updated = Date.now(); } else state.notes.unshift({ id: uid(), text, created: Date.now(), updated: Date.now() });
    commit(); closeSheet(); rerender();
  },
  pinNote: () => { const n = state.notes.find((x) => x.id === ui.sheet.id); if (!n) return; n.pinned = !n.pinned; ui.sheet.pinned = n.pinned; commit(); renderLayer(); rerender(); },
  deleteNote: () => {
    const n = state.notes.find((x) => x.id === ui.sheet.id); if (!n) return;
    state.notes = state.notes.filter((x) => x !== n); commit(); closeSheet(); rerender();
    toast({ k: 'Not silindi', v: n.text.slice(0, 40), undo: () => { state.notes.unshift(n); commit(); rerender(); } });
  },
  noteToReminder: () => {
    const text = ui.sheet.text || '';
    const r = parse(text, Date.now(), 'reminder');
    const d = itemDraft({ title: (r.title || text).slice(0, 80), alerts: [0], rule: r.rule || null });
    openSheet({ type: 'edit', d });
  },

  openList: (el) => openSheet({ type: 'list', id: el.dataset.id }),
  addListItem: () => {
    const l = state.lists.find((x) => x.id === ui.sheet.id); const inp = $('#newItem');
    if (!l || !inp || !inp.value.trim()) return;
    const items = inp.value.split(/\s*,\s*/).map((t) => t.trim()).filter(Boolean).map((t) => ({ id: uid(), t: t.charAt(0).toLocaleUpperCase('tr-TR') + t.slice(1), done: false }));
    l.items.unshift(...items); commit(); ui.sheet.focus = '#newItem'; renderLayer(); rerender();
  },
  toggleListItem: (el) => {
    const l = state.lists.find((x) => x.id === ui.sheet.id); if (!l) return;
    const i = l.items.find((x) => x.id === el.dataset.i); if (!i) return;
    i.done = !i.done; commit(); renderLayer(); rerender();
  },
  clearDone: () => { const l = state.lists.find((x) => x.id === ui.sheet.id); if (!l) return; l.items = l.items.filter((i) => !i.done); commit(); renderLayer(); rerender(); },
  deleteList: () => {
    const l = state.lists.find((x) => x.id === ui.sheet.id); if (!l) return;
    const idx = state.lists.indexOf(l); state.lists.splice(idx, 1); commit(); closeSheet(); rerender();
    toast({ k: 'Liste silindi', v: l.name, undo: () => { state.lists.splice(idx, 0, l); commit(); rerender(); } });
  },

  tMode: (el) => {
    const s = ui.sheet; s.mode = el.dataset.v; s.err = '';
    if (s.mode === 'date') { if (!s.date) s.date = dateStr(Date.now() + 7 * DAY); if (!s.time) s.time = '00:00'; if (!s.alerts) s.alerts = [0]; }
    renderLayer();
  },
  cAlert: (el) => { const s = ui.sheet, v = Number(el.dataset.v); s.alerts = s.alerts.includes(v) ? s.alerts.filter((x) => x !== v) : [...s.alerts, v].sort((a, b) => a - b); renderLayer(); },
  saveCountdown: () => {
    const s = ui.sheet;
    if (!s.date) { s.err = 'Tarih seç.'; renderLayer(); return; }
    const [y, mo, da] = s.date.split('-').map(Number); const [h, m] = (s.time || '00:00').split(':').map(Number);
    const at = new Date(y, mo - 1, da, h, m).getTime();
    if (at <= Date.now()) { s.err = 'Bu tarih geçmiş. İleri bir tarih seç.'; renderLayer(); return; }
    const title = (s.title || '').trim() || 'Geri sayım';
    let c = s.id && state.countdowns.find((x) => x.id === s.id);
    if (c) Object.assign(c, { title, at, alerts: s.alerts.length ? s.alerts : [0] });
    else { c = { id: 'cd:' + uid(), title, at, alerts: s.alerts.length ? s.alerts : [0], created: Date.now() }; state.countdowns.push(c); }
    commit(); closeSheet(); rerender();
    toast({ k: 'Geri sayım', v: title, s: `${cdText(at - Date.now()).replace(/ \d.*$/, '')} kaldı · ${fullDate(at)}` }, 4000);
  },
  openCountdown: (el) => openSheet({ type: 'countdown', id: el.dataset.id }),
  editCountdown: (el, e, given) => {
    const c = given || state.countdowns.find((x) => x.id === ui.sheet.id); if (!c) return;
    openSheet({ type: 'timer', mode: 'date', id: c.id, title: c.title, date: dateStr(c.at), time: timeStr(c.at), alerts: (c.alerts || [0]).slice() });
  },
  deleteCountdown: () => {
    const c = state.countdowns.find((x) => x.id === ui.sheet.id); if (!c) return;
    const idx = state.countdowns.indexOf(c);
    state.countdowns.splice(idx, 1); native.remove(c.id); commit(); closeSheet(); rerender();
    toast({ k: 'Silindi', v: c.title, undo: () => { state.countdowns.splice(idx, 0, c); commit(); rerender(); } });
  },
  tPreset: (el) => { ui.sheet.min = Number(el.dataset.v); renderLayer(); },
  startTimer: () => {
    const s = ui.sheet; const min = parseFloat(String(s.min).replace(',', '.'));
    if (!(min > 0)) return;
    const tm = startTimer((s.title || '').trim() || 'Sayaç', Math.round(min * 60));
    closeSheet();
    toast({ k: 'Sayaç kuruldu', v: `${tm.title} · ${dur(tm.seconds)}`, s: `${timeStr(tm.end)}'de çalacak` }, 3500);
  },
  openTimer: (el) => {
    const tm = state.timers.find((x) => x.id === el.dataset.id); if (!tm) return;
    if (tm.end <= Date.now()) { state.timers = state.timers.filter((x) => x !== tm); commit(); rerender(); return; }
    openSheet({ type: 'runningTimer', id: tm.id });
  },
  timerAdd: (el) => { const tm = state.timers.find((x) => x.id === ui.sheet.id); if (!tm) return; tm.end += Number(el.dataset.v) * MIN; tm.seconds += Number(el.dataset.v) * 60; commit(); renderLayer(); rerender(); },
  timerStop: () => { const id = ui.sheet.id; closeSheet(); stopTimer(id); },

  closeSheet: () => { const s = ui.sheet; closeSheet(); if (s && s.from === 'share') native.leave(); },

  lMode: (el) => { ui.listen.mode = el.dataset.v; renderLayer(); },
  stopListen: () => voice.stop(),
  restartListen: () => { if (!voice.available()) return; ui.listen.state = 'listening'; ui.listen.text = ''; renderLayer(); voice.start(onVoice); },
  cancelListen: () => { voice.cancel(); ui.listen = null; renderLayer(); },
  typeInstead: () => { voice.cancel(); ui.listen.state = 'typing'; ui.listen.text = ''; renderLayer(); setTimeout(() => { const i = $('#typeIn'); i && i.focus(); }, 60); },
  sendTyped: () => { const i = $('#typeIn'); if (i && i.value.trim()) finishListen(i.value); },

  toastEdit: () => { const t = ui.toast; ui.toast = null; t && t.edit && t.edit(); },
  toastUndo: () => { const t = ui.toast; ui.toast = null; renderLayer(); t && t.undo && t.undo(); },

  alarmOk: () => {
    const o = ui.alarm; closeAlarm();
    if (!o) return;
    native.dismiss(o.id); native.dismiss('snooze:' + o.id);
    const it = state.items.find((x) => x.id === o.id);
    if (o.kind === 'timer') { state.timers = state.timers.filter((t) => t.id !== o.id); commit(); }
    else if (it && it.rule.type === 'once' && !o.off) { it.doneAt = Date.now(); commit(); }
    rerender();
    if (it && it.kind === 'routine' && it.checklist && it.checklist.length) openSheet({ type: 'routine', id: it.id });
  },
  alarmSnooze: () => {
    const o = ui.alarm; closeAlarm();
    if (!o) return;
    native.dismiss(o.id); native.dismiss('snooze:' + o.id);
    const until = Date.now() + 10 * MIN;
    const e = { id: 'snooze:' + o.id, origin: o.id, title: o.title, body: '', kind: 'snooze', rule: { type: 'once', at: until }, alerts: [0] };
    if (isNative) native.upsert(e); else webSnoozes.push(e);
    if (o.kind === 'timer') { state.timers = state.timers.filter((t) => t.id !== o.id); commit(); }
    rerender();
    toast({ k: 'Ertelendi', v: o.title, s: `${timeStr(until)}'de tekrar` }, 3000);
  },

  exportData: () => native.share(JSON.stringify(state, null, 1), 'Lux yedeği'),
  importData: () => $('#importFile') && $('#importFile').click(),
};

function setTheme(t) {
  state.theme = t === 'gotik' ? 'gotik' : 'altin';
  document.documentElement.dataset.theme = state.theme;
  native.setTheme(state.theme);
  save(state);
  sky && sky.refresh();
}

// ---------------------------------------------------------------- sola kaydırıp silme
function swipeDelete(kind, id) {
  if (kind === 'item') {
    const it = state.items.find((x) => x.id === id); if (!it) return;
    const idx = state.items.indexOf(it);
    state.items.splice(idx, 1); native.remove(it.id); native.remove('snooze:' + it.id); commit(); rerender();
    toast({ k: 'Silindi', v: it.title, undo: () => { state.items.splice(idx, 0, it); commit(); rerender(); } });
  } else if (kind === 'cd') {
    const c = state.countdowns.find((x) => x.id === id); if (!c) return;
    const idx = state.countdowns.indexOf(c);
    state.countdowns.splice(idx, 1); native.remove(c.id); commit(); rerender();
    toast({ k: 'Silindi', v: c.title, undo: () => { state.countdowns.splice(idx, 0, c); commit(); rerender(); } });
  } else if (kind === 'timer') {
    const tm = state.timers.find((x) => x.id === id); if (!tm) return;
    stopTimer(id);
    toast({ k: 'Sayaç durduruldu', v: tm.title, undo: () => { if (tm.end > Date.now()) { state.timers.push(tm); commit(); rerender(); } } });
  } else if (kind === 'note') {
    const n = state.notes.find((x) => x.id === id); if (!n) return;
    state.notes = state.notes.filter((x) => x !== n); commit(); rerender();
    toast({ k: 'Not silindi', v: n.text.slice(0, 40), undo: () => { state.notes.unshift(n); commit(); rerender(); } });
  } else if (kind === 'task') {
    const t = state.tasks.find((x) => x.id === id); if (!t) return;
    const idx = state.tasks.indexOf(t);
    state.tasks.splice(idx, 1); native.remove(t.id); commit(); rerender();
    toast({ k: 'İş silindi', v: t.text, undo: () => { state.tasks.splice(idx, 0, t); commit(); rerender(); } });
  } else if (kind === 'proj') {
    const p = state.projects.find((x) => x.id === id); if (!p) return;
    const ts = projTasks(id);
    state.projects = state.projects.filter((x) => x !== p); state.tasks = state.tasks.filter((t) => t.pid !== id);
    ts.forEach((t) => native.remove(t.id)); commit(); rerender();
    toast({ k: 'Başlık silindi', v: p.name, s: ts.length ? `${ts.length} işiyle birlikte` : '', undo: () => { state.projects.push(p); state.tasks.push(...ts); commit(); rerender(); } }, 7000);
  } else if (kind === 'li') {
    const l = ui.sheet && state.lists.find((x) => x.id === ui.sheet.id); if (!l) return;
    const idx = l.items.findIndex((x) => x.id === id); if (idx < 0) return;
    const [i] = l.items.splice(idx, 1); commit(); renderLayer(); rerender();
    toast({ k: 'Silindi', v: i.t, undo: () => { l.items.splice(idx, 0, i); commit(); renderLayer(); rerender(); } }, 3500);
  }
}

let drag = null, swallowClick = false;
document.addEventListener('pointerdown', (e) => {
  const w = e.target.closest('.swipe'); if (!w || e.button > 0) return;
  drag = { w, x: e.clientX, y: e.clientY, dx: 0, on: false, id: e.pointerId };
});
document.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!drag.on) {
    if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { drag = null; return; } // dikey kaydırma
    if (dx < -10 && Math.abs(dx) > Math.abs(dy) * 1.3) { drag.on = true; drag.w.classList.add('dragging'); try { drag.w.setPointerCapture(e.pointerId); } catch {} }
    else return;
  }
  drag.dx = Math.min(0, dx);
  const W = drag.w.offsetWidth;
  drag.w.firstElementChild.nextElementSibling.style.transform = `translateX(${drag.dx}px)`;
  drag.w.classList.toggle('armed', -drag.dx > W * 0.35);
});
function endDrag(e) {
  if (!drag || (e && e.pointerId !== drag.id)) return;
  const d = drag; drag = null;
  if (!d.on) return;
  swallowClick = true; setTimeout(() => { swallowClick = false; }, 50);
  const row = d.w.firstElementChild.nextElementSibling;
  const W = d.w.offsetWidth;
  d.w.classList.remove('dragging');
  if (-d.dx > W * 0.35) {
    native.vibrate(15);
    row.style.transform = `translateX(${-W}px)`;
    d.w.style.maxHeight = d.w.offsetHeight + 'px'; void d.w.offsetHeight;
    d.w.classList.add('gone');
    setTimeout(() => swipeDelete(d.w.dataset.sw, d.w.dataset.sid), 220);
  } else {
    row.style.transform = '';
    d.w.classList.remove('armed');
  }
}
document.addEventListener('pointerup', endDrag);
document.addEventListener('pointercancel', endDrag);

document.addEventListener('click', (e) => {
  if (swallowClick) { e.preventDefault(); e.stopPropagation(); return; }
  const el = e.target.closest('[data-act]'); if (!el) return;
  const fn = act[el.dataset.act]; if (!fn) return;
  e.preventDefault();
  fn(el, e);
});
document.addEventListener('input', (e) => {
  const el = e.target;
  if (el.id === 'q') { ui.q = el.value; const nl = $('#noteList'); if (nl) nl.innerHTML = notesHtml(); return; }
  if (el.dataset && el.dataset.f) readField(el);
});
document.addEventListener('change', (e) => {
  const el = e.target;
  if (el.id === 'importFile' && el.files && el.files[0]) {
    el.files[0].text().then((txt) => {
      try {
        const old = state;
        state = importJSON(txt); setTheme(state.theme); commit(); render();
        toast({ k: 'Yedek yüklendi', v: `${state.items.length} hatırlatma, ${state.notes.length} not`, undo: () => { state = old; setTheme(state.theme); commit(); render(); } });
      } catch (err) { toast({ k: 'Yüklenemedi', v: err.message || 'Dosya okunamadı' }); }
    });
    return;
  }
  if (el.dataset && el.dataset.f) readField(el);
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  if (e.target.id === 'typeIn') { e.preventDefault(); act.sendTyped(); }
  if (e.target.id === 'newItem') { e.preventDefault(); act.addListItem(); }
  if (e.target.id === 'newTask') { e.preventDefault(); act.addTask(); }
  if (e.target.closest && e.target.closest('[role="button"]') && e.target.matches('[data-act]')) { e.preventDefault(); e.target.click(); }
});

// ---------------------------------------------------------------- Android'den gelen çağrılar
function drainEvents() {
  const evs = native.events();
  let changed = false;
  for (const ev of evs) {
    if (ev.type === 'done') {
      const it = state.items.find((x) => x.id === ev.id);
      if (it && it.rule.type === 'once') { it.doneAt = ev.at; changed = true; }
      if (String(ev.id).startsWith('timer:')) { state.timers = state.timers.filter((t) => t.id !== ev.id); changed = true; }
    }
  }
  const now = Date.now();
  const before = state.timers.length;
  state.timers = state.timers.filter((t) => t.end > now - 60000);
  if (state.timers.length !== before) changed = true;
  if (changed) save(state);
  native.sync(entries(state));
}

window.Lux = {
  onAlarm: (o) => showAlarm(o),
  onVoice: (type, text) => onVoice(type, text),
  onResume: () => { drainEvents(); if (!ui.sheet && !ui.listen) rerender(); },
  onWidgetVoice: () => openListen('auto'),
  onShared: (text) => openShared(text, 'share'),
  back: () => {
    if (ui.alarm) return true;
    if (ui.listen) { act.cancelListen(); return true; }
    if (ui.sheet) { act.closeSheet(); return true; }
    if (ui.tab === 'project') { ui.tab = 'notes'; render(); return true; }
    if (ui.tab !== 'home') { ui.tab = 'home'; render(); return true; }
    return false;
  },
};

// ---------------------------------------------------------------- saat tıkırtısı
// Tarayıcıda (Android dışı) denerken hatırlatmalar sayfa açıkken burada çalar.
const webSnoozes = [];
let lastTick = Date.now(), lastMinute = new Date().getMinutes();
function tick() {
  const now = Date.now();
  for (const tm of state.timers) {
    const left = (tm.end - now) / 1000;
    document.querySelectorAll(`[data-remain="${tm.id}"]`).forEach((el) => { el.textContent = left > 0 ? dur(left) : 'Bitti'; });
    document.querySelectorAll(`[data-prog="${tm.id}"]`).forEach((el) => { el.style.width = `${(Math.min(1, Math.max(0, 1 - left / tm.seconds)) * 100).toFixed(1)}%`; });
  }
  for (const c of state.countdowns) {
    const left = c.at - now;
    document.querySelectorAll(`[data-cd="${c.id}"]`).forEach((el) => { el.textContent = cdText(left); });
    const { d, rest } = cdParts(left);
    document.querySelectorAll(`[data-cdd="${c.id}"]`).forEach((el) => { el.textContent = left > 0 ? d : 'Geldi'; });
    document.querySelectorAll(`[data-cdu="${c.id}"]`).forEach((el) => { el.textContent = left > 0 ? (el.tagName === 'SPAN' && el.closest('.row') ? ' gün' : 'gün') : ''; });
    document.querySelectorAll(`[data-cdr="${c.id}"]`).forEach((el) => { el.textContent = left > 0 ? rest : ''; });
  }
  if (!isNative && !ui.alarm) {
    const all = [...entries(state, lastTick), ...webSnoozes];
    for (const e of all) {
      const a = nextAlert(e.rule, e.alerts, lastTick);
      if (a && a.t <= now) {
        const origin = e.origin || e.id;
        if (e.origin) webSnoozes.splice(webSnoozes.indexOf(e), 1);
        const text = e.kind === 'timer' ? 'Süre doldu' : a.off ? `${formatOffset(a.off)} · ${formatWhen(a.occ)}` : (e.body || formatWhen(a.occ));
        showAlarm({ id: origin, occ: a.occ, off: a.off, title: e.title, text, kind: e.kind });
        if (window.Notification && Notification.permission === 'granted' && document.hidden) { try { new Notification(e.title, { body: text, tag: origin }); } catch {} }
        break;
      }
    }
  }
  lastTick = now;
  const m = new Date().getMinutes();
  if (m !== lastMinute) { lastMinute = m; if (['home', 'plan', 'project', 'notes'].includes(ui.tab) && !ui.listen && !ui.sheet && !(document.activeElement && document.activeElement.id === 'newTask')) rerender(); }
}

// ---------------------------------------------------------------- başlangıç
document.documentElement.dataset.theme = state.theme;
const sky = startSky($('#sky'), () => state.theme);
native.setTheme(state.theme);
render();
drainEvents();
setInterval(tick, 1000);
