/* MS Project XML (MSPDI) alıp verme. .mpp ikili biçimi desteklenmez. Gün = 480 dakika. */
'use strict';
const MSP_TIP = { FF: 0, FS: 1, SF: 2, SS: 3 };
function mspYaz(p, h) {
  const x = s => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])), e = (a, v) => `<${a}>${x(v)}</${a}>`, uid = new Map(p.isler.map((t, i) => [t.id, i + 1]));
  const MESAI = '<WorkingTimes><WorkingTime><FromTime>08:00:00</FromTime><ToTime>12:00:00</ToTime></WorkingTime><WorkingTime><FromTime>13:00:00</FromTime><ToTime>17:00:00</ToTime></WorkingTime></WorkingTimes>';
  const gunler = [0, 1, 2, 3, 4, 5, 6].map(g => `<WeekDay><DayType>${g + 1}</DayType>${p.isGunleri.includes(g) ? '<DayWorking>1</DayWorking>' + MESAI : '<DayWorking>0</DayWorking>'}</WeekDay>`).join('');
  const tatil = p.tatiller.map(t => `<Exception><EnteredByOccurrences>0</EnteredByOccurrences><TimePeriod><FromDate>${t.tarih}T00:00:00</FromDate><ToDate>${t.tarih}T23:59:00</ToDate></TimePeriod><Occurrences>1</Occurrences>${e('Name', t.ad || 'Tatil')}<Type>1</Type><DayWorking>0</DayWorking></Exception>`).join('');
  const isler = p.isler.map((t, i) => { const s = h.son[t.id], mil = s.kilometre, bas = mil && s.bas !== h.bas ? s.bas + 'T17:00:00' : s.bas + 'T08:00:00', bit = mil ? bas : s.bit + 'T17:00:00';
    return `<Task>${e('UID', i + 1)}${e('ID', i + 1)}${e('Name', t.ad || 'Adsız iş')}<Active>1</Active><Manual>0</Manual><Type>1</Type><IsNull>0</IsNull>${t.sorumlu ? e('Contact', t.sorumlu) : ''}${e('OutlineLevel', t.seviye + 1)}${e('Start', bas)}${e('Finish', bit)}${e('Duration', `PT${s.sure * 8}H0M0S`)}<DurationFormat>7</DurationFormat>${e('Milestone', mil ? 1 : 0)}${e('Summary', s.ozet ? 1 : 0)}${e('PercentComplete', s.yuzde)}${s.ozet || !t.enErken ? '<ConstraintType>0</ConstraintType>' : `<ConstraintType>4</ConstraintType>${e('ConstraintDate', t.enErken + 'T08:00:00')}`}${t.not ? e('Notes', t.not) : ''}${s.ozet ? '' : t.oncul.filter(o => uid.has(o.id) && !h.son[o.id].ozet).map(o => `<PredecessorLink>${e('PredecessorUID', uid.get(o.id))}${e('Type', MSP_TIP[o.tip])}<CrossProject>0</CrossProject>${e('LinkLag', (o.fark || 0) * 4800)}<LagFormat>7</LagFormat></PredecessorLink>`).join('')}</Task>`; }).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Project xmlns="http://schemas.microsoft.com/project">${e('Name', p.ad)}${e('Title', p.ad)}<ScheduleFromStart>1</ScheduleFromStart>${e('StartDate', h.bas + 'T08:00:00')}${e('FinishDate', h.bit + 'T17:00:00')}<CalendarUID>1</CalendarUID><DefaultStartTime>08:00:00</DefaultStartTime><DefaultFinishTime>17:00:00</DefaultFinishTime><MinutesPerDay>480</MinutesPerDay>${e('MinutesPerWeek', 480 * p.isGunleri.length)}<DaysPerMonth>20</DaysPerMonth><Calendars><Calendar><UID>1</UID><Name>Şakül takvimi</Name><IsBaseCalendar>1</IsBaseCalendar><BaseCalendarUID>-1</BaseCalendarUID><WeekDays>${gunler}</WeekDays><Exceptions>${tatil}</Exceptions></Calendar></Calendars><Tasks>${isler}</Tasks></Project>`;
}
/* -> {p, notlar}. DOMParser gerekir (tarayıcı) */
function mspOku(metin) {
  const d = new DOMParser().parseFromString(metin, 'application/xml'), k = d.documentElement;
  if (d.getElementsByTagName('parsererror').length || !k || k.localName !== 'Project') throw new Error('Bu bir MS Project XML dosyası değil. MS Project’te Dosya > Farklı Kaydet > XML ile kaydet.');
  const c = (e, a) => [...e.children].find(x => x.localName === a), v = (e, a) => { const x = c(e, a); return x ? x.textContent.trim() : ''; }, hep = (e, a) => [...e.children].filter(x => x.localName === a), gun = s => Motor.tarihMi(s.slice(0, 10)) ? s.slice(0, 10) : '';
  const mpd = +v(k, 'MinutesPerDay') || 480, notlar = [], p = bosProje(v(k, 'Title') || v(k, 'Name').replace(/\.(xml|mpp)$/i, '') || 'MS Project’ten gelen');
  p.baslangic = gun(v(k, 'StartDate')) || p.baslangic;
  const cal = c(k, 'Calendars') && hep(c(k, 'Calendars'), 'Calendar').find(x => v(x, 'UID') === v(k, 'CalendarUID'));
  if (cal) {
    const g = c(cal, 'WeekDays') ? hep(c(cal, 'WeekDays'), 'WeekDay').filter(x => +v(x, 'DayType') >= 1 && +v(x, 'DayType') <= 7 && v(x, 'DayWorking') === '1').map(x => +v(x, 'DayType') - 1) : []; if (g.length) p.isGunleri = g.sort();
    const t = []; if (c(cal, 'Exceptions')) for (const x of hep(c(cal, 'Exceptions'), 'Exception')) { if (v(x, 'DayWorking') === '1' || !c(x, 'TimePeriod')) continue; const a = gun(v(c(x, 'TimePeriod'), 'FromDate')), b = gun(v(c(x, 'TimePeriod'), 'ToDate')); if (+v(x, 'Type') > 1 && +v(x, 'Occurrences') > 1) { notlar.push(`Yinelenen tatil alınmadı: ${v(x, 'Name')}`); continue; } for (let i = 0, y = a; y && y <= b && i < 60; i++, y = Motor.gunEkle(y, 1)) if (!t.some(q => q.tarih === y)) t.push({ tarih: y, ad: v(x, 'Name') }); }
    p.tatiller = t;
  }
  const uid = new Map(), ham = []; let onceki = -1, kisit = 0, yuvarla = 0, temel = {}, gorev = c(k, 'Tasks') ? hep(c(k, 'Tasks'), 'Task') : [];
  for (const e of gorev) {
    if (v(e, 'IsNull') === '1' || v(e, 'UID') === '0' || v(e, 'OutlineLevel') === '0') continue;
    const m = /^P(?:(\d+)D)?T(?:([\d.]+)H)?(?:([\d.]+)M)?(?:([\d.]+)S)?$/.exec(v(e, 'Duration')), dk = m ? (+m[1] || 0) * 1440 + (+m[2] || 0) * 60 + (+m[3] || 0) : mpd, sure = dk / mpd, oz = v(e, 'Summary') === '1';
    const t = yeniIs(v(e, 'Name'), Math.min(2000, sure > 0 ? Math.max(1, Math.round(sure)) : 0), Math.min((+v(e, 'OutlineLevel') || 1) - 1, onceki + 1)); if (!oz && Math.abs(t.sure - sure) > .01) yuvarla++;
    onceki = t.seviye; t.yuzde = Math.min(100, Math.max(0, Math.round(+v(e, 'PercentComplete') || 0))); t.not = v(e, 'Notes').slice(0, 4000); t.sorumlu = v(e, 'Contact');
    const kt = v(e, 'ConstraintType'); if (!oz) { if (['2', '4'].includes(kt)) t.enErken = gun(v(e, 'ConstraintDate')); else if (v(e, 'Manual') === '1') t.enErken = gun(v(e, 'Start')); else if (kt && kt !== '0') kisit++; }
    const b = hep(e, 'Baseline').find(x => v(x, 'Number') === '0' || !v(x, 'Number')); if (b && gun(v(b, 'Start')) && gun(v(b, 'Finish'))) temel[t.id] = { bas: gun(v(b, 'Start')), bit: gun(v(b, 'Finish')) };
    uid.set(v(e, 'UID'), t.id); p.isler.push(t); ham.push([t, e]);
  }
  if (!p.isler.length) throw new Error('Dosyada iş bulunamadı.');
  let kop = 0; for (const [t, e] of ham) for (const o of hep(e, 'PredecessorLink')) { const id = uid.get(v(o, 'PredecessorUID')); if (!id || id === t.id || t.oncul.some(q => q.id === id)) { kop++; continue; } const lf = +v(o, 'LagFormat'); t.oncul.push({ id, tip: ['FF', 'FS', 'SF', 'SS'][+(v(o, 'Type') || 1)] || 'FS', fark: [19, 20, 51, 52].includes(lf) ? 0 : Math.round((+v(o, 'LinkLag') || 0) / 10 / mpd) }); if (Motor.dongu(p.isler)) { t.oncul.pop(); kop++; } }
  if (Object.keys(temel).length) p.temel = { tarih: bugun(), bit: Object.values(temel).reduce((a, x) => x.bit > a ? x.bit : a, ''), isler: temel };
  if (kisit) notlar.push(`${kisit} işteki özel tarih kısıtı alınmadı`); if (yuvarla) notlar.push(`${yuvarla} işin süresi tam güne yuvarlandı`); if (kop) notlar.push(`${kop} bağlantı alınamadı`);
  const h = Motor.hesapla(p), fb = gun(v(k, 'FinishDate')); if (h.uyarilar.length) notlar.push('Özet işlere verilen bağlantılar hesaba katılmıyor'); if (fb && !h.hata && fb !== h.bit) notlar.push(`Bitiş dosyada ${trTarih(fb)}, burada ${trTarih(h.bit)}`);
  if (c(k, 'Resources') && hep(c(k, 'Resources'), 'Resource').some(x => v(x, 'UID') !== '0')) notlar.push('Kaynak ve atamalar alınmadı');
  return { p, notlar };
}
