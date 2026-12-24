/* Bölüm tanımları, örnek proje, saklama */
'use strict';
const BIRIMLER = ['m²', 'm³', 'm', 'kg', 'ton', 'adet', 'gün', 'ay', 'götürü'];
/* engel:true -> kayıt tamamlanmadan bağlı iş başlayamaz; tarih alanı işin başlangıcıyla karşılaştırılır */
const BOLUMLER = {
  tasarim: { ad: 'Tasarım', tek: 'Tasarım kaydı', engel: true, tarih: 'beklenen', biten: ['Onaylandı'],
    acik: 'Paftalar ve revizyonlar. İşe bağladığında, çizim yetişmiyorsa seni uyarır.',
    alanlar: [['kod', 'Pafta no'], ['ad', 'Pafta / konu', 'zorunlu'], ['disiplin', 'Disiplin', ['Mimari', 'Statik', 'Mekanik', 'Elektrik', 'Peyzaj', 'Altyapı', 'Diğer']], ['rev', 'Revizyon'], ['sorumlu', 'Sorumlu'], ['beklenen', 'Beklenen onay', 'tarih'], ['durum', 'Durum', ['Hazırlanıyor', 'Kontrolde', 'Revizyonda', 'Onaylandı']], ['not', 'Not', 'uzun']],
    liste: ['kod', 'ad', 'disiplin', 'rev', 'beklenen'] },
  malzeme: { ad: 'Malzeme Onayları', tek: 'Malzeme onayı', engel: true, tarih: 'beklenen', biten: ['Onaylandı'],
    acik: 'Onay tarihine temin süresini ekler ve malzemenin işe yetişip yetişmediğini hesaplar.',
    alanlar: [['kod', 'Onay no'], ['ad', 'Malzeme', 'zorunlu'], ['firma', 'Marka / tedarikçi'], ['sartname', 'Şartname maddesi'], ['gonderim', 'Onaya gönderim', 'tarih'], ['beklenen', 'Beklenen onay', 'tarih'], ['temin', 'Temin süresi (takvim günü)', 'sayi'], ['durum', 'Durum', ['Hazırlanıyor', 'İncelemede', 'Revize istendi', 'Reddedildi', 'Onaylandı']], ['not', 'Not', 'uzun']],
    liste: ['kod', 'ad', 'firma', 'beklenen', 'temin'] },
  izin: { ad: 'Resmî İzinler', tek: 'İzin', engel: true, tarih: 'beklenen', gecerlilik: 'gecerli', biten: ['Alındı'],
    acik: 'Ruhsat, kurum görüşü ve abonelik başvuruları. Geçerlilik süresi dolmadan 30 gün önce hatırlatır.',
    alanlar: [['ad', 'İzin / belge', 'zorunlu'], ['kurum', 'Kurum'], ['basvuru', 'Başvuru tarihi', 'tarih'], ['beklenen', 'Beklenen tarih', 'tarih'], ['evrak', 'Evrak / belge no'], ['gecerli', 'Geçerlilik bitişi', 'tarih'], ['sorumlu', 'Takip eden'], ['durum', 'Durum', ['Evrak hazırlanıyor', 'Başvuruldu', 'Eksik istendi', 'Alındı']], ['not', 'Eksikler / not', 'uzun']],
    liste: ['ad', 'kurum', 'basvuru', 'beklenen', 'gecerli'] },
  kalite: { ad: 'Kalite', tek: 'Kalite kaydı', tarih: 'termin', biten: ['Kapalı'],
    acik: 'Kontroller, deneyler ve uygunsuzluklar.',
    alanlar: [['tur', 'Tür', ['Kontrol', 'Deney', 'Uygunsuzluk']], ['ad', 'Konu', 'zorunlu'], ['yer', 'Yer / mahal'], ['duzeltme', 'Düzeltici faaliyet', 'uzun'], ['sorumlu', 'Sorumlu'], ['termin', 'Termin', 'tarih'], ['durum', 'Durum', ['Açık', 'İşlemde', 'Kapalı']]],
    liste: ['tur', 'ad', 'yer', 'sorumlu', 'termin'] },
  denetim: { ad: 'Denetim', tek: 'Denetim', tarih: 'termin', biten: ['Kapalı'],
    acik: 'İç ve dış denetimler, bulgular ve kapanış tarihleri.',
    alanlar: [['tur', 'Tür', ['İç denetim', 'İşveren', 'Yapı denetim', 'Resmî kurum', 'Belgelendirme']], ['ad', 'Denetim konusu', 'zorunlu'], ['denetleyen', 'Denetleyen'], ['tarih', 'Denetim tarihi', 'tarih'], ['bulgu', 'Bulgular', 'uzun'], ['termin', 'Kapanış termini', 'tarih'], ['durum', 'Durum', ['Planlandı', 'Bulgu açık', 'Kapalı']]],
    liste: ['tur', 'ad', 'denetleyen', 'tarih', 'termin'] },
  isg: { ad: 'İSG', tek: 'İSG kaydı', tarih: 'termin', biten: ['Kapalı'], risk: true,
    acik: 'Risk, eğitim, ramak kala ve kaza takibi. Kişilerin sağlık bilgisini ve kimlik numarasını buraya yazma. Bu bölüm yasal İSG kayıtlarının yerine geçmez.',
    alanlar: [['tur', 'Tür', ['Risk', 'Eğitim', 'Ramak kala', 'Kaza', 'Saha uygunsuzluğu']], ['ad', 'Konu', 'zorunlu'], ['olasilik', 'Olasılık (1-5)', ['', '1', '2', '3', '4', '5']], ['siddet', 'Şiddet (1-5)', ['', '1', '2', '3', '4', '5']], ['onlem', 'Önlem', 'uzun'], ['sorumlu', 'Sorumlu'], ['termin', 'Termin', 'tarih'], ['durum', 'Durum', ['Açık', 'İşlemde', 'Kapalı']]],
    liste: ['tur', 'ad', 'risk', 'sorumlu', 'termin'] },
  surdur: { ad: 'Sosyal ve Sürdürülebilirlik', tek: 'Hedef', tarih: 'termin', biten: ['Tamamlandı'], hedefli: true,
    acik: 'Bağış, sosyal sorumluluk ve çevre hedefleri. Hedef ile gerçekleşeni yan yana gösterir.',
    alanlar: [['tur', 'Tür', ['Bağış', 'Sosyal sorumluluk', 'Enerji', 'Su', 'Atık', 'Karbon', 'İstihdam']], ['ad', 'Hedef', 'zorunlu'], ['hedef', 'Hedeflenen miktar', 'sayi'], ['gercek', 'Gerçekleşen miktar', 'sayi'], ['birim', 'Birim'], ['sorumlu', 'Sorumlu'], ['termin', 'Termin', 'tarih'], ['durum', 'Durum', ['Planlandı', 'Sürüyor', 'Tamamlandı']], ['not', 'Not', 'uzun']],
    liste: ['tur', 'ad', 'ilerleme', 'sorumlu', 'termin'] }
};

const yeniId = () => 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const bugun = () => { const d = new Date(); return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())).toISOString().slice(0, 10); };

function resmiTatiller() {
  const l = [];
  for (const y of [2026, 2027, 2028]) for (const [g, ad] of [['01-01', 'Yılbaşı'], ['04-23', 'Ulusal Egemenlik ve Çocuk Bayramı'], ['05-01', 'Emek ve Dayanışma Günü'], ['05-19', 'Gençlik ve Spor Bayramı'], ['07-15', 'Demokrasi ve Millî Birlik Günü'], ['08-30', 'Zafer Bayramı'], ['10-29', 'Cumhuriyet Bayramı']]) l.push({ tarih: `${y}-${g}`, ad });
  for (const [ilk, n, ad] of [['2026-03-20', 3, 'Ramazan Bayramı'], ['2026-05-27', 4, 'Kurban Bayramı'], ['2027-03-09', 3, 'Ramazan Bayramı'], ['2027-05-16', 4, 'Kurban Bayramı'], ['2028-02-26', 3, 'Ramazan Bayramı'], ['2028-05-05', 4, 'Kurban Bayramı']])
    for (let i = 0; i < n; i++) { const t = Motor.gunEkle(ilk, i); if (!l.some(x => x.tarih === t)) l.push({ tarih: t, ad }); }
  return l.sort((a, b) => a.tarih < b.tarih ? -1 : 1);
}
function bosProje(ad) {
  const p = { id: yeniId(), ad, baslangic: bugun(), isGunleri: [1, 2, 3, 4, 5], tatiller: resmiTatiller(), isler: [], kalemler: [], hakedisler: [], temel: null };
  for (const b in BOLUMLER) p[b] = [];
  return p;
}
const yeniIs = (ad, sure, seviye) => ({ id: yeniId(), ad: ad || '', sure: sure == null ? 1 : sure, seviye: seviye || 0, oncul: [], yuzde: 0, enErken: '', sorumlu: '', not: '', kapali: false });

function ornekProje() {
  const p = bosProje('Örnek: Ofis Katı Yenileme'), G = n => Motor.gunEkle(bugun(), n);
  p.baslangic = G(-28);
  const k = {};
  const ekle = (a, ad, sure, sev, onc, yuzde) => { const t = yeniIs(ad, sure, sev); t.yuzde = yuzde || 0; t.oncul = (onc || []).map(o => { const [x, tip, f] = o.split(' '); return { id: k[x], tip: tip || 'FS', fark: +(f || 0) }; }); k[a] = t.id; p.isler.push(t); };
  ekle('H', 'Hazırlık', 1, 0);
  ekle('h1', 'Rölöve ve yerinde tespit', 4, 1, [], 100);
  ekle('h2', 'Uygulama projeleri', 10, 1, ['h1'], 90);
  ekle('h3', 'Tadilat izin başvurusu', 8, 1, ['h2 SS 4'], 60);
  ekle('h4', 'İşe başlama', 0, 1, ['h2', 'h3']);
  ekle('Y', 'Yapım', 1, 0);
  ekle('y1', 'Söküm ve moloz', 4, 1, ['h4']);
  ekle('y2', 'Bölme duvarlar', 6, 1, ['y1']);
  ekle('y3', 'Elektrik tesisatı', 8, 1, ['y2 SS 2']);
  ekle('y4', 'Mekanik tesisat', 7, 1, ['y2 SS 2']);
  ekle('y5', 'Asma tavan', 5, 1, ['y3', 'y4']);
  ekle('y6', 'Zemin kaplama', 5, 1, ['y5']);
  ekle('y7', 'Boya', 4, 1, ['y5 FS 1']);
  ekle('T', 'Teslim', 1, 0);
  ekle('t1', 'Eksik ve kusur giderme', 3, 1, ['y6', 'y7']);
  ekle('t2', 'Geçici kabul', 0, 1, ['t1']);
  const kay = (b, isKey, o) => p[b].push(Object.assign({ id: yeniId(), isId: k[isKey] || '' }, o));
  kay('tasarim', 'y2', { kod: 'M-101', ad: 'Kat planı', disiplin: 'Mimari', rev: 'R2', beklenen: G(-6), durum: 'Onaylandı' });
  kay('tasarim', 'y3', { kod: 'E-201', ad: 'Aydınlatma planı', disiplin: 'Elektrik', rev: 'R0', beklenen: G(5), durum: 'Kontrolde' });
  kay('malzeme', 'y6', { kod: 'MO-03', ad: 'Karo halı', gonderim: G(-3), beklenen: G(7), temin: 40, durum: 'İncelemede' });
  kay('malzeme', 'y5', { kod: 'MO-02', ad: 'Taşyünü tavan paneli', gonderim: G(-10), beklenen: G(2), temin: 10, durum: 'İncelemede' });
  kay('izin', 'y1', { ad: 'Tadilat izni', kurum: 'Belediye', basvuru: G(-12), beklenen: G(6), durum: 'Başvuruldu' });
  kay('kalite', 'y2', { tur: 'Kontrol', ad: 'Duvar aplikasyon kontrolü', termin: G(14), durum: 'Açık' });
  kay('denetim', '', { tur: 'İşveren', ad: 'Aylık ilerleme denetimi', tarih: G(10), termin: G(20), durum: 'Planlandı' });
  kay('isg', 'y1', { tur: 'Risk', ad: 'Sökümde düşen parça', olasilik: '3', siddet: '4', onlem: 'Alan çevrilecek, baret zorunlu', termin: G(3), durum: 'Açık' });
  kay('surdur', '', { tur: 'Atık', ad: 'Geri kazanıma giden moloz', hedef: 12, gercek: 3, birim: 'ton', termin: G(45), durum: 'Sürüyor' });
  kay('surdur', '', { tur: 'Bağış', ad: 'Sökülen mobilyaların okula bağışı', hedef: 25, gercek: 0, birim: 'adet', termin: G(30), durum: 'Planlandı' });
  /* Tutarlar uydurmadır, piyasa fiyatı değildir */
  const kalem = (kod, ad, birim, miktar, maliyet, satis, gercek, i) => { const x = { id: yeniId(), kod, ad, birim, miktar, maliyet, satis, gercek, isId: k[i] }; p.kalemler.push(x); return x.id; };
  const a = kalem('01', 'Projelendirme', 'götürü', 1, 80000, 100000, 70000, 'h2');
  kalem('02', 'Söküm ve moloz nakli', 'm²', 400, 200, 260, 0, 'y1');
  kalem('03', 'Bölme duvar', 'm²', 320, 900, 1100, 0, 'y2');
  kalem('04', 'Asma tavan', 'm²', 400, 700, 850, 0, 'y5');
  kalem('05', 'Karo halı', 'm²', 380, 800, 1000, 0, 'y6');
  p.hakedisler.push({ id: yeniId(), tarih: G(-2), durum: 'Taslak', miktar: { [a]: 0.9 }, kdv: 20, tevkifat: 0, teminat: 0, avans: 0, stopaj: 0, diger: 0 });
  return p;
}

/* Dışarıdan gelen yedeği beklenen kalıba sokar; bozuksa hata verir */
function duzenle(p) {
  if (!p || typeof p !== 'object' || !Array.isArray(p.isler)) throw new Error('Bu dosya bir Şakül yedeği değil.');
  const idOk = x => typeof x === 'string' && /^k[a-z0-9]{3,40}$/.test(x);
  const sayi = (x, a, b) => { x = Number(x); return isFinite(x) ? Math.min(b, Math.max(a, x)) : 0; };
  const tar = x => Motor.tarihMi(x) ? x : '', yazi = x => x == null ? '' : String(x).slice(0, 4000);
  const n = bosProje(yazi(p.ad) || 'Adsız proje');
  if (idOk(p.id)) n.id = p.id;
  n.baslangic = tar(p.baslangic) || n.baslangic;
  const g = (Array.isArray(p.isGunleri) ? p.isGunleri : []).filter(x => Number.isInteger(x) && x >= 0 && x < 7); if (g.length) n.isGunleri = g;
  if (Array.isArray(p.tatiller)) n.tatiller = p.tatiller.filter(t => t && tar(t.tarih)).map(t => ({ tarih: t.tarih, ad: yazi(t.ad) }));
  const gor = new Set(), al = l => (Array.isArray(l) ? l : []).filter(x => x && idOk(x.id) && !gor.has(x.id) && gor.add(x.id));
  let onceki = -1;
  n.isler = al(p.isler).map(t => { const s = Math.min(Math.round(sayi(t.seviye, 0, 20)), onceki + 1); onceki = s; return { id: t.id, ad: yazi(t.ad), sure: Math.round(sayi(t.sure, 0, 2000)), seviye: s, yuzde: Math.round(sayi(t.yuzde, 0, 100)), enErken: tar(t.enErken), sorumlu: yazi(t.sorumlu), not: yazi(t.not), kapali: !!t.kapali, oncul: (Array.isArray(t.oncul) ? t.oncul : []).filter(o => o && idOk(o.id)).map(o => ({ id: o.id, tip: ['FS', 'SS', 'FF', 'SF'].includes(o.tip) ? o.tip : 'FS', fark: Math.round(sayi(o.fark, -999, 9999)) })) }; });
  const var_ = new Set(n.isler.map(t => t.id)), bagla = x => var_.has(x) ? x : '';
  n.isler.forEach(t => { t.oncul = t.oncul.filter(o => var_.has(o.id) && o.id !== t.id); });
  if (Motor.dongu(n.isler)) throw new Error('Yedekteki iş bağlantıları döngü içeriyor.');
  n.kalemler = al(p.kalemler).map(k => ({ id: k.id, kod: yazi(k.kod), ad: yazi(k.ad), birim: yazi(k.birim), miktar: sayi(k.miktar, 0, 1e12), maliyet: sayi(k.maliyet, 0, 1e12), satis: sayi(k.satis, 0, 1e12), gercek: sayi(k.gercek, 0, 1e13), isId: bagla(k.isId) }));
  n.hakedisler = al(p.hakedisler).map(h => { const m = {}; for (const k of n.kalemler) if (h.miktar && h.miktar[k.id]) m[k.id] = sayi(h.miktar[k.id], 0, 1e12); const o = { id: h.id, tarih: tar(h.tarih) || bugun(), durum: ['Taslak', 'Sunuldu', 'Onaylandı'].includes(h.durum) ? h.durum : 'Taslak', miktar: m, diger: sayi(h.diger, 0, 1e13) }; for (const x of ['kdv', 'tevkifat', 'teminat', 'avans', 'stopaj']) o[x] = sayi(h[x], 0, 100); return o; });
  for (const b in BOLUMLER) n[b] = al(p[b]).map(r => { const o = { id: r.id, isId: bagla(r.isId) }; for (const [ad, , tip] of BOLUMLER[b].alanlar) { const v = r[ad]; o[ad] = tip === 'tarih' ? tar(v) : tip === 'sayi' ? (v === '' || v == null ? '' : sayi(v, 0, 1e12)) : Array.isArray(tip) ? (tip.includes(String(v)) ? String(v) : tip[0]) : yazi(v); } return o; });
  if (p.temel && p.temel.isler) { n.temel = { tarih: tar(p.temel.tarih), bit: tar(p.temel.bit), isler: {} }; for (const t of n.isler) { const x = p.temel.isler[t.id]; if (x && tar(x.bas) && tar(x.bit)) n.temel.isler[t.id] = { bas: x.bas, bit: x.bit }; } if (!n.temel.bit) n.temel = null; }
  return n;
}

/* Çakışmalar: bağlı kayıt, işin başlangıcına yetişiyor mu? */
function uyarilariBul(p, h) {
  const u = [], bg = bugun();
  for (const b in BOLUMLER) {
    const B = BOLUMLER[b];
    for (const r of p[b]) {
      const bitti = B.biten.includes(r.durum), i = p.isler.findIndex(t => t.id === r.isId), s = i >= 0 && h.son[r.isId];
      if (B.gecerlilik && bitti && r[B.gecerlilik]) { const f = Motor.gunFark(bg, r[B.gecerlilik]); if (f <= 30) u.push({ b, id: r.id, on: f < 0 ? 0 : 1, metin: f < 0 ? 'Geçerlilik süresi doldu' : `Geçerlilik bitimine ${f} gün kaldı` }); }
      if (bitti) continue;
      if (B.engel && s && s.yuzde < 100) {
        if (!r[B.tarih]) { if (Motor.gunFark(bg, s.bas) <= 30) u.push({ b, id: r.id, on: 1, metin: `Beklenen tarih yok, bağlı iş ${trTarih(s.bas)} başlıyor` }); continue; }
        /* tarihi geçmiş ama hâlâ açık kayıt en erken bugün sonuçlanabilir */
        const taban = r[B.tarih] < bg ? bg : r[B.tarih];
        const hazir = Motor.gunEkle(taban, Number(r.temin) || 0), f = Motor.gunFark(s.bas, hazir);
        if (f > 0) { u.push({ b, id: r.id, on: 0, gun: f, metin: `“${p.isler[i].ad}” işine ${f} gün geç kalıyor (hazır: ${trTarih(hazir)}, iş: ${trTarih(s.bas)})` }); continue; }
      }
      if (!bitti && r[B.tarih] && r[B.tarih] < bg) u.push({ b, id: r.id, on: 1, metin: `Tarihi ${Motor.gunFark(r[B.tarih], bg)} gün geçti` });
    }
  }
  return u.sort((x, y) => x.on - y.on || (y.gun || 0) - (x.gun || 0));
}
const AYLAR = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
const trTarih = s => s ? `${+s.slice(8)} ${AYLAR[+s.slice(5, 7) - 1]} ${s.slice(0, 4)}` : '';
