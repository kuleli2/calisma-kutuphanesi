// Veriler telefonda kalır: localStorage + Android tarafındaki yedek dosyası (lux-yedek.json).
// Uygulama silinip yeniden kurulursa Android'in yedeği geri yüklenir; oradan kurtarılır.
import { native } from './native.js';
import { cleanIncoming } from './aktar.js';

const KEY = 'lux.v1';

export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function blank() {
  return { v: 1, theme: 'altin', items: [], timers: [], countdowns: [], notes: [], projects: [], tasks: [], deleted: {}, lists: [{ id: 'alisveris', name: 'Alışveriş', items: [] }], created: Date.now() };
}

function clean(s) {
  const b = blank();
  if (!s || typeof s !== 'object') return b;
  return {
    ...b, ...s,
    items: Array.isArray(s.items) ? s.items : [],
    timers: Array.isArray(s.timers) ? s.timers : [],
    countdowns: Array.isArray(s.countdowns) ? s.countdowns : [],
    notes: Array.isArray(s.notes) ? s.notes : [],
    lists: Array.isArray(s.lists) ? s.lists : [],
    projects: Array.isArray(s.projects) ? s.projects : [],
    tasks: Array.isArray(s.tasks) ? s.tasks : [],
    deleted: s.deleted && typeof s.deleted === 'object' ? s.deleted : {},
  };
}

export function load() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { s = null; }
  if (!s) {
    try { const b = native.loadBackup(); if (b) s = JSON.parse(b); } catch { s = null; }
  }
  return clean(s);
}

let timer = 0;
export function save(state) {
  const json = JSON.stringify(state);
  try { localStorage.setItem(KEY, json); } catch (e) { console.warn(e); }
  clearTimeout(timer);
  timer = setTimeout(() => native.saveBackup(json), 400);
}

export function importJSON(text) {
  const s = JSON.parse(text);
  if (!s || s.v !== 1) throw new Error('Bu dosya bir Lux yedeği değil.');
  return clean(cleanIncoming(s));
}

// Android'e gönderilecek zamanlı kayıtlar
export function entries(state, now = Date.now()) {
  const out = [];
  for (const it of state.items) {
    if (it.paused) continue;
    if (it.rule && it.rule.type === 'once' && it.doneAt) continue;
    out.push({ id: it.id, title: it.title, body: it.body || '', kind: it.kind, rule: it.rule, alerts: it.alerts || [0] });
  }
  for (const t of state.timers) {
    if (t.end > now && !t.pausedLeft) out.push({ id: t.id, title: t.title, kind: 'timer', rule: { type: 'once', at: t.end }, alerts: [0] });
  }
  for (const c of state.countdowns) {
    if (c.at > now) out.push({ id: c.id, title: c.title, body: 'Geri sayım bitti', kind: 'countdown', rule: { type: 'once', at: c.at }, alerts: c.alerts && c.alerts.length ? c.alerts : [0] });
  }
  for (const t of state.tasks) {
    if (t.done || !t.rule) continue;
    const p = state.projects.find((x) => x.id === t.pid);
    out.push({ id: t.id, title: t.text, body: p ? p.name : '', kind: 'task', rule: t.rule, alerts: [0] });
  }
  return out;
}
