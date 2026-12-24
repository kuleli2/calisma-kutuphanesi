/* Bölüm tanımları, örnek proje, saklama */
'use strict';
/* ---------- sayı yazımı ---------- */
const sf = (x, k = 2) => Number(x || 0).toLocaleString('tr-TR', { maximumFractionDigits: k });
const para = x => Number(x || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ₺';
const BIRIMLER = ['m²', 'm³', 'm', 'kg', 'ton', 'adet', 'gün', 'ay', 'götürü'];
/* engel:true -> kayıt tamamlanmadan bağlı iş başlayamaz; tarih alanı işin başlangıcıyla karşılaştırılır */
const BOLUMLER = {
  tasarim: { ad: 'Tasarım', tek: 'Tasarım işi', gorevli: true, biten: ['Onaylandı'],
    acik: 'Buradaki her satır iş programında bir çubuktur. Çizim gecikirse onu bekleyen işler de kayar. Taslak süreleri tahmindir, kendine göre düzelt.',
    alanlar: [['kod', 'Pafta no'], ['ad', 'Pafta / konu', 'zorunlu'], ['disiplin', 'Disiplin', ['Mimari', 'Statik', 'Mekanik', 'Elektrik', 'Peyzaj', 'Altyapı', 'Medikal', 'Diğer']], ['rev', 'Revizyon'], ['sorumlu', 'Sorumlu'], ['durum', 'Durum', ['Başlamadı', 'Hazırlanıyor', 'Kontrolde', 'Revizyonda', 'Onaylandı']], ['not', 'Not', 'uzun']],
    liste: ['kod', 'ad', 'disiplin', 'rev', 'bas', 'bit', 'bolluk'] },
  malzeme: { ad: 'Malzeme Onayları', tek: 'Malzeme onayı', engel: true, tarih: 'beklenen', biten: ['Onaylandı'],
    acik: 'Onay tarihine temin süresini ekler ve malzemenin işe yetişip yetişmediğini hesaplar.',
    alanlar: [['kod', 'Onay no'], ['ad', 'Malzeme', 'zorunlu'], ['firma', 'Marka / tedarikçi'], ['sartname', 'Şartname maddesi'], ['gonderim', 'Onaya gönderim', 'tarih'], ['beklenen', 'Beklenen onay', 'tarih'], ['temin', 'Temin süresi (takvim günü)', 'sayi'], ['durum', 'Durum', ['Hazırlanıyor', 'İncelemede', 'Revize istendi', 'Reddedildi', 'Onaylandı']], ['not', 'Not', 'uzun']],
    liste: ['kod', 'ad', 'firma', 'beklenen', 'temin'] },
  izin: { ad: 'Resmî İzinler', tek: 'İzin', gorevli: true, gecerlilik: 'gecerli', gecerliDurum: 'Alındı', biten: ['Alındı'],
    acik: 'Taslak liste başlangıç içindir, tam veya resmî liste değildir: hangi iznin gerektiğini ilgili idareden teyit et. Süreler tahmindir. Her satır iş programında bir çubuktur.',
    alanlar: [['ad', 'İzin / belge', 'zorunlu'], ['kurum', 'Kurum'], ['evrak', 'Evrak / belge no'], ['gecerli', 'Geçerlilik bitişi', 'tarih'], ['sorumlu', 'Takip eden'], ['durum', 'Durum', ['Başlamadı', 'Evrak hazırlanıyor', 'Başvuruldu', 'Eksik istendi', 'Alındı']], ['not', 'Eksikler / not', 'uzun']],
    liste: ['ad', 'kurum', 'bas', 'bit', 'bolluk', 'gecerli'] },
  kalite: { ad: 'Kalite', hazir: true, tek: 'Kalite kaydı', tarih: 'termin', biten: ['Kapalı'],
    acik: 'Kontroller, deneyler ve uygunsuzluklar.',
    alanlar: [['tur', 'Tür', ['Kontrol', 'Deney', 'Uygunsuzluk']], ['ad', 'Konu', 'zorunlu'], ['yer', 'Yer / mahal'], ['duzeltme', 'Düzeltici faaliyet', 'uzun'], ['sorumlu', 'Sorumlu'], ['termin', 'Termin', 'tarih'], ['durum', 'Durum', ['Açık', 'İşlemde', 'Kapalı']]],
    liste: ['tur', 'ad', 'yer', 'sorumlu', 'termin'] },
  denetim: { ad: 'Denetim', tek: 'Denetim', tarih: 'termin', biten: ['Kapalı'],
    acik: 'İç ve dış denetimler, bulgular ve kapanış tarihleri.',
    alanlar: [['tur', 'Tür', ['İç denetim', 'İşveren', 'Yapı denetim', 'Resmî kurum', 'Belgelendirme']], ['ad', 'Denetim konusu', 'zorunlu'], ['denetleyen', 'Denetleyen'], ['tarih', 'Denetim tarihi', 'tarih'], ['bulgu', 'Bulgular', 'uzun'], ['termin', 'Kapanış termini', 'tarih'], ['durum', 'Durum', ['Planlandı', 'Bulgu açık', 'Kapalı']]],
    liste: ['tur', 'ad', 'denetleyen', 'tarih', 'termin'] },
  isg: { ad: 'İSG', hazir: true, tek: 'İSG kaydı', tarih: 'termin', biten: ['Kapalı'], risk: true,
    acik: 'Risk, eğitim, ramak kala ve kaza takibi. Kişilerin sağlık bilgisini ve kimlik numarasını buraya yazma. Bu bölüm yasal İSG kayıtlarının yerine geçmez.',
    alanlar: [['tur', 'Tür', ['Risk', 'Eğitim', 'Ramak kala', 'Kaza', 'Saha uygunsuzluğu']], ['ad', 'Konu', 'zorunlu'], ['olasilik', 'Olasılık (1-5)', ['', '1', '2', '3', '4', '5']], ['siddet', 'Şiddet (1-5)', ['', '1', '2', '3', '4', '5']], ['onlem', 'Önlem', 'uzun'], ['sorumlu', 'Sorumlu'], ['termin', 'Termin', 'tarih'], ['durum', 'Durum', ['Açık', 'İşlemde', 'Kapalı']]],
    liste: ['tur', 'ad', 'risk', 'sorumlu', 'termin'] },
  teminat: { ad: 'Teminat ve Sigorta', tek: 'Teminat / poliçe', tarih: 'talep', gecerlilik: 'bitis', gecerliDurum: 'Geçerli', biten: ['Geçerli', 'İade edildi', 'Süresi bitti'], hazir: true,
    acik: 'Teminat mektupları ve poliçeler. Süresi dolmadan 30 gün önce Pano uyarır.',
    alanlar: [['tur', 'Tür', ['Kesin teminat', 'Geçici teminat', 'Avans teminatı', 'Ek teminat', 'Sigorta']], ['ad', 'Ad', 'zorunlu'], ['no', 'Mektup / poliçe no'], ['kurum', 'Banka / sigorta şirketi'], ['tutar', 'Tutar (₺)', 'para'], ['talep', 'Teslim edilmesi gereken tarih', 'tarih'], ['bas', 'Başlangıç', 'tarih'], ['bitis', 'Geçerlilik bitişi', 'tarih'], ['durum', 'Durum', ['Alınacak', 'Bankada / şirkette', 'Geçerli', 'İade edildi', 'Süresi bitti']], ['not', 'Not', 'uzun']],
    liste: ['tur', 'ad', 'kurum', 'tutar', 'bitis'], topla: 'tutar' },
  surec: { ad: 'Süre Uzatımı ve Talepler', tek: 'Talep', tarih: 'termin', biten: ['Kabul edildi', 'Reddedildi'],
    acik: 'Süre uzatımı, ek ödeme ve bildirimler. Kabul edilen gün sayısı sözleşme bitişine eklenir. Genel Şartname’ye tabi işte mücbir sebep, olayı izleyen 20 gün içinde yazıyla bildirilir (YİGŞ md. 29).',
    alanlar: [['no', 'Talep no'], ['tur', 'Tür', ['Süre uzatımı', 'Ek ödeme', 'Bildirim', 'İtiraz']], ['ad', 'Konu', 'zorunlu'], ['neden', 'Neden', ['İdare / işveren kaynaklı', 'Mücbir sebep', 'İş artışı', 'Diğer']], ['olay', 'Olay tarihi', 'tarih'], ['bildirim', 'Yazılı bildirim tarihi', 'tarih'], ['istenen', 'İstenen gün', 'sayi'], ['verilen', 'Verilen gün', 'sayi'], ['tutar', 'İstenen tutar (₺)', 'para'], ['termin', 'Cevap beklenen tarih', 'tarih'], ['durum', 'Durum', ['Hazırlanıyor', 'Bildirildi', 'İnceleniyor', 'Kabul edildi', 'Reddedildi']], ['not', 'Gerekçe ve belgeler', 'uzun']],
    liste: ['no', 'tur', 'ad', 'neden', 'olay', 'istenen', 'verilen'] },
  yazisma: { ad: 'Yazışmalar', tek: 'Evrak', tarih: 'termin', biten: ['Cevaplandı', 'Bilgi için'],
    acik: 'Gelen ve giden evrak defteri. Cevap bekleyen yazının tarihi geçince Pano uyarır.',
    alanlar: [['yon', 'Yön', ['Gelen', 'Giden']], ['no', 'Evrak no'], ['ad', 'Konu', 'zorunlu'], ['kurum', 'Kimden / kime'], ['tarih', 'Evrak tarihi', 'tarih'], ['ilgi', 'İlgi yazı no'], ['termin', 'Cevap için son tarih', 'tarih'], ['sorumlu', 'Sorumlu'], ['durum', 'Durum', ['Cevap bekliyor', 'Cevaplandı', 'Bilgi için']], ['not', 'Özet / dosya yeri', 'uzun']],
    liste: ['yon', 'no', 'ad', 'kurum', 'tarih', 'termin'] },
  rfi: { ad: 'Bilgi Talepleri', tek: 'Bilgi talebi', tarih: 'beklenen', engel: true, biten: ['Cevaplandı', 'İptal'],
    acik: 'Projedeki belirsizlik için tasarımcıya veya işverene sorulan sorular (RFI). İşe bağlarsan cevabın yetişip yetişmediğini hesaplar.',
    alanlar: [['no', 'Talep no'], ['ad', 'Konu', 'zorunlu'], ['pafta', 'İlgili pafta / mahal'], ['kime', 'Kime'], ['soru', 'Soru', 'uzun'], ['gonderim', 'Gönderim', 'tarih'], ['beklenen', 'Beklenen cevap', 'tarih'], ['cevap', 'Cevap', 'uzun'], ['durum', 'Durum', ['Hazırlanıyor', 'Gönderildi', 'Cevaplandı', 'İptal']]],
    liste: ['no', 'ad', 'pafta', 'kime', 'gonderim', 'beklenen'] },
  toplanti: { ad: 'Toplantı Kararları', tek: 'Karar', tarih: 'termin', biten: ['Yapıldı', 'İptal'],
    acik: 'Her kararı ayrı satır gir: kim, ne zamana kadar yapacak.',
    alanlar: [['tarih', 'Toplantı tarihi', 'tarih'], ['toplanti', 'Toplantı'], ['ad', 'Karar', 'zorunlu'], ['sorumlu', 'Sorumlu'], ['termin', 'Son tarih', 'tarih'], ['durum', 'Durum', ['Açık', 'Sürüyor', 'Yapıldı', 'İptal']], ['not', 'Katılanlar / not', 'uzun']],
    liste: ['tarih', 'toplanti', 'ad', 'sorumlu', 'termin'] },
  degisiklik: { ad: 'Değişiklik ve Ek İşler', tek: 'Değişiklik', tarih: 'termin', biten: ['Onaylandı', 'Reddedildi'],
    acik: 'Sözleşme dışı veya değişen her iş. Yazılı onay almadan yapılan ek işin bedelini almak zorlaşır. Onaylananı Maliyet Kalemleri’ne ayrıca ekle.',
    alanlar: [['no', 'Değişiklik no'], ['tur', 'Tür', ['Yeni iş', 'İş artışı', 'İş eksilişi', 'Proje revizyonu']], ['ad', 'Konu', 'zorunlu'], ['kaynak', 'Talep eden'], ['tarih', 'Talep tarihi', 'tarih'], ['tutar', 'Tutar etkisi (₺)', 'para'], ['gun', 'Süre etkisi (gün)', 'sayi'], ['dayanak', 'Yazılı dayanak'], ['termin', 'Onay beklenen tarih', 'tarih'], ['durum', 'Durum', ['Hazırlanıyor', 'Sunuldu', 'Görüşülüyor', 'Onaylandı', 'Reddedildi']], ['not', 'Not', 'uzun']],
    liste: ['no', 'tur', 'ad', 'dayanak', 'tutar', 'gun', 'termin'] },
  satinalma: { ad: 'Satın Alma', tek: 'Satın alma', tarih: 'teslim', engel: true, biten: ['Teslim alındı', 'İptal'],
    acik: 'Talep, üç teklif, sipariş ve teslim. İşe bağlarsan teslimin yetişip yetişmediğini, kaleme bağlarsan gideri izler.',
    alanlar: [['no', 'Sipariş no'], ['ad', 'Malzeme veya hizmet', 'zorunlu'], ['miktar', 'Miktar', 'sayi'], ['birim', 'Birim'], ['f1', '1. teklif: firma'], ['t1', '1. teklif: tutar (₺)', 'para'], ['f2', '2. teklif: firma'], ['t2', '2. teklif: tutar (₺)', 'para'], ['f3', '3. teklif: firma'], ['t3', '3. teklif: tutar (₺)', 'para'], ['firma', 'Seçilen firma'], ['tutar', 'Tutar (KDV hariç)', 'para'], ['siparis', 'Sipariş tarihi', 'tarih'], ['teslim', 'Sahaya teslim', 'tarih'], ['kalemId', 'Maliyet kalemi', 'kalem'], ['durum', 'Durum', ['Talep', 'Teklif toplanıyor', 'Sipariş verildi', 'Kısmi teslim', 'Teslim alındı', 'İptal']], ['not', 'Ödeme şartı / not', 'uzun']],
    liste: ['no', 'ad', 'miktar', 'teklif', 'firma', 'tutar', 'teslim'], topla: 'tutar' },
  eksik: { ad: 'Eksik ve Kusurlar', tek: 'Eksik / kusur', tarih: 'termin', biten: ['Kontrol edildi'],
    acik: 'Kabul öncesi ve sonrası mahal mahal eksik listesi.',
    alanlar: [['yer', 'Blok / kat / mahal'], ['ad', 'Eksik veya kusur', 'zorunlu'], ['disiplin', 'Disiplin', ['Mimari', 'Statik', 'Mekanik', 'Elektrik', 'Peyzaj', 'Altyapı', 'Medikal', 'Diğer']], ['sorumlu', 'Giderecek firma'], ['tespit', 'Tespit tarihi', 'tarih'], ['termin', 'Son tarih', 'tarih'], ['durum', 'Durum', ['Açık', 'Giderildi', 'Kontrol edildi']], ['not', 'Not', 'uzun']],
    liste: ['yer', 'ad', 'disiplin', 'sorumlu', 'termin'] },
  teslim: { ad: 'Teslim Dosyası', tek: 'Belge', tarih: 'termin', biten: ['Teslim edildi', 'Gerekmiyor'], hazir: true,
    acik: 'İşverene bırakılacak proje, kılavuz, garanti ve belgeler. Son aya bırakma, imalat bittikçe topla.',
    alanlar: [['tur', 'Tür', ['Proje', 'Resmî belge', 'Test', 'Kılavuz', 'Garanti', 'Eğitim', 'Malzeme', 'Mali']], ['ad', 'Belge', 'zorunlu'], ['sorumlu', 'Hazırlayan'], ['termin', 'Son tarih', 'tarih'], ['durum', 'Durum', ['Eksik', 'Hazırlanıyor', 'Kontrolde', 'Teslim edildi', 'Gerekmiyor']], ['not', 'Dosya yeri / not', 'uzun']],
    liste: ['tur', 'ad', 'sorumlu', 'termin'] },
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
  const p = { id: yeniId(), ad, tip: '', nitelik: 'yeni', model: 'ozel', gruplar: {}, baslangic: bugun(), isGunleri: [1, 2, 3, 4, 5], tatiller: resmiTatiller(), isler: [], kalemler: [], hakedisler: [], temel: null, ayak: bosAyak(), ...bosOfis() };
  for (const b in BOLUMLER) p[b] = [];
  return p;
}
const yeniIs = (ad, sure, seviye) => ({ id: yeniId(), ad: ad || '', sure: sure == null ? 1 : sure, seviye: seviye || 0, oncul: [], yuzde: 0, enErken: '', sorumlu: '', not: '', kapali: false, kayit: '', kisi: 0 });

/* ---------- tasarım ve izin satırları: kayıt (P.tasarim / P.izin) + programdaki işi (r.gorev) tek şeydir ---------- */
const GOREVLI = ['tasarim', 'izin'];
const GRUPAD = { tasarim: 'Tasarım', izin: 'Resmî İzinler' };
function grupSonu(p, b) {
  let i = p.isler.findIndex(t => t.id === p.gruplar[b]);
  if (i < 0) {
    const g = yeniIs(GRUPAD[b], 1, 0), t = b === 'izin' ? p.isler.findIndex(x => x.id === p.gruplar.tasarim) : -1;
    i = t < 0 ? 0 : Motor.altlar(p.isler, t); p.isler.splice(i, 0, g); p.gruplar[b] = g.id;
  }
  return [Motor.altlar(p.isler, i), p.isler[i].seviye + 1];
}
function gorevEkle(p, b, alanlar, sure, oncul, enErken) {
  const B = BOLUMLER[b], r = { id: yeniId(), isId: '' }; for (const [a, , t] of B.alanlar) r[a] = Array.isArray(t) ? t[0] : '';
  Object.assign(r, alanlar);
  const [i, sev] = grupSonu(p, b), t = yeniIs(r.ad, sure, sev); t.kayit = b; t.oncul = oncul || []; t.enErken = enErken || '';
  if (B.biten.includes(r.durum)) t.yuzde = 100;
  r.gorev = t.id; p.isler.splice(i, 0, t); p[b].push(r); return r;
}
/* Tasarım/izin satırı silinince zincir kopmasın: onu bekleyenler, onun beklediklerini bekler */
function isleriKaldir(p, ids) {
  const g = new Set(ids);
  for (const id of g) { const t = p.isler.find(x => x.id === id); if (!t || !t.kayit) continue;
    for (const a of p.isler) { const o = a.oncul.find(x => x.id === id); if (!o || a.id === id) continue; for (const k of t.oncul) if (k.id !== a.id && !a.oncul.some(x => x.id === k.id)) a.oncul.push(Object.assign({}, k)); a.oncul = a.oncul.filter(x => x.id !== id); } }
  p.isler = p.isler.filter(t => !g.has(t.id));
  p.isler.forEach(t => { t.oncul = t.oncul.filter(o => !g.has(o.id)); });
  for (const b of GOREVLI) p[b] = p[b].filter(r => !g.has(r.gorev));
  for (const b of [...Object.keys(BOLUMLER), 'kalemler']) p[b].forEach(r => { if (g.has(r.isId)) r.isId = ''; });
  esle(p);
}
/* Her değişiklikten sonra: adlar aynı kalsın, boşalan grup başlığı kalksın */
function esle(p) {
  for (const b of GOREVLI) {
    for (const r of p[b]) { const t = p.isler.find(x => x.id === r.gorev); if (t) r.ad = t.ad; }
    const i = p.isler.findIndex(t => t.id === p.gruplar[b]);
    if (i >= 0 && !Motor.ozetMi(p.isler, i) && !p.isler[i].kayit) { const id = p.isler[i].id; p.isler.splice(i, 1); p.isler.forEach(t => { t.oncul = t.oncul.filter(o => o.id !== id); }); delete p.gruplar[b]; }
    else if (i < 0) delete p.gruplar[b];
  }
}
/* Projenin grup, nitelik ve modeline göre ekler. sec: yalnızca bu anahtarlar. Aynı adlı kayıt varsa yeniden eklemez, bağlantıda onu kullanır. */
function taslakUygula(p, sec) {
  const T = taslakUret(p.tip, p.nitelik, p.model), k = {}, yeni = [], ilk = !sec && !p.isler.length;
  for (const b of GOREVLI) for (const [a, ad, kim, gun, onc, not] of T[b]) {
    const v = p[b].find(r => r.ad === ad); if (v) { k[a] = v.gorev; continue; }
    if (sec && !sec.includes(a)) continue;
    const r = gorevEkle(p, b, Object.assign({ ad, not }, b === 'tasarim' ? { disiplin: kim } : { kurum: kim }), gun); k[a] = r.gorev; yeni.push([r.gorev, onc]);
  }
  if (ilk) {
    const g = yeniIs('Yapım', 1, 0), b = yeniIs('İşe başlama', 0, 1), y = yeniIs('Yapım işleri (kendi işlerine böl)', T.yapim, 1), t = yeniIs('Yapım tamamlandı', 0, 1);
    p.isler.push(g, b, y, t); k.BASLA = b.id; k.YAPIM = t.id; k.YAPIMISI = y.id;
    yeni.push([b.id, T.basla], [y.id, 'BASLA'], [t.id, 'YAPIMISI']);
  }
  for (const [id, onc] of yeni) { const t = p.isler.find(x => x.id === id);
    for (const o of onc.split(' ').filter(Boolean)) { const [a, tp, f] = o.split(':'), h = a === 'YAPIM' && tp === 'SS' ? k.YAPIMISI : k[a]; if (!h) continue; t.oncul.push({ id: h, tip: tp || 'FS', fark: +(f || 0) }); if (Motor.dongu(p.isler)) t.oncul.pop(); } }
  esle(p); return k;
}

function ornekProje() {
  const p = bosProje('Örnek: Ofis Katı Yenileme'), G = n => Motor.gunEkle(bugun(), n);
  p.baslangic = G(-28);
  p.tip = 'idari'; p.nitelik = 'basit';
  const k = taslakUygula(p, TASLAK.icmekan.tasarim.concat(TASLAK.icmekan.izin).map(x => x[0]));
  const ekle = (a, ad, sure, sev, onc) => { const t = yeniIs(ad, sure, sev); t.oncul = (onc || []).map(o => { const [x, tip, f] = o.split(' '); return { id: k[x], tip: tip || 'FS', fark: +(f || 0) }; }); k[a] = t.id; p.isler.push(t); };
  const dur = (a, durum, yuzde, kod) => { for (const b of GOREVLI) { const r = p[b].find(x => x.gorev === k[a]); if (r) { r.durum = durum; if (kod) r.kod = kod; p.isler.find(t => t.id === r.gorev).yuzde = yuzde; } } };
  dur('t1', 'Onaylandı', 100, 'M-001'); dur('t2', 'Onaylandı', 100, 'M-010'); dur('t3', 'Hazırlanıyor', 80, 'M-101'); dur('t4', 'Kontrolde', 70, 'MK-01'); dur('t5', 'Hazırlanıyor', 50, 'E-201');
  dur('i1', 'Alındı', 100); dur('i2', 'Başvuruldu', 50); dur('i3', 'Evrak hazırlanıyor', 20);
  ekle('Y', 'Yapım', 1, 0);
  ekle('y0', 'İşe başlama', 0, 1, TASLAK.icmekan.basla.split(' '));
  ekle('y1', 'Söküm ve moloz', 4, 1, ['y0']);
  ekle('y2', 'Bölme duvarlar', 6, 1, ['y1']);
  ekle('y3', 'Elektrik tesisatı', 8, 1, ['y2 SS 2']);
  ekle('y4', 'Mekanik tesisat', 7, 1, ['y2 SS 2']);
  ekle('y5', 'Asma tavan', 5, 1, ['y3', 'y4']);
  ekle('y6', 'Zemin kaplama', 5, 1, ['y5', 't7']);
  ekle('y7', 'Boya', 4, 1, ['y5 FS 1']);
  ekle('T', 'Teslim', 1, 0);
  ekle('z1', 'Eksik ve kusur giderme', 3, 1, ['y6', 'y7']);
  ekle('z2', 'Geçici kabul', 0, 1, ['z1']);
  p.isler.find(t => t.id === k.i5).oncul = [{ id: k.z2, tip: 'FS', fark: 0 }];
  const kay = (b, isKey, o) => p[b].push(Object.assign({ id: yeniId(), isId: k[isKey] || '' }, o));
  kay('malzeme', 'y6', { kod: 'MO-03', ad: 'Karo halı', gonderim: G(-3), beklenen: G(7), temin: 40, durum: 'İncelemede' });
  kay('malzeme', 'y5', { kod: 'MO-02', ad: 'Taşyünü tavan paneli', gonderim: G(-10), beklenen: G(2), temin: 10, durum: 'İncelemede' });
  kay('kalite', 'y2', { tur: 'Kontrol', ad: 'Duvar aplikasyon kontrolü', termin: G(14), durum: 'Açık' });
  kay('denetim', '', { tur: 'İşveren', ad: 'Aylık ilerleme denetimi', tarih: G(10), termin: G(20), durum: 'Planlandı' });
  kay('isg', 'y1', { tur: 'Risk', ad: 'Sökümde düşen parça', olasilik: '3', siddet: '4', onlem: 'Alan çevrilecek, baret zorunlu', termin: G(3), durum: 'Açık' });
  ornekOfis(p, k, G);
  kay('surdur', '', { tur: 'Atık', ad: 'Geri kazanıma giden moloz', hedef: 12, gercek: 3, birim: 'ton', termin: G(45), durum: 'Sürüyor' });
  kay('surdur', '', { tur: 'Bağış', ad: 'Sökülen mobilyaların okula bağışı', hedef: 25, gercek: 0, birim: 'adet', termin: G(30), durum: 'Planlandı' });
  /* Tutarlar uydurmadır, piyasa fiyatı değildir */
  const kalem = (kod, ad, birim, miktar, maliyet, satis, gercek, i) => { const x = { id: yeniId(), kod, ad, birim, miktar, maliyet, satis, gercek, isId: k[i] }; p.kalemler.push(x); return x.id; };
  const a = kalem('01', 'Projelendirme', 'götürü', 1, 80000, 100000, 70000, 't3');
  kalem('02', 'Söküm ve moloz nakli', 'm²', 400, 200, 260, 0, 'y1');
  kalem('03', 'Bölme duvar', 'm²', 320, 900, 1100, 0, 'y2');
  kalem('04', 'Asma tavan', 'm²', 400, 700, 850, 0, 'y5');
  kalem('05', 'Karo halı', 'm²', 380, 800, 1000, 0, 'y6');
  p.ornekSonra();
  p.hakedisler.push({ id: yeniId(), tarih: G(-2), durum: 'Taslak', miktar: { [a]: 0.9 }, kdv: 20, tevkifat: 0, teminat: 0, avans: 0, stopaj: 0, diger: 0, endeks: {} });
  return p;
}

/* Örneğin teknik ofis tarafı. Firma adları ve tutarlar uydurmadır. */
function ornekOfis(p, k, G) {
  const kay = (b, isKey, o) => p[b].push(Object.assign({ id: yeniId(), isId: k[isKey] || '' }, o)), kisi = { y1: 6, y2: 5, y3: 4, y4: 4, y5: 5, y6: 4, y7: 3, z1: 3 };
  for (const a in kisi) p.isler.find(t => t.id === k[a]).kisi = kisi[a];
  Object.assign(p.sozlesme, { no: 'ÖRN-01', isveren: 'Örnek İşveren A.Ş.', kontrol: 'Örnek Müşavirlik', tur: 'Birim fiyat', ihale: G(-50), tarih: G(-30), yer: G(-28), sure: 75, avans: 0, teminat: 6, ceza: 10, alan: 400 });
  kay('teminat', '', { tur: 'Kesin teminat', ad: 'Kesin teminat mektubu', kurum: 'Örnek Banka', tutar: 80000, bas: G(-30), bitis: G(25), durum: 'Geçerli' });
  kay('teminat', '', { tur: 'Sigorta', ad: 'İnşaat tüm riskler sigortası', kurum: 'Örnek Sigorta', tutar: 1300000, bas: G(-28), bitis: G(120), durum: 'Geçerli' });
  kay('surec', '', { no: 'T-01', tur: 'Süre uzatımı', ad: 'Bina yönetimi izninin gecikmesi', neden: 'İdare / işveren kaynaklı', olay: G(-6), bildirim: G(-4), istenen: 5, verilen: '', termin: G(8), durum: 'Bildirildi' });
  kay('yazisma', '', { yon: 'Gelen', no: '2026/114', ad: 'Tavan yüksekliği hakkında', kurum: 'Örnek Müşavirlik', tarih: G(-5), termin: G(2), durum: 'Cevap bekliyor' });
  kay('yazisma', '', { yon: 'Giden', no: 'ŞT-009', ad: 'Söküm başlangıç bildirimi', kurum: 'Örnek İşveren A.Ş.', tarih: G(-3), durum: 'Bilgi için' });
  kay('rfi', 'y2', { no: 'BT-02', ad: 'Bölme duvar ses yalıtımı kalınlığı', pafta: 'M-101', kime: 'Mimar', soru: 'Toplantı odalarında çift kat alçı levha mı uygulanacak?', gonderim: G(-2), beklenen: G(3), durum: 'Gönderildi' });
  kay('toplanti', '', { tarih: G(-7), toplanti: 'Haftalık koordinasyon', ad: 'Asma tavan paneli numunesi getirilecek', sorumlu: 'Satın alma', termin: G(1), durum: 'Açık' });
  kay('degisiklik', '', { no: 'D-01', tur: 'Yeni iş', ad: 'Sistem odasına ek klima', kaynak: 'İşveren', tarih: G(-4), tutar: 48000, gun: 2, dayanak: 'E-posta, resmî yazı bekleniyor', termin: G(6), durum: 'Sunuldu' });
  kay('satinalma', 'y5', { no: 'SA-04', ad: 'Taşyünü tavan paneli', miktar: 420, birim: 'm²', f1: 'Firma A', t1: 158000, f2: 'Firma B', t2: 149500, f3: 'Firma C', t3: 163000, firma: 'Firma B', tutar: 149500, siparis: '', teslim: G(16), durum: 'Teklif toplanıyor' });
  kay('eksik', '', { yer: 'Zemin kat giriş', ad: 'Koruma örtüsü eksik', disiplin: 'Mimari', sorumlu: 'Söküm ekibi', tespit: G(-1), termin: G(4), durum: 'Açık' });
  for (const [ad, d] of [['Mimari yapıldı (as-built) projeleri', 'Eksik'], ['İşletme ve bakım kılavuzları', 'Eksik'], ['Ekipman garanti belgeleri', 'Hazırlanıyor']]) kay('teslim', '', { tur: ad.startsWith('Mimari') ? 'Proje' : ad.startsWith('Ekip') ? 'Garanti' : 'Kılavuz', ad, durum: d });
  p.ornekSonra = () => {
    delete p.ornekSonra; const K = kod => p.kalemler.find(x => x.kod === kod);
    p.metraj.push({ id: yeniId(), kalemId: K('03').id, donem: '', yer: 'Koridor duvarları', adet: 2, boy: 38, en: '', yuk: 3.2, minha: false }, { id: yeniId(), kalemId: K('03').id, donem: '', yer: 'Oda bölmeleri', adet: 9, boy: 4.2, en: '', yuk: 3.2, minha: false }, { id: yeniId(), kalemId: K('03').id, donem: '', yer: 'Kapı boşlukları', adet: 11, boy: 1, en: '', yuk: 2.2, minha: true });
    p.analiz[K('03').id] = { satirlar: [['Malzeme', 'Alçı levha', 'm²', 4.2, 85], ['Malzeme', 'Metal profil', 'm', 3.4, 42], ['Malzeme', 'Taşyünü', 'm²', 1.05, 95], ['İşçilik', 'Duvar ustası', 'saat', .8, 260]].map(([tur, ad, birim, miktar, fiyat]) => ({ id: yeniId(), tur, ad, birim, miktar, fiyat })), genel: 12, kar: 15 };
    const t = { id: yeniId(), ad: 'Örnek Söküm Ltd.', konu: 'Söküm ve moloz nakli', ilgili: '', tarih: G(-10), bitis: G(12), belge: G(60), not: '', kalemler: [{ id: yeniId(), kod: '1', ad: 'Söküm', birim: 'm²', miktar: 400, satis: 170, kalemId: K('02').id }], hakedisler: [] }; p.taseronlar.push(t);
    const s = { id: yeniId(), ad: 'Alçı levha 12,5 mm', birim: 'm²', min: 100 }; p.stok.push(s); p.hareket.push({ id: yeniId(), stokId: s.id, tarih: G(-3), tur: 'Giriş', miktar: 240, yer: 'Ana depo', belge: 'İrsaliye 118' }, { id: yeniId(), stokId: s.id, tarih: G(-1), tur: 'Çıkış', miktar: 160, yer: '2. bölge', belge: '' });
    for (const [n, isler] of [[-2, 'Alan hazırlığı ve koruma örtüleri'], [-1, 'Mobilya sökümü, malzeme girişi']]) p.gunluk.push({ id: yeniId(), tarih: G(n), hava: 'Bulutlu', isi: '6 / 12', durdu: false, isler, gelen: n === -2 ? '' : 'Alçı levha', sorun: '', yazan: '', personel: { 'Teknik personel': 1, 'Düz işçi': 5 + n }, makine: {} });
  };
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
  const eskiTip = { yeni: 'yeni', icmekan: 'basit', esasli: 'esasli', restorasyon: 'restorasyon' };
  if (sahip(GRUP, p.tip)) n.tip = p.tip; else if (sahip(eskiTip, p.tip)) { n.tip = 'idari'; n.nitelik = eskiTip[p.tip]; }
  if (sahip(NITELIK, p.nitelik)) n.nitelik = p.nitelik;
  if (sahip(MODEL, p.model)) n.model = p.model;
  const g = (Array.isArray(p.isGunleri) ? p.isGunleri : []).filter(x => Number.isInteger(x) && x >= 0 && x < 7); if (g.length) n.isGunleri = g;
  if (Array.isArray(p.tatiller)) n.tatiller = p.tatiller.filter(t => t && tar(t.tarih)).map(t => ({ tarih: t.tarih, ad: yazi(t.ad) }));
  n.ayak = ayakDuzenle(p.ayak, tar, yazi);
  const gor = new Set(), al = l => (Array.isArray(l) ? l : []).filter(x => x && idOk(x.id) && !gor.has(x.id) && gor.add(x.id));
  let onceki = -1;
  n.isler = al(p.isler).map(t => { const s = Math.min(Math.round(sayi(t.seviye, 0, 20)), onceki + 1); onceki = s; return { id: t.id, ad: yazi(t.ad), sure: Math.round(sayi(t.sure, 0, 2000)), seviye: s, yuzde: Math.round(sayi(t.yuzde, 0, 100)), enErken: tar(t.enErken), sorumlu: yazi(t.sorumlu), not: yazi(t.not), kapali: !!t.kapali, kayit: '', kisi: Math.round(sayi(t.kisi, 0, 9999)), oncul: (Array.isArray(t.oncul) ? t.oncul : []).filter(o => o && idOk(o.id)).map(o => ({ id: o.id, tip: ['FS', 'SS', 'FF', 'SF'].includes(o.tip) ? o.tip : 'FS', fark: Math.round(sayi(o.fark, -999, 9999)) })) }; });
  const var_ = new Set(n.isler.map(t => t.id)), bagla = x => var_.has(x) ? x : '';
  n.isler.forEach(t => { t.oncul = t.oncul.filter(o => var_.has(o.id) && o.id !== t.id); });
  if (Motor.dongu(n.isler)) throw new Error('Yedekteki iş bağlantıları döngü içeriyor.');
  n.kalemler = al(p.kalemler).map(k => ({ id: k.id, kod: yazi(k.kod), ad: yazi(k.ad), birim: yazi(k.birim), miktar: sayi(k.miktar, 0, 1e12), maliyet: sayi(k.maliyet, 0, 1e12), satis: sayi(k.satis, 0, 1e12), gercek: sayi(k.gercek, 0, 1e13), isId: bagla(k.isId) }));
  const hak = (l, kalem) => l.map(h => { const m = {}, e = {}; for (const k of kalem) if (h.miktar && h.miktar[k.id]) m[k.id] = sayi(h.miktar[k.id], 0, 1e12); for (const [k] of FF_GIRDI) if (h.endeks && +h.endeks[k] > 0) e[k] = sayi(h.endeks[k], 0, 1e9); const o = { id: h.id, tarih: tar(h.tarih) || bugun(), durum: ['Taslak', 'Sunuldu', 'Onaylandı'].includes(h.durum) ? h.durum : 'Taslak', miktar: m, endeks: e, diger: sayi(h.diger, 0, 1e13) }; for (const x of ['kdv', 'tevkifat', 'teminat', 'avans', 'stopaj']) o[x] = sayi(h[x], 0, 100); return o; });
  n.hakedisler = hak(al(p.hakedisler), n.kalemler);
  for (const b in BOLUMLER) n[b] = al(p[b]).map(r => { const o = { id: r.id, isId: bagla(r.isId) }; for (const [ad, , tip] of BOLUMLER[b].alanlar) { const v = r[ad]; o[ad] = tip === 'tarih' ? tar(v) : tip === 'kalem' ? (n.kalemler.some(k => k.id === v) ? v : '') : tip === 'sayi' || tip === 'para' ? (v === '' || v == null ? '' : sayi(v, 0, 1e12)) : Array.isArray(tip) ? (tip.includes(String(v)) ? String(v) : tip[0]) : yazi(v); } return o; });
  for (const b of GOREVLI) {
    if (p.gruplar && var_.has(p.gruplar[b])) n.gruplar[b] = p.gruplar[b];
    const ham = new Map((Array.isArray(p[b]) ? p[b] : []).map(r => [r && r.id, r])), tk = Motor.takvimKur(n.baslangic, n.isGunleri, n.tatiller), l = n[b]; n[b] = [];
    for (const r of l) {
      const h = ham.get(r.id), t = n.isler.find(x => x.id === h.gorev);
      if (t && !t.kayit) { t.kayit = b; r.gorev = t.id; r.isId = ''; n[b].push(r); continue; }
      /* eski sürüm kaydı: tarihlerinden programa satır aç, bağlı işi ona bağla */
      const bit = tar(h.beklenen), hedef = r.isId; let bas = tar(h.basvuru) || (bit ? Motor.gunEkle(bit, -14) : bugun()); if (bas < n.baslangic) bas = n.baslangic; r.isId = '';
      const y = gorevEkle(n, b, r, bit && bit >= bas ? Math.min(2000, tk.sira(bit) - tk.sira(bas) + 1) : 5, [], bas), ht = n.isler.find(x => x.id === hedef);
      if (ht && ht.yuzde < 100) ht.oncul.push({ id: y.gorev, tip: 'FS', fark: 0 });
    }
  }
  Object.assign(n, ofisDuzenle(p, n, { al, sayi, tar, yazi, hak }));
  esle(n);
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
      if (B.gecerlilik && r.durum === B.gecerliDurum && r[B.gecerlilik]) { const f = Motor.gunFark(bg, r[B.gecerlilik]); if (f <= 30) u.push({ b, id: r.id, on: f < 0 ? 0 : 1, metin: f < 0 ? 'Geçerlilik süresi doldu' : `Geçerlilik bitimine ${f} gün kaldı` }); }
      if (bitti) continue;
      if (B.gorevli) { const g = h.son[r.gorev]; if (g && g.bit < bg) u.push({ b, id: r.id, on: g.kritik ? 0 : 1, gorev: r.gorev, metin: `Programa göre ${trTarih(g.bit)} bitmeliydi, ${Motor.gunFark(g.bit, bg)} gün geçti. Süresini uzat ki bekleyen işler de kaysın${g.kritik ? ' (kritik yolda)' : ''}` }); continue; }
      if (B.engel && s && s.yuzde < 100 && !s.ozet) {
        if (!r[B.tarih]) { if (Motor.gunFark(bg, s.bas) <= 30) u.push({ b, id: r.id, on: 1, metin: `Beklenen tarih yok, bağlı iş ${trTarih(s.bas)} başlıyor` }); continue; }
        /* tarihi geçmiş ama hâlâ açık kayıt en erken bugün sonuçlanabilir */
        const taban = r[B.tarih] < bg ? bg : r[B.tarih];
        const hazir = Motor.gunEkle(taban, Number(r.temin) || 0), f = Motor.gunFark(s.bas, hazir);
        if (f > 0) { u.push({ b, id: r.id, on: 0, gun: f, metin: `“${p.isler[i].ad}” işine ${f} gün geç kalıyor (hazır: ${trTarih(hazir)}, iş: ${trTarih(s.bas)})` }); continue; }
      }
      if (!bitti && r[B.tarih] && r[B.tarih] < bg) u.push({ b, id: r.id, on: 1, metin: `Tarihi ${Motor.gunFark(r[B.tarih], bg)} gün geçti` });
    }
  }
  if (!h.hata) u.push(...ofisUyari(p, h, bg));
  u.push(...ayakUyari(p, h, bg));
  return u.sort((x, y) => x.on - y.on || (y.gun || 0) - (x.gun || 0));
}
const AYLAR = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
const trTarih = s => s ? `${+s.slice(8)} ${AYLAR[+s.slice(5, 7) - 1]} ${s.slice(0, 4)}` : '';
