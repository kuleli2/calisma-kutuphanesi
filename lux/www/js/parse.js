// Türkçe cümleden hatırlatma / not / sayaç / liste çıkaran kural tabanlı çözümleyici.
// Yapay zekâ ya da internet kullanmaz. Örnekler test/parse.test.mjs içinde.

const AY = ['ocak', 'şubat', 'mart', 'nisan', 'mayıs', 'haziran', 'temmuz', 'ağustos', 'eylül', 'ekim', 'kasım', 'aralık'];
const GUN = { pazartesi: 1, salı: 2, çarşamba: 3, perşembe: 4, cuma: 5, cumartesi: 6, pazar: 7 };
const GUN_RE = '(pazartesi|salı|çarşamba|perşembe|cumartesi|cuma|pazar)';
const SAYI = {
  bir: 1, iki: 2, üç: 3, dört: 4, beş: 5, altı: 6, yedi: 7, sekiz: 8, dokuz: 9, on: 10,
  'on bir': 11, 'on iki': 12, 'on beş': 15, yirmi: 20, 'yirmi beş': 25, otuz: 30, kırk: 40, 'kırk beş': 45, elli: 50, altmış: 60, doksan: 90,
};
const SAYI_RE = '(\\d+(?:[.,]\\d+)?|on bir|on iki|on beş|yirmi beş|kırk beş|bir|iki|üç|dört|beş|altı|yedi|sekiz|dokuz|on|yirmi|otuz|kırk|elli|altmış|doksan|yarım)';
const EK = "(?:'?(?:y?[ıiuü]n?|n?[dt][ae]|y?[ae]|s?[ıiuü]n?[dt]?[ae]?|ya|ye))?";

function num(s) {
  if (s == null) return null;
  if (s === 'yarım') return 0.5;
  if (SAYI[s] != null) return SAYI[s];
  const n = parseFloat(String(s).replace(',', '.'));
  return Number.isNaN(n) ? null : n;
}

function cap(s) {
  s = s.trim();
  return s ? s.charAt(0).toLocaleUpperCase('tr-TR') + s.slice(1) : s;
}

// metinden eşleşen parçayı çıkarır
function take(state, re) {
  const m = state.text.match(re);
  if (m) state.text = (state.text.slice(0, m.index) + ' ' + state.text.slice(m.index + m[0].length)).replace(/\s+/g, ' ').trim();
  return m;
}

function unitMin(u) {
  if (/^(sn|saniye)/.test(u)) return 1 / 60;
  if (/^(dk|dakika|dakka)/.test(u)) return 1;
  if (/^saat/.test(u)) return 60;
  if (/^gün/.test(u)) return 1440;
  if (/^hafta/.test(u)) return 10080;
  return null;
}

export function normalize(raw) {
  return String(raw || '')
    .replace(/[’`´]/g, "'")
    .toLocaleLowerCase('tr-TR')
    .replace(/[!?]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// mode: 'auto' | 'reminder' | 'note' | 'timer'
export function parse(raw, now = Date.now(), mode = 'auto') {
  const original = String(raw || '').trim();
  const st = { text: normalize(original) };
  take(st, /^(?:lux|lüks|luks|lüx)[,.]?\s*/);
  st.text = st.text.replace(/[.,;]+$/, '');

  if (mode === 'note') return { kind: 'note', title: cap(original.replace(/^(?:lux|lüks|luks)[,.]?\s*/i, '')) };

  // ---- Açık not komutu: "not al: …", "not et …", "şunu not al …"
  if (mode === 'auto') {
    const nm = original.match(/^(?:(?:lux|lüks|luks|lüx)[,.]?\s*)?(?:şunu\s+)?not\s+(?:al|et|tut|yaz)(?:ır mısın)?\s*[:,.-]?\s*([\s\S]+)$/i);
    if (nm && nm[1].trim()) return { kind: 'note', title: cap(nm[1]) };
  }

  // ---- Liste: "market listeme süt ekle", "markete süt ve ekmek ekle", "listeye yumurta ekle"
  if (mode === 'auto') {
    let m = st.text.match(/^(?:(.+?)\s+)?liste(?:m[ie]|ye|sine|mize|si)\s+(.+?)\s+(?:ekle|yaz)$/);
    let listName = null, items = null;
    if (m) { listName = m[1] || 'alışveriş'; items = m[2]; }
    else if ((m = st.text.match(/^(\S+?)(?:'?y?[ae])\s+(.+?)\s+(?:ekle|yaz)$/)) && !/(?:dakika|saat|gün|hafta)$/.test(m[1])) { listName = m[1]; items = m[2]; }
    if (items) {
      return {
        kind: 'list',
        list: cap(listName),
        items: items.split(/\s*,\s*|\s+ve\s+|\s+ile\s+/).map(cap).filter(Boolean),
      };
    }
  }

  // ---- Sayaç: "çay için 5 dakika sayaç", "sayaç 10 dakika", "25 dakikalık zamanlayıcı"
  const timerWord = /(?:sayaç|zamanlayıcı|geri sayım|sayacı)(?:\s+kur)?/;
  if (mode === 'timer' || timerWord.test(st.text)) {
    let total = 0, found = false, m;
    const re = new RegExp(`${SAYI_RE}\\s*(?:buçuk\\s*)?(saat|dakika|dakka|dk|saniye|sn)(?:lık|lik)?`, 'g');
    const buc = /buçuk/.test(st.text);
    while ((m = re.exec(st.text))) {
      const v = num(m[1]); const u = unitMin(m[2]);
      if (v != null && u != null) { total += v * u + (buc && u === 60 ? 30 : 0); found = true; }
    }
    if (found) {
      st.text = st.text.replace(re, ' ').replace(timerWord, ' ').replace(/(?:(?<![\wçğıöşü])(?=[\wçğıöşü])|(?<=[\wçğıöşü])(?![\wçğıöşü]))buçuk(?:(?<![\wçğıöşü])(?=[\wçğıöşü])|(?<=[\wçğıöşü])(?![\wçğıöşü]))/, ' ');
      let title = st.text.replace(/(?:(?<![\wçğıöşü])(?=[\wçğıöşü])|(?<=[\wçğıöşü])(?![\wçğıöşü]))(?:için|bir|kur|başlat)(?:(?<![\wçğıöşü])(?=[\wçğıöşü])|(?<=[\wçğıöşü])(?![\wçğıöşü]))/g, ' ').replace(/\s+/g, ' ').trim();
      return { kind: 'timer', seconds: Math.round(total * 60), title: cap(title) || 'Sayaç' };
    }
    if (mode === 'timer') return { kind: 'timer', seconds: 0, title: cap(st.text) || 'Sayaç' };
  }

  const nowD = new Date(now);
  let rule = null;            // tekrar
  let dayOffset = null;       // bugün=0, yarın=1
  let date = null;            // {y, mo, d}
  let weekday = null;         // 1..7 (tekrarsız "cuma")
  let nextWeek = false;
  let relMin = null;          // "10 dakika sonra"
  let h = null, mi = 0, period = null;
  let m;

  // ---- Göreli: "10 dakika sonra", "yarım saat sonra", "2 gün sonra", "bir buçuk saat sonra"
  if ((m = take(st, new RegExp(`${SAYI_RE}\\s*(buçuk\\s*)?(saniye|dakika|dakka|dk|saat|gün|hafta)\\s*sonra`)))) {
    const v = num(m[1]); const u = unitMin(m[3]);
    if (v != null && u) relMin = v * u + (m[2] && u === 60 ? 30 : 0);
  }

  // ---- Tekrar
  if ((m = take(st, new RegExp(`her\\s+${SAYI_RE}\\s*(saat|dakika|dk)(?:te|ta|de|da)\\s*bir`)))) {
    const v = num(m[1]); const u = unitMin(m[2]);
    rule = { type: 'interval', everyMin: Math.round(v * u) };
    if ((m = take(st, /(\d{1,2})(?::00)?\s*(?:ile|-|–)\s*(\d{1,2})(?::00)?\s*arası(?:nda)?/))) { rule.fromH = +m[1]; rule.toH = +m[2]; }
  } else if ((m = take(st, /hafta\s*içi(?:\s+her\s+gün)?|her\s+hafta\s*içi/))) {
    rule = { type: 'weekly', days: [1, 2, 3, 4, 5] };
  } else if ((m = take(st, /(?:her\s+)?hafta\s*sonları?|her\s+hafta\s*sonu/)) && /her|sonları/.test(m[0])) {
    rule = { type: 'weekly', days: [6, 7] };
  } else if ((m = take(st, new RegExp(`her\\s+${GUN_RE}(?:\\s*(?:ve|,)\\s*${GUN_RE})?(?:\\s*(?:ve|,)\\s*${GUN_RE})?(?:\\s+günü)?`)))) {
    rule = { type: 'weekly', days: [m[1], m[2], m[3]].filter(Boolean).map((g) => GUN[g]) };
  } else if ((m = take(st, /her\s+(sabah|akşam|gece|öğlen?)(?:(?<![\wçğıöşü])(?=[\wçğıöşü])|(?<=[\wçğıöşü])(?![\wçğıöşü]))/))) {
    rule = { type: 'daily' }; period = m[1];
  } else if ((m = take(st, /her\s*gün|günlük|her\s+gün(?:(?<![\wçğıöşü])(?=[\wçğıöşü])|(?<=[\wçğıöşü])(?![\wçğıöşü]))/))) {
    rule = { type: 'daily' };
  } else if ((m = take(st, /her\s+hafta(?:(?<![\wçğıöşü])(?=[\wçğıöşü])|(?<=[\wçğıöşü])(?![\wçğıöşü]))/))) {
    rule = { type: 'weekly', days: [] };
  } else if ((m = take(st, new RegExp(`her\\s+ay(?:ın)?\\s+(son\\s+gün[üu]n?[dt]?[ae]?|sonunda|(\\d{1,2})${EK})`)))) {
    rule = { type: 'monthly', day: m[2] ? +m[2] : -1 };
  } else if ((m = take(st, /her\s+ay(?:(?<![\wçğıöşü])(?=[\wçğıöşü])|(?<=[\wçğıöşü])(?![\wçğıöşü]))|aylık/))) {
    rule = { type: 'monthly', day: nowD.getDate() };
  } else if ((m = take(st, /her\s+(?:yıl|sene)(?:(?<![\wçğıöşü])(?=[\wçğıöşü])|(?<=[\wçğıöşü])(?![\wçğıöşü]))|yıllık|her\s+yıl(?:ın)?/))) {
    rule = { type: 'yearly' };
  }

  // ---- Tarih
  if ((m = take(st, new RegExp(`(\\d{1,2})\\s+(${AY.join('|')}|aralığ)(?:'?[dt][ae]|'?[ıiuü]n?|'?y?[ae]|'?nda|'?nde)?(?:\\s+(?:kadar|dek))?(?:\\s+(\\d{4}))?`)))) {
    date = { d: +m[1], mo: m[2] === 'aralığ' ? 11 : AY.indexOf(m[2]), y: m[3] ? +m[3] : null };
  } else if ((m = take(st, /(\d{1,2})[./](\d{1,2})[./](\d{2,4})/))) {
    let y = +m[3]; if (y < 100) y += 2000;
    date = { d: +m[1], mo: +m[2] - 1, y };
  } else if ((m = take(st, new RegExp(`ayın\\s+(\\d{1,2})${EK}`)))) {
    if (rule && rule.type === 'monthly') rule.day = +m[1];
    else date = { d: +m[1], mo: null, y: null };
  }
  if ((m = take(st, /(?:(?<![\wçğıöşü])(?=[\wçğıöşü])|(?<=[\wçğıöşü])(?![\wçğıöşü]))(?:bu\s*gün|bugün)(?:(?<![\wçğıöşü])(?=[\wçğıöşü])|(?<=[\wçğıöşü])(?![\wçğıöşü]))/))) dayOffset = 0;
  else if ((m = take(st, /(?:(?<![\wçğıöşü])(?=[\wçğıöşü])|(?<=[\wçğıöşü])(?![\wçğıöşü]))(?:öbür\s*gün|ertesi\s*gün|yarından\s+sonra)(?:(?<![\wçğıöşü])(?=[\wçğıöşü])|(?<=[\wçğıöşü])(?![\wçğıöşü]))/))) dayOffset = 2;
  else if ((m = take(st, /(?:(?<![\wçğıöşü])(?=[\wçğıöşü])|(?<=[\wçğıöşü])(?![\wçğıöşü]))yarın(?:a|ki)?(?:(?<![\wçğıöşü])(?=[\wçğıöşü])|(?<=[\wçğıöşü])(?![\wçğıöşü]))/))) dayOffset = 1;
  if ((m = take(st, new RegExp(`(?:(haftaya|gelecek|önümüzdeki)\\s+)?${GUN_RE}(?:'?y?[ae]|\\s+günü)?(?:(?<![\\wçğıöşü])(?=[\\wçğıöşü])|(?<=[\\wçğıöşü])(?![\\wçğıöşü]))`)))) {
    weekday = GUN[m[2]]; nextWeek = !!m[1];
    if (rule && rule.type === 'weekly' && !rule.days.length) { rule.days = [weekday]; weekday = null; }
  }
  if (take(st, /(?:(?<![\wçğıöşü])(?=[\wçğıöşü])|(?<=[\wçğıöşü])(?![\wçğıöşü]))haftaya(?:(?<![\wçğıöşü])(?=[\wçğıöşü])|(?<=[\wçğıöşü])(?![\wçğıöşü]))/)) { if (dayOffset == null && weekday == null) dayOffset = 7; }

  // ---- Saat
  if ((m = take(st, /(?:(?<![\wçğıöşü])(?=[\wçğıöşü])|(?<=[\wçğıöşü])(?![\wçğıöşü]))(sabah|öğle(?:n|den\s+sonra)?|akşam(?:üstü)?|gece|ikindi)(?:(?<![\wçğıöşü])(?=[\wçğıöşü])|(?<=[\wçğıöşü])(?![\wçğıöşü]))/))) period = m[1];
  if ((m = take(st, /(?:saat\s*)?(\d{1,2})[:.](\d{2})(?:'?(?:[dt][ae]|[ae]|y[ae]))?(?:(?<![\wçğıöşü])(?=[\wçğıöşü])|(?<=[\wçğıöşü])(?![\wçğıöşü]))/))) { h = +m[1]; mi = +m[2]; }
  else if ((m = take(st, new RegExp(`saat\\s*${SAYI_RE}(\\s*buçuk)?(?:'?(?:[dt][ae]|y?[ae]))?`)))) { h = num(m[1]); mi = m[2] ? 30 : 0; }
  else if ((m = take(st, /(?:(?<![\wçğıöşü])(?=[\wçğıöşü])|(?<=[\wçğıöşü])(?![\wçğıöşü]))(\d{1,2})(\s*buçuk)?(?:'?(?:[dt][ae]|[dt]a|[dt]e))(?:(?<![\wçğıöşü])(?=[\wçğıöşü])|(?<=[\wçğıöşü])(?![\wçğıöşü]))/))) { h = +m[1]; mi = m[2] ? 30 : 0; }
  else if ((m = take(st, /(?:(?<![\wçğıöşü])(?=[\wçğıöşü])|(?<=[\wçğıöşü])(?![\wçğıöşü]))(\d{1,2})(\s*buçuk)?(?:'?(?:[dt][ae]))?\s*(?=ar[ae]|$)/)) && (period || dayOffset != null || weekday || rule || date)) { h = +m[1]; mi = m[2] ? 30 : 0; }
  else if ((m = take(st, /(?:(?<![\wçğıöşü])(?=[\wçğıöşü])|(?<=[\wçğıöşü])(?![\wçğıöşü]))(bir|iki|üç|dört|beş|altı|yedi|sekiz|dokuz|on bir|on iki|on)(\s*buçuk)?(?:'?(?:[dt][ae]))(?:(?<![\wçğıöşü])(?=[\wçğıöşü])|(?<=[\wçğıöşü])(?![\wçğıöşü]))/)) && (period || dayOffset != null || weekday || rule || date)) { h = num(m[1]); mi = m[2] ? 30 : 0; }

  if (h != null && (h > 23 || mi > 59)) { h = null; mi = 0; }
  if (h != null) {
    if (period) {
      if (/^(akşam|öğleden|ikindi)/.test(period) && h < 12) h += 12;
      else if (/^öğle/.test(period) && h < 6) h += 12;
      else if (period === 'gece' && h >= 6 && h < 12) h += 12;
    } else if (h >= 1 && h <= 6 && !/:/.test(m ? m[0] : '')) h += 12;
  } else if (period) {
    h = { sabah: 9, öğle: 12, öğlen: 12, 'öğleden sonra': 15, akşam: 19, akşamüstü: 17, gece: 22, ikindi: 16 }[period] ?? 9;
    if (/^öğleden/.test(period)) h = 15;
  }

  const hasTime = h != null;
  const hasAnything = rule || relMin != null || date || dayOffset != null || weekday || hasTime;

  // Başlık
  let title = st.text
    .replace(/(?:(?<![\wçğıöşü])(?=[\wçğıöşü])|(?<=[\wçğıöşü])(?![\wçğıöşü]))(?:bana|beni|bunu|şunu|lütfen|diye|hatırlat(?:ır mısın|sana|ma|)|hatırlatma|uyar|haber ver|söyle|kur|ekle|olarak)(?:(?<![\wçğıöşü])(?=[\wçğıöşü])|(?<=[\wçğıöşü])(?![\wçğıöşü]))/g, ' ')
    .replace(/^(?:için|ki|de|da)\s+|\s+(?:için|de|da)$/g, ' ')
    .replace(/\s+/g, ' ').trim();
  title = cap(title);

  if (!hasAnything) {
    if (mode === 'reminder') return { kind: 'reminder', title, rule: null, needsTime: true };
    return { kind: 'note', title: cap(original.replace(/^(?:lux|lüks|luks)[,.]?\s*/i, '')) };
  }

  const defH = 9, defM = 0;
  if (rule) {
    if (rule.type !== 'interval') {
      rule.h = hasTime ? h : defH; rule.m = hasTime ? mi : defM;
    }
    if (rule.type === 'weekly' && !rule.days.length) rule.days = [weekday || (nowD.getDay() || 7)];
    if (rule.type === 'yearly') {
      const d = date || { d: nowD.getDate(), mo: nowD.getMonth() };
      rule.month = (d.mo ?? nowD.getMonth()) + 1; rule.day = d.d; rule.every = 1; rule.anchor = nowD.getFullYear();
    }
    if (rule.type === 'monthly') { rule.every = 1; rule.anchor = `${nowD.getFullYear()}-${nowD.getMonth() + 1}`; }
    if (rule.type === 'interval') rule.start = now + rule.everyMin * 60000;
    return { kind: 'reminder', title, rule, timed: hasTime || rule.type === 'interval' };
  }

  let t;
  if (relMin != null) {
    t = now + Math.round(relMin * 60000);
    if (hasTime && relMin >= 1440) { const d = new Date(t); d.setHours(h, mi, 0, 0); t = d.getTime(); }
  } else {
    let y = nowD.getFullYear(), mo = nowD.getMonth(), d = nowD.getDate();
    const H = hasTime ? h : defH, M = hasTime ? mi : defM;
    if (date) {
      if (date.mo == null) { // "ayın 15'i"
        mo = nowD.getMonth(); d = date.d;
        if (new Date(y, mo, d, H, M).getTime() <= now) mo += 1;
      } else {
        mo = date.mo; d = date.d; y = date.y || y;
        if (!date.y && new Date(y, mo, d, H, M).getTime() <= now) y += 1;
      }
    } else if (weekday) {
      const today = nowD.getDay() || 7;
      let add = (weekday - today + 7) % 7;
      if (nextWeek) add = (8 - today) + (weekday - 1); // gelecek haftanın o günü
      else if (add === 0 && new Date(y, mo, d, H, M).getTime() <= now) add = 7;
      d += add;
    } else if (dayOffset != null) {
      d += dayOffset;
    } else if (hasTime && new Date(y, mo, d, H, M).getTime() <= now) {
      d += 1; // sadece saat söylendiyse ve geçtiyse yarın
    }
    t = new Date(y, mo, d, H, M, 0, 0).getTime();
  }
  return { kind: 'reminder', title, rule: { type: 'once', at: t }, timed: hasTime || (relMin != null && relMin < 1440), dated: relMin != null || !!date || dayOffset != null || !!weekday };
}

// ---- Geri sayım: "yılbaşına geri sayım", "tatile kadar geri sayım 15 temmuz", "düğün 12.06.2027 saat 14 geri sayım"
// Dönen: { title, at } ya da null (tarih bulunamadı). Saat söylenmediyse gün başı (00:00) alınır.
export function parseCountdown(raw, now = Date.now()) {
  const txt = normalize(raw).replace(/^(?:lux|lüks|luks|lüx)[,.]?\s*/, '');
  const clean = txt.replace(/geri say[ıi]m(?:ı)?|sayac[ıi]|sayaç|başlat|kur|kaç gün kald[ıi]|ne zaman/g, ' ').replace(/\s+/g, ' ').trim();
  const n = new Date(now);
  if (/yılbaşı/.test(clean)) {
    return { title: 'Yılbaşı', at: new Date(n.getFullYear() + 1, 0, 1, 0, 0).getTime() };
  }
  const r = parse(clean, now, 'reminder');
  if (!r.rule || r.rule.type !== 'once') return null;
  let at = r.rule.at;
  const explicitTime = /\d{1,2}[:.]\d{2}|saat|sabah|öğle|akşam|gece|ikindi|buçuk|\d+'?\s*[dt][ae](?![\wçğıöşü])|\d+(?:'?[ıiuü]|'?y?[ae])(?:\s|$)/.test(clean.replace(/\d{1,2}\s+(?:ocak|şubat|mart|nisan|mayıs|haziran|temmuz|ağustos|eylül|ekim|kasım|aralı[kğ])\S*/g, ' ').replace(/\d{1,2}\.\d{1,2}\.\d{2,4}/g, ' '));
  if (!explicitTime) { const d = new Date(at); at = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0).getTime(); if (at <= now) return null; }
  let title = (r.title || '').trim();
  const m = title.match(/^(.+?)(?:'?y?[ae])\s+(?:kadar|dek)$/i); // "tatile kadar" → "Tatil"
  title = (m ? m[1] : title.replace(/(?:^|\s)(?:kadar|dek)(?=\s|$)/gi, ' ')).replace(/\s+/g, ' ').trim();
  return { title: title ? title.charAt(0).toLocaleUpperCase('tr-TR') + title.slice(1) : 'Geri sayım', at };
}
