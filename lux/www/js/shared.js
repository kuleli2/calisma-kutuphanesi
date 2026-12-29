// Başka uygulamadan gelen metinden (WhatsApp mesajı, e-posta…) gün ve saat adayları çıkarır.
// Kendiliğinden kayıt yapmaz; bulduklarını onay ekranı gösterir. Örnekler: test/shared.test.mjs
import { parse } from './parse.js';

export const MAX_SHARED = 5000;
const HARF = 'a-zçğıöşü0-9';
const AYLAR = 'ocak|şubat|mart|nisan|mayıs|haziran|temmuz|ağustos|eylül|ekim|kasım|aralı[kğ]';
const GUNLER = 'pazartesi|salı|çarşamba|perşembe|cumartesi|cuma|pazar';
const DAY_RE = new RegExp(`(?<![${HARF}])(?:\\d{1,2}\\s+(?:${AYLAR})(?:\\s+\\d{4})?|\\d{1,2}[./]\\d{1,2}[./]\\d{2,4}|(?:(?:haftaya|gelecek|önümüzdeki)\\s+)?(?:${GUNLER})(?:'?y?[ae]|\\s+günü)?(?![${HARF}])|bugün|yarın(?!dan)|öbür\\s*gün)`, 'g');
const TIME_RE = /(?<!\d)([01]?\d|2[0-3])[:.]([0-5]\d)(?!\d|[.:]\d)/g;

// Türkçe harf kullanılmadan yazılmış zaman sözcükleri: "yarin", "persembe"…
const DUZ = { persembe: 'perşembe', carsamba: 'çarşamba', sali: 'salı', yarin: 'yarın', bugun: 'bugün', obur: 'öbür', gun: 'gün', gunu: 'günü', onumuzdeki: 'önümüzdeki',
  subat: 'şubat', mayis: 'mayıs', agustos: 'ağustos', eylul: 'eylül', kasim: 'kasım', aralik: 'aralık', aksam: 'akşam', ogle: 'öğle', oglen: 'öğlen', ogleden: 'öğleden', bucuk: 'buçuk', dun: 'dün', gecen: 'geçen' };
const DUZ_RE = new RegExp(`(?<![a-zçğıöşü])(${Object.keys(DUZ).join('|')})(?=(?:'?(?:y?[ae]|[dt][ae]))?(?![a-zçğıöşü]))`, 'gi');

const low = (s) => s.toLocaleLowerCase('tr-TR');

// Saat sanılabilecek sayıları ve mesaj başlıklarını ayıklar
function clean(raw) {
  return raw
    .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '')
    .replace(/[’`´]/g, "'")
    .replace(DUZ_RE, (w) => DUZ[w.toLowerCase()] || w)
    .replace(/^\s*\[[\d:., /]{8,24}\]\s*[^:\n]{1,40}:\s*/gm, '') // "[22:41, 29.12.2026] Ad: "
    .replace(/https?:\/\/\S+/gi, ' ')
    .replace(/(?:\+90|(?<!\d)0)[\s(]*\d{3}[\s)]*\d{3}[\s-]?\d{2}[\s-]?\d{2}(?!\d)/g, ' ')
    .replace(/(?<!\d)\d[\d.,]*\s*(?:tl|₺|lira|euro|€|usd|\$|kg|ton|m2|m²|m3|m³|cm|mm|metre|adet)(?![a-zçğıöşü0-9])/gi, ' ')
    .replace(/%\s*\d+(?:[.,]\d+)?/g, ' ')
    .replace(/(\d{1,2}[:.]\d{2})\s*[-–]\s*\d{1,2}[:.]\d{2}/g, '$1') // 14.00-16.00 → başlangıç
    .replace(new RegExp(`(\\d{1,2})\\s*[-–]\\s*\\d{1,2}(\\s+(?:${AYLAR}))`, 'gi'), '$1$2');
}

export function tidyTitle(s, max = 80) {
  let t = String(s || '').replace(/\s+/g, ' ')
    .replace(/(?<![a-zçğıöşü])(?:unutma(?:y[ıi]n)?|lütfen)(?![a-zçğıöşü])/gi, ' ')
    .replace(/\s+/g, ' ').replace(/\s+([,.;:])/g, '$1').replace(/^[\s,.;:()'"-]+|[\s,.;:('"-]+$/g, '')
    .replace(/\s+var$/i, '');
  if (t.length > max) t = t.slice(0, max).replace(/\s+\S*$/, '') + '…';
  return t ? t.charAt(0).toLocaleUpperCase('tr-TR') + t.slice(1) : '';
}

const segments = (txt) => txt.split(/\n+|(?<=[!?;])\s+|(?<=[^\d\s]\.|\d{2}\.)\s+(?=[A-ZÇĞİÖŞÜ])/).map((x) => x.trim()).filter(Boolean);

// Aynı cümlede birden çok gün varsa cümleyi günlerden böler ("31 Aralık Perşembe" tek gündür)
function splitDays(seg) {
  const l = low(seg);
  if (l.length !== seg.length || /(?<![a-zçğıöşü])her\s/.test(l) || /hafta\s*(?:içi|sonu)/.test(l)) return [seg];
  const hits = [];
  for (const m of l.matchAll(DAY_RE)) {
    const prev = hits[hits.length - 1];
    if (prev && /^[\s,()/-]*$/.test(l.slice(prev.end, m.index))) prev.end = m.index + m[0].length;
    else hits.push({ at: m.index, end: m.index + m[0].length });
  }
  if (hits.length < 2) return [seg];
  const times = [...l.matchAll(TIME_RE)].filter((m) => !hits.some((h) => m.index >= h.at && m.index < h.end));
  return hits.map((h, i) => {
    let part = seg.slice(i ? h.at : 0, i + 1 < hits.length ? hits[i + 1].at : seg.length);
    if (times.length === 1 && !part.includes(times[0][0])) part += ` ${times[0][0]}`;
    return part;
  });
}

export function readShared(raw, now = Date.now()) {
  const text = String(raw || '').slice(0, MAX_SHARED).trim();
  const found = [], loose = [];
  const add = (r, src) => {
    const key = JSON.stringify(r.rule);
    if (found.some((f) => f.key === key) || found.length >= 6) return;
    found.push({ key, rule: r.rule, timed: r.timed, past: r.rule.type === 'once' && r.rule.at <= now, title: tidyTitle(r.title) || tidyTitle(src) });
  };
  for (const seg of segments(clean(text))) {
    if (/(?<![a-zçğıöşü])(?:dün|geçen\s+(?:hafta|gün|ay|yıl)|önceki\s+gün)(?![a-zçğıöşü])/.test(low(seg))) continue;
    const parts = splitDays(seg);
    for (const p of parts) {
      const r = parse(p, now, 'reminder');
      if (!r.rule) continue;
      if (parts.length === 1 && r.rule.type === 'once' && r.timed !== r.dated) loose.push({ r, seg });
      else {
        // "pazartesi ya da salı uygun mu" → geriye anlamlı bir ad kalmıyorsa cümlenin kendisi başlık olur
        const rest = low(r.title).replace(/(?<![a-zçğıöşü])(?:ya da|ya|da|de|veya|yahut|ve|uygun|olur|mu|mü|mı|mi|saat)(?![a-zçğıöşü])/g, '').replace(/[^a-zçğıöşü]/g, '');
        add(parts.length > 1 && rest.length < 3 ? { ...r, title: seg } : r, seg);
      }
    }
  }
  // "Toplantı perşembeye alındı. Saat 14.00." → gün ve saat ayrı cümlelerde
  const d = loose.filter((x) => x.r.dated), t = loose.filter((x) => !x.r.dated);
  if (!found.length && d.length === 1 && t.length === 1) {
    const r = parse(`${d[0].seg.replace(/[.!?]+$/, '')} ${t[0].seg}`, now, 'reminder');
    if (r.rule) add({ ...r, title: d[0].r.title }, d[0].seg);
  } else loose.forEach((x) => add(x.r, x.seg));
  found.sort((a, b) => a.past - b.past);
  return { text, title: tidyTitle(text.split('\n')[0]), found: found.map(({ key, ...f }) => f) };
}

export function sharedItems(text) {
  const lines = text.split(/\n+/).map((x) => x.replace(/^\s*(?:[-*•·]|\d{1,2}[.)])\s+/, '').trim()).filter(Boolean);
  const arr = lines.length > 1 ? lines : text.split(/\s*,\s*/);
  return arr.map((x) => tidyTitle(x, 200)).filter(Boolean).slice(0, 60);
}
