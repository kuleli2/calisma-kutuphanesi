export const DAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
export const MON = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];

export const pad = (n: number) => String(n).padStart(2, '0');
export const ymd = (d: Date) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
export const pd = (s: string) => { const [a, b, c] = String(s).split('-').map(Number); return new Date(a, b - 1, c); };
export const add = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

/** Bir ana göre takvim bilgileri: bugün, bu hafta sonu, varsayılan tarih, haftanın pazartesisi. */
export interface Cal {
  now: Date;
  today: string;
  /** haftanın günü (0 = Pazar) */
  w: number;
  sat: Date;
  sun: Date;
  wkEnd: string;
  defDue: string;
  /** bu haftanın pazartesi 00:00 (ms) */
  monday: number;
}

export function calendar(now = new Date()): Cal {
  const w = now.getDay();
  const sat = w === 0 ? add(now, -1) : add(now, 6 - w), sun = add(sat, 1);
  const monday = add(now, -((w + 6) % 7)); monday.setHours(0, 0, 0, 0);
  return { now, today: ymd(now), w, sat, sun, wkEnd: ymd(sun), defDue: w === 6 || w === 0 ? ymd(now) : ymd(sat), monday: monday.getTime() };
}

export const rangeLabel = (c: Cal) => `Bu hafta sonu · ${c.sat.getDate()}–${c.sun.getDate()} ${MON[c.sun.getMonth()]}`;

export function dayLbl(s: string, c: Cal) {
  if (!s) return '';
  if (s === c.today) return 'Bugün';
  if (s === ymd(add(c.now, 1))) return 'Yarın';
  if (s === ymd(add(c.now, -1))) return 'Dün';
  const d = pd(s);
  return `${DAYS[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}`;
}

export function ago(t: number, nowMs = Date.now()) {
  const m = Math.round((nowMs - t) / 6e4);
  if (m < 1) return 'şimdi';
  if (m < 60) return m + ' dk önce';
  const h = Math.round(m / 60);
  if (h < 24) return h + ' sa önce';
  const d = Math.round(h / 24);
  return d < 7 ? d + ' gün önce' : new Date(t).toLocaleDateString('tr-TR');
}
