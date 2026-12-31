// Tekrar kuralları ve bir sonraki zamanın hesabı.
// Aynı algoritma Android tarafında Schedule.kt içinde de var; birini değiştirirsen ötekini de değiştir.
//
// Kural biçimleri (hepsi yerel saatle):
//   { type: 'once',     at: <ms> }
//   { type: 'daily',    h, m }
//   { type: 'weekly',   days: [1..7] (1=Pzt, 7=Paz), h, m }
//   { type: 'monthly',  day: 1..31 | -1 (ayın son günü), h, m, every: 1, anchor: 'YYYY-MM' }
//   { type: 'yearly',   month: 1..12, day, h, m, every: 1, anchor: YYYY }
//   { type: 'interval', start: <ms>, everyMin, fromH?, toH? }   // ör. 09–21 arası her 2 saatte bir

const MIN = 60000;

function at(y, mo, d, h, m) { return new Date(y, mo, d, h, m, 0, 0).getTime(); }
function daysIn(y, mo) { return new Date(y, mo + 1, 0).getDate(); }
function isoDay(date) { const d = date.getDay(); return d === 0 ? 7 : d; }

export function nextOccurrence(rule, from) {
  if (!rule) return null;
  const f = new Date(from);
  switch (rule.type) {
    case 'once':
      return rule.at > from ? rule.at : null;
    case 'daily':
    case 'weekly': {
      const days = rule.type === 'daily' || !rule.days || !rule.days.length ? [1, 2, 3, 4, 5, 6, 7] : rule.days;
      for (let i = 0; i <= 8; i++) {
        const t = at(f.getFullYear(), f.getMonth(), f.getDate() + i, rule.h, rule.m);
        if (t > from && days.includes(isoDay(new Date(t)))) return t;
      }
      return null;
    }
    case 'monthly': {
      const every = Math.max(1, rule.every || 1);
      const [ay, am] = (rule.anchor || `${f.getFullYear()}-${f.getMonth() + 1}`).split('-').map(Number);
      for (let k = 0; k <= 12 * every + 13; k++) {
        const y = f.getFullYear() + Math.floor((f.getMonth() + k) / 12);
        const mo = (f.getMonth() + k) % 12;
        const since = (y - ay) * 12 + (mo - (am - 1));
        if (((since % every) + every) % every !== 0) continue;
        const dim = daysIn(y, mo);
        const d = rule.day === -1 ? dim : Math.min(rule.day, dim);
        const t = at(y, mo, d, rule.h, rule.m);
        if (t > from) return t;
      }
      return null;
    }
    case 'yearly': {
      const every = Math.max(1, rule.every || 1);
      const ay = rule.anchor || f.getFullYear();
      for (let k = 0; k <= every * 2 + 2; k++) {
        const y = f.getFullYear() + k;
        if ((((y - ay) % every) + every) % every !== 0) continue;
        const mo = rule.month - 1;
        const d = Math.min(rule.day, daysIn(y, mo));
        const t = at(y, mo, d, rule.h, rule.m);
        if (t > from) return t;
      }
      return null;
    }
    case 'interval': {
      const step = Math.max(1, rule.everyMin) * MIN;
      let t = rule.start > from ? rule.start : rule.start + (Math.floor((from - rule.start) / step) + 1) * step;
      for (let i = 0; i < 2000; i++, t += step) {
        if (rule.fromH == null) return t;
        const h = new Date(t).getHours();
        if (h >= rule.fromH && h < rule.toH) return t;
      }
      return null;
    }
  }
  return null;
}

// Uyarılar: olaydan kaç dakika önce haber verileceği (0 = tam zamanında).
// Dönen: { t: uyarı anı, occ: olay anı, off: kaç dk önce } ya da null.
export function nextAlert(rule, alerts, now) {
  const offs = (alerts && alerts.length ? alerts : [0]);
  let best = null;
  let o = nextOccurrence(rule, now);
  for (let n = 0; n < 2 && o != null; n++) {
    for (const off of offs) {
      const t = o - off * MIN;
      if (t > now && (!best || t < best.t)) best = { t, occ: o, off };
    }
    o = nextOccurrence(rule, o);
  }
  return best;
}

// ---- Türkçe gösterim ----
export const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
export const GUNLER = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
const pad = (n) => String(n).padStart(2, '0');
export const hm = (h, m) => `${pad(h)}:${pad(m)}`;

export function formatWhen(t, now = Date.now()) {
  const d = new Date(t), n = new Date(now);
  const day0 = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day0(d) - day0(n)) / 86400000);
  const time = hm(d.getHours(), d.getMinutes());
  if (diff === 0) return `Bugün ${time}`;
  if (diff === 1) return `Yarın ${time}`;
  if (diff === -1) return `Dün ${time}`;
  if (diff > 1 && diff < 7) return `${GUNLER[isoDay(d) - 1]} ${time}`;
  const y = d.getFullYear() !== n.getFullYear() ? ` ${d.getFullYear()}` : '';
  return `${d.getDate()} ${AYLAR[d.getMonth()]}${y} ${time}`;
}

export function formatRule(rule) {
  if (!rule) return '';
  const t = rule.h != null ? hm(rule.h, rule.m) : '';
  switch (rule.type) {
    case 'once': return formatWhen(rule.at);
    case 'daily': return `Her gün ${t}`;
    case 'weekly': {
      const ds = (rule.days || []).slice().sort();
      if (ds.join() === '1,2,3,4,5') return `Hafta içi her gün ${t}`;
      if (ds.join() === '6,7') return `Hafta sonu ${t}`;
      if (ds.length === 7) return `Her gün ${t}`;
      return `Her ${ds.map((d) => GUNLER[d - 1]).join(', ')} ${t}`;
    }
    case 'monthly': {
      const e = rule.every > 1 ? `${rule.every} ayda bir, ` : 'Her ay ';
      return `${e}${rule.day === -1 ? 'son gün' : rule.day + '.'} gün ${t}`;
    }
    case 'yearly': {
      const e = rule.every > 1 ? `${rule.every} yılda bir` : 'Her yıl';
      return `${e} ${rule.day} ${AYLAR[rule.month - 1]} ${t}`;
    }
    case 'interval': {
      if (rule.fromH == null && rule.everyMin % 1440 === 0) return rule.everyMin === 1440 ? 'Her gün' : `Her ${rule.everyMin / 1440} günde bir`;
      const ev = rule.everyMin % 60 === 0 ? `${rule.everyMin / 60} saatte` : `${rule.everyMin} dakikada`;
      const w = rule.fromH != null ? ` (${pad(rule.fromH)}:00–${pad(rule.toH)}:00)` : '';
      return `Her ${ev} bir${w}`;
    }
  }
  return '';
}

export function formatOffset(off) {
  if (!off) return 'Tam zamanında';
  if (off % 10080 === 0) return `${off / 10080} hafta önce`;
  if (off % 1440 === 0) return `${off / 1440} gün önce`;
  if (off % 60 === 0) return `${off / 60} saat önce`;
  return `${off} dakika önce`;
}
