/* Teknik ofis hesapları: sözleşme takvimi, metraj, fiyat analizi, nakit, ilerleme eğrisi, kaynak, depo, taşeron.
   Ekrandan bağımsızdır (Node'da testli). YİGŞ = Yapım İşleri Genel Şartnamesi (18.5.2024 işlenmiş metin okundu);
   FFE = Yapım İşlerinde Uygulanacak Fiyat Farkı Esasları (30.7.2025 değişikliği işlenmiş metin okundu). */
'use strict';
const FF_GIRDI = [['a', 'İşçilik (a)', 'TÜFE genel'], ['b1', 'Mineral ürünler (b1)', 'Çimento, beton, tuğla, cam'], ['b2', 'Demir ve çelik (b2)', ''], ['b3', 'Akaryakıt (b3)', 'Endeks değil satış fiyatı'], ['b4', 'Diğer yakıtlar (b4)', ''], ['b5', 'Ağaç ürünleri (b5)', ''], ['b6', 'Diğer malzemeler (b6)', ''], ['c', 'Makine amortismanı (c)', '']];
const PERSONEL = ['Teknik personel', 'Formen', 'Kalıpçı', 'Demirci', 'Betoncu', 'Duvarcı', 'Sıvacı ve alçıcı', 'Boyacı', 'Seramikçi', 'Çelik montajcı', 'Elektrikçi', 'Mekanik tesisatçı', 'Operatör', 'Düz işçi', 'Diğer'];
const MAKINE = ['Kule vinç', 'Mobil vinç', 'Ekskavatör', 'Loder', 'Kamyon', 'Beton pompası', 'Transmikser', 'Forklift', 'Jeneratör', 'Diğer'];
const HAVA = ['Açık', 'Bulutlu', 'Yağmurlu', 'Karlı', 'Rüzgârlı', 'Sisli'];
const ANALIZ_TUR = ['Malzeme', 'İşçilik', 'Makine', 'Taşeron'];
const SOZ_TUR = ['Birim fiyat', 'Anahtar teslimi götürü', 'Karma', 'Maliyet + kâr'];

const bosOfis = () => ({
  sozlesme: { no: '', isveren: '', kontrol: '', tur: SOZ_TUR[0], ihale: '', tarih: '', yer: '', sure: '', bedel: '', avans: '', teminat: '', ceza: '', alan: '', gecici: '', kesinhesap: '', teminatay: 12, kesin: '', bitti: {} },
  ff: { uygula: false, B: 0.9, kat: {}, temel: {} }, nakit: { gelir: 45, gider: 30 },
  metraj: [], analiz: {}, gunluk: [], stok: [], hareket: [], taseronlar: [], izleme: []
});

/* ---------- sözleşme ---------- */
const ayEkle = (s, n) => { const [y, m, d] = s.split('-').map(Number), t = new Date(Date.UTC(y, m - 1 + n, 1)), son = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate(); return new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), Math.min(d, son))).toISOString().slice(0, 10); };
const uzatimGun = p => p.surec.filter(r => r.tur === 'Süre uzatımı' && r.durum === 'Kabul edildi').reduce((a, r) => a + (+r.verilen || 0), 0);
const degisiklikTutar = (p, durum) => p.degisiklik.filter(r => !durum || r.durum === durum).reduce((a, r) => a + (r.tur === 'İş eksilişi' ? -1 : 1) * (+r.tutar || 0), 0);
const sozBedel = p => +p.sozlesme.bedel || Motor.maliyetOzet(p).satis;
function sozSonu(p) { const s = p.sozlesme, bas = s.yer || s.tarih; return bas && s.sure ? Motor.gunEkle(bas, Math.round(+s.sure) + uzatimGun(p)) : ''; }
function gecikme(p, h) { const son = sozSonu(p); if (!son || h.hata) return null; const bit = p.sozlesme.gecici || h.bit, gun = Motor.gunFark(son, bit); return { son, bit, gun, ceza: gun > 0 ? gun * (+p.sozlesme.ceza || 0) / 10000 * sozBedel(p) : 0 }; }
/* k: işaretleme anahtarı. kamu: yalnız Genel Şartname'ye tabi sözleşmede gelen satırlar */
function sozTakvim(p) {
  const s = p.sozlesme, G = Motor.gunEkle, kamu = p.model === 'kamu', l = [], e = (k, ad, tarih, not) => tarih && l.push({ k, ad, tarih, not, bitti: !!s.bitti[k] });
  e('ihale', 'İhale / teklif', s.ihale, ''); e('tarih', 'Sözleşme imzası', s.tarih, ''); e('yer', 'Yer teslimi', s.yer, '');
  if (kamu && s.yer) { e('personel', 'Teknik personel bildirimi', G(s.yer, 10), 'Yer tesliminden 10 gün içinde (YİGŞ)'); e('program', 'İş programının idareye sunulması', G(s.yer, 15), 'Yer tesliminden 15 gün içinde. Gecikirse günlük gecikme cezasının %10’u uygulanır (YİGŞ md. 17)'); }
  const son = sozSonu(p), uz = uzatimGun(p); e('bitis', 'Sözleşme bitişi', son, uz ? `${uz} gün süre uzatımı dâhil` : 'Yer teslimi + sözleşme süresi');
  e('gecici', 'Geçici kabul', s.gecici, 'Kabul itibar tarihi');
  if (s.gecici) {
    if (kamu) e('hesap', 'Kesin metraj ve hesabın teslimi', ayEkle(s.gecici, 6), 'Geçici kabulden en çok 6 ay (YİGŞ md. 40)');
    e('hesapv', 'Kesin hesap teslim edildi', s.kesinhesap, '');
    if (kamu && s.kesinhesap) e('hesapo', 'İdarenin kesin hesap incelemesi biter', ayEkle(s.kesinhesap, 6), 'Teslimden en çok 6 ay (YİGŞ md. 40)');
    if (+s.teminatay) e('teminatson', 'Teminat süresi biter, kesin kabul istenir', ayEkle(s.gecici, Math.round(+s.teminatay)), kamu ? 'Sözleşmede aksi yoksa 12 aydan az olamaz (YİGŞ md. 42)' : 'Süreyi sözleşmeden al');
  }
  e('kesin', 'Kesin kabul', s.kesin, 'Teminat mektuplarının iadesini iste');
  return l.sort((a, b) => a.tarih < b.tarih ? -1 : a.tarih > b.tarih ? 1 : 0);
}

/* ---------- metraj ---------- */
function metrajSatir(r) { const l = [r.adet, r.boy, r.en, r.yuk].filter(x => x !== '' && x != null); return l.length ? (r.minha ? -1 : 1) * l.reduce((a, b) => a * b, 1) : 0; }
const yuvar = (x, k = 3) => Math.round((x + Number.EPSILON * Math.sign(x)) * 10 ** k) / 10 ** k;
/* donem '' = keşif; hakediş kimliği = o hakedişe kadar yapılanların toplamı (yeşil defter) */
function metrajToplam(p, kalemId, donem) {
  const ids = donem ? p.hakedisler.slice(0, p.hakedisler.findIndex(h => h.id === donem) + 1).map(h => h.id) : [''];
  return yuvar(p.metraj.filter(r => r.kalemId === kalemId && ids.includes(r.donem)).reduce((a, r) => a + metrajSatir(r), 0));
}

/* ---------- birim fiyat analizi ---------- */
const bosAnaliz = () => ({ satirlar: [], genel: 0, kar: 0 });
function analizHesap(a) {
  const t = {}; for (const x of ANALIZ_TUR) t[x] = 0; for (const s of a.satirlar) t[s.tur] += (+s.miktar || 0) * (+s.fiyat || 0);
  const dogrudan = ANALIZ_TUR.reduce((x, k) => x + t[k], 0), genel = dogrudan * (+a.genel || 0) / 100, kar = (dogrudan + genel) * (+a.kar || 0) / 100;
  return { tur: t, dogrudan, genel, maliyet: Motor.kurus(dogrudan + genel), kar, fiyat: Motor.kurus(dogrudan + genel + kar) };
}

/* ---------- zamana yayma ---------- */
/* Değer taşıyan parçalar: maliyet kalemleri; hiç kalem yoksa işlerin süreleri */
function parcalar(p, h, alan, temel) {
  const yer = (id) => { const s = h.son[id], t = temel && p.temel && p.temel.isler[id]; return s ? { bas: t ? t.bas : s.bas, bit: t ? t.bit : s.bit, yuzde: s.yuzde } : { bas: h.bas, bit: temel && p.temel ? p.temel.bit : h.bit, yuzde: h.yuzde }; };
  if (alan === 'sure') return p.isler.filter(t => h.son[t.id] && !h.son[t.id].ozet && t.sure > 0).map(t => Object.assign(yer(t.id), { deger: t.sure }));
  return p.kalemler.map(k => Object.assign(yer(k.isId), { deger: k.miktar * k[alan] })).filter(x => x.deger > 0);
}
function yay(h, l) { const ay = {}; for (const x of l) { const a = h.tk.sira(x.bas), b = Math.max(a, h.tk.sira(x.bit)), g = x.deger / (b - a + 1); for (let i = a; i <= b; i++) { const m = h.tk.gun(i).slice(0, 7); ay[m] = (ay[m] || 0) + g; } } return ay; }
function tariheKadar(h, l, tarih) { let t = 0; for (const x of l) { if (tarih < x.bas) continue; if (tarih >= x.bit) { t += x.deger; continue; } const a = h.tk.sira(x.bas), b = h.tk.sira(x.bit), i = h.tk.sira(Motor.gunEkle(tarih, 1)); t += x.deger * Math.min(1, (i - a) / (b - a + 1)); } return t; }
const aylar = (a, b) => { const l = []; for (let m = a.slice(0, 7); m <= b.slice(0, 7) && l.length < 240; m = ayEkle(m + '-01', 1).slice(0, 7)) l.push(m); return l; };
const ayAd = m => `${AYLAR[+m.slice(5) - 1]} ${m.slice(2, 4)}`;

/* Kazanılmış değer. Ağırlık: planlanan maliyet; maliyet girilmediyse iş süreleri */
function ilerleme(p, h, bg) {
  if (h.hata) return null;
  const paraMi = p.kalemler.some(k => k.miktar * k.maliyet > 0 && p.isler.some(t => t.id === k.isId)), l = parcalar(p, h, paraMi ? 'maliyet' : 'sure', true), bac = l.reduce((a, x) => a + x.deger, 0);
  if (!bac) return null;
  const pv = tariheKadar(h, l, bg), ev = l.reduce((a, x) => a + x.deger * x.yuzde / 100, 0), ac = paraMi ? p.kalemler.reduce((a, k) => a + (k.gercek || 0), 0) : 0, cpi = ac > 0 && ev > 0 ? ev / ac : null;
  const bas = l.reduce((a, x) => x.bas < a ? x.bas : a, l[0].bas), bit = l.reduce((a, x) => x.bit > a ? x.bit : a, l[0].bit), ay = aylar(bas, bg > bit && h.yuzde < 100 ? bg : bit), son = m => Motor.gunEkle(ayEkle(m + '-01', 1), -1);
  const iz = p.izleme.filter(x => x.tarih <= bg);
  const gercek = ay.map(m => { if (m > bg.slice(0, 7)) return null; if (m === bg.slice(0, 7)) return ev / bac * 100; const x = iz.filter(x => x.tarih <= son(m)).pop(); return x ? x.yuzde : null; });
  return { paraMi, bac, pv, ev, ac, spi: pv > 0 ? ev / pv : null, cpi, eac: cpi ? bac / cpi : null, ay, plan: ay.map(m => Math.min(100, tariheKadar(h, l, son(m)) / bac * 100)), gercek, planYuzde: pv / bac * 100, evYuzde: ev / bac * 100 };
}
/* Her gün bir iz: geçmiş ilerleme eğrisi bundan çizilir */
function izBirak(p, h, bg) {
  const i = ilerleme(p, h, bg); if (!i) return;
  const x = { tarih: bg, yuzde: yuvar(i.evYuzde, 2) }, s = p.izleme[p.izleme.length - 1];
  if (s && s.tarih === bg) s.yuzde = x.yuzde; else if (x.yuzde > 0 || s) { p.izleme.push(x); if (p.izleme.length > 1500) p.izleme.shift(); }
}

function nakitAkisi(p, h) {
  if (h.hata) return null;
  const gel = yay(h, parcalar(p, h, 'satis')), gid = yay(h, parcalar(p, h, 'maliyet')); if (!Object.keys(gel).length && !Object.keys(gid).length) return null;
  const av = Math.min(100, +p.sozlesme.avans || 0) / 100, vade = (o, gun, kat) => { const r = {}; for (const m in o) { const t = Motor.gunEkle(Motor.gunEkle(ayEkle(m + '-01', 1), -1), Math.round(+gun || 0)).slice(0, 7); r[t] = (r[t] || 0) + o[m] * kat; } return r; };
  const g = vade(gel, p.nakit.gelir, 1 - av), c = vade(gid, p.nakit.gider, 1), ilk = (p.sozlesme.yer || h.bas).slice(0, 7);
  if (av) g[ilk] = (g[ilk] || 0) + Motor.maliyetOzet(p).satis * av;
  const hep = [...Object.keys(g), ...Object.keys(c)].sort(); let kum = 0;
  const l = aylar(hep[0], hep[hep.length - 1]).map(ay => { const gelir = g[ay] || 0, gider = c[ay] || 0; kum += gelir - gider; return { ay, gelir, gider, net: gelir - gider, kum }; });
  const dip = l.reduce((a, x) => x.kum < a.kum ? x : a, l[0]);
  return { l, dip: dip.kum < 0 ? dip : null, son: kum };
}

/* ---------- kaynak ---------- */
const kisiSay = g => PERSONEL.reduce((a, k) => a + (+g.personel[k] || 0), 0);
function kaynakHafta(p, h) {
  if (h.hata) return { l: [], top: 0 };
  const w = {}, pzt = s => Motor.gunEkle(s, -((new Date(Motor.coz(s)).getUTCDay() + 6) % 7)); let top = 0;
  for (const t of p.isler) { const s = h.son[t.id]; if (!t.kisi || !s || s.ozet || !t.sure) continue; const a = h.tk.sira(s.bas); for (let i = a; i < a + t.sure; i++) { const g = h.tk.gun(i), k = w[pzt(g)] = w[pzt(g)] || { g: {}, r: [] }; k.g[g] = (k.g[g] || 0) + t.kisi; top += t.kisi; } }
  for (const g of p.gunluk) { const k = w[pzt(g.tarih)] = w[pzt(g.tarih)] || { g: {}, r: [] }; const n = kisiSay(g); if (n) k.r.push(n); }
  const anah = Object.keys(w).sort(), l = [];
  if (anah.length) for (let m = anah[0]; m <= anah[anah.length - 1] && l.length < 600; m = Motor.gunEkle(m, 7)) { const k = w[m], v = k ? Object.values(k.g) : []; l.push({ hafta: m, plan: v.length ? Math.max(...v) : 0, gercek: k && k.r.length ? Math.max(...k.r) : null }); }
  return { l, top, tepe: l.reduce((a, x) => Math.max(a, x.plan), 0) };
}

/* ---------- depo, taşeron, gider ---------- */
const stokKalan = (p, id) => yuvar(p.hareket.filter(x => x.stokId === id).reduce((a, x) => a + (x.tur === 'Giriş' ? 1 : -1) * (+x.miktar || 0), 0));
const taseronOzet = t => { const son = t.hakedisler.length ? Motor.hakedisHesapla(t, t.hakedisler.length - 1) : null, bedel = t.kalemler.reduce((a, k) => a + k.miktar * k.satis, 0), kum = son ? son.kumulatif : 0; let teminat = 0; t.hakedisler.forEach((_, i) => { teminat += Motor.hakedisHesapla(t, i).teminat; }); return { bedel, kum, kalan: bedel - kum, teminat, yuzde: bedel ? kum / bedel * 100 : 0 }; };
/* Kaydı girilmiş giderler: taşeron hakedişleri + teslim alınan siparişler */
function kayitliGider(p, kalemId) {
  let t = p.satinalma.filter(r => r.kalemId === kalemId && r.durum === 'Teslim alındı').reduce((a, r) => a + (+r.tutar || 0), 0);
  for (const x of p.taseronlar) { const h = x.hakedisler[x.hakedisler.length - 1]; if (h) for (const k of x.kalemler) if (k.kalemId === kalemId) t += Motor.kurus((h.miktar[k.id] || 0) * k.satis); }
  return Motor.kurus(t);
}

/* ---------- yaşam döngüsü ---------- */
function evreler(p, h) {
  const s = p.sozlesme, or = l => l.length ? Math.round(l.reduce((a, b) => a + b, 0) / l.length * 100) : null, bit = b => p[b].map(r => +BOLUMLER[b].biten.includes(r.durum));
  const is = f => { const l = p.isler.filter(t => h.son[t.id] && !h.son[t.id].ozet && f(t)), w = t => t.sure || .2, a = l.reduce((x, t) => x + w(t), 0); return a ? Math.round(l.reduce((x, t) => x + w(t) * t.yuzde, 0) / a) : null; };
  return [
    ['sozlesme', 'Sözleşme', or([s.isveren, s.tarih, s.yer, s.sure, sozBedel(p), p.teminat.length].map(x => +!!x))],
    ['tasarim', 'Tasarım ve izin', h.hata ? null : is(t => t.kayit)],
    ['satinalma', 'Tedarik', or([...bit('malzeme'), ...bit('satinalma')])],
    ['program', 'Yapım', h.hata ? null : is(t => !t.kayit)],
    ['eksik', 'Kabul ve teslim', or([...bit('eksik'), ...bit('teslim'), ...(p.eksik.length + p.teslim.length || s.gecici ? [+!!s.gecici, +!!s.kesin] : [])])]
  ].map(([k, ad, y]) => ({ k, ad, y }));
}

/* ---------- uyarılar ---------- */
function ofisUyari(p, h, bg) {
  const u = [], e = (git, on, ad, metin) => u.push({ b: git, git, id: git + u.length, on, ad, metin }), s = p.sozlesme, F = Motor.gunFark;
  const g = gecikme(p, h);
  if (g && g.gun > 0) e('sozlesme', 0, 'Sözleşme süresi aşılıyor', `Program ${trTarih(g.bit)} bitiyor, sözleşme sonu ${trTarih(g.son)}: ${g.gun} gün geç${g.ceza ? `, tahmini ceza ${para(g.ceza)}` : ''}`);
  const olan = ['ihale', 'tarih', 'yer', 'gecici', 'hesapv', 'kesin'];
  for (const x of sozTakvim(p)) { if (x.bitti || x.k === 'bitis' || olan.includes(x.k) || x.k === 'hesap' && s.kesinhesap || x.k === 'teminatson' && s.kesin) continue; const f = F(bg, x.tarih); if (f <= 14) e('sozlesme', f < 0 ? 0 : 1, x.ad, f < 0 ? `Son günü ${-f} gün geçti (${trTarih(x.tarih)})` : `${f} gün kaldı (${trTarih(x.tarih)})`); }
  if (p.model === 'kamu') for (const r of p.surec) if (r.neden === 'Mücbir sebep' && r.olay && !r.bildirim && !BOLUMLER.surec.biten.includes(r.durum)) { const f = F(bg, Motor.gunEkle(r.olay, 20)); e('surec', f < 5 ? 0 : 1, r.ad, f < 0 ? `20 günlük yazılı bildirim süresi ${-f} gün önce doldu (YİGŞ md. 29)` : `Yazılı bildirim için ${f} gün kaldı (YİGŞ md. 29)`); }
  for (const x of p.stok) if (+x.min > 0) { const k = stokKalan(p, x.id); if (k < +x.min) e('depo', k <= 0 ? 0 : 1, x.ad, `Stok ${sf(k)} ${x.birim}, en az ${sf(x.min)} olmalı`); }
  for (const t of p.taseronlar) { if (t.bitis && taseronOzet(t).yuzde < 100) { const f = F(bg, t.bitis); if (f <= 14) e('taseron', f < 0 ? 0 : 1, t.ad, f < 0 ? `Sözleşme bitişi ${-f} gün geçti` : `Sözleşme bitişine ${f} gün kaldı`); } if (t.belge) { const f = F(bg, t.belge); if (f <= 15) e('taseron', f < 0 ? 0 : 1, t.ad, f < 0 ? 'Belge veya sigorta geçerliliği doldu' : `Belge geçerliliğine ${f} gün kaldı`); } }
  return u;
}

/* Tarihi olan her şey tek listede */
function ajanda(p, h, bas, bit) {
  const l = [], e = (tarih, tur, ad, git, d) => { if (tarih && tarih >= bas && tarih <= bit) l.push({ tarih, tur, ad, git, d }); };
  for (const x of sozTakvim(p)) if (!x.bitti && (x.tarih >= bugun() || ['personel', 'program', 'hesap', 'hesapo', 'teminatson', 'bitis'].includes(x.k))) e(x.tarih, 'Sözleşme', x.ad, 'sozlesme');
  if (!h.hata) for (const t of p.isler) { const s = h.son[t.id]; if (s.ozet || s.yuzde === 100) continue; if (s.kilometre) e(s.bas, 'Kilometre taşı', t.ad, 'is', t.id); else { if (!s.yuzde) e(s.bas, 'Başlıyor', t.ad, 'is', t.id); e(s.bit, 'Bitiyor', t.ad, 'is', t.id); } }
  for (const b in BOLUMLER) { const B = BOLUMLER[b]; if (B.gorevli) continue; for (const r of p[b]) { if (B.gecerlilik && r.durum === B.gecerliDurum) e(r[B.gecerlilik], 'Süresi doluyor', r.ad, b, r.id); if (!B.biten.includes(r.durum)) for (const a of [B.tarih, ...(B.ektarih || [])]) if (a) e(r[a], B.ad, r.ad, b, r.id); } }
  for (const b of ['izin']) for (const r of p[b]) if (r.durum === 'Alındı') e(r.gecerli, 'Süresi doluyor', r.ad, b, r.id);
  for (const t of p.taseronlar) if (t.bitis) e(t.bitis, 'Taşeron bitişi', t.ad, 'taseron', t.id);
  if (!h.hata) for (const y of ayakYillar(h)) if (y >= p.ayak.ilk) for (const a of AYAK_ADIM) { const s = adimOku(p, y, a); if (!s.bitti) e(s.tarih, 'Karbon ve su verisi', `${y}: ${a[1]}`, 'ayak', y); }
  return l.sort((a, b) => a.tarih < b.tarih ? -1 : a.tarih > b.tarih ? 1 : 0);
}
function icsMetin(ad, l) {
  const k = s => String(s).replace(/\\/g, '\\\\').replace(/[;,]/g, '\\$&').replace(/\r?\n/g, '\\n'), g = s => s.replace(/-/g, ''), kat = s => { let r = '', n = 0; for (const c of s) { const b = c.codePointAt(0) < 128 ? 1 : c.codePointAt(0) < 2048 ? 2 : 4; if (n + b > 73) { r += '\r\n '; n = 1; } r += c; n += b; } return r; };
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Sakul//TR', ...l.flatMap((x, i) => ['BEGIN:VEVENT', `UID:${g(x.tarih)}-${i}-sakul`, `DTSTAMP:${g(bugun())}T000000Z`, `DTSTART;VALUE=DATE:${g(x.tarih)}`, `DTEND;VALUE=DATE:${g(Motor.gunEkle(x.tarih, 1))}`, `SUMMARY:${k(x.tur + ': ' + x.ad)}`, `DESCRIPTION:${k(ad)}`, 'END:VEVENT']), 'END:VCALENDAR'].map(kat).join('\r\n') + '\r\n';
}

/* ---------- yedekten okuma ---------- */
function ofisDuzenle(p, n, A) {
  const { al, sayi, tar, yazi } = A, b = bosOfis(), sy = (x, mx = 1e13) => x === '' || x == null || !isFinite(Number(x)) ? '' : sayi(x, 0, mx), ob = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {}, kl = new Set(n.kalemler.map(k => k.id)), kb = x => kl.has(x) ? x : '';
  const s = ob(p.sozlesme), z = b.sozlesme;
  for (const k of ['no', 'isveren', 'kontrol']) z[k] = yazi(s[k]); for (const k of ['ihale', 'tarih', 'yer', 'gecici', 'kesinhesap', 'kesin']) z[k] = tar(s[k]);
  for (const [k, m] of [['sure', 9999], ['bedel', 1e13], ['avans', 100], ['teminat', 100], ['ceza', 1000], ['alan', 1e9]]) z[k] = sy(s[k], m);
  if (s.teminatay !== undefined) z.teminatay = sy(s.teminatay, 240); if (SOZ_TUR.includes(s.tur)) z.tur = s.tur;
  for (const k in ob(s.bitti)) if (/^[a-z]{2,12}$/.test(k) && s.bitti[k]) z.bitti[k] = true;
  const f = ob(p.ff); b.ff.uygula = !!f.uygula; if (f.B !== undefined) b.ff.B = sayi(f.B, 0, 5);
  for (const [k] of FF_GIRDI) { const x = sy(ob(f.kat)[k], 1), y = sy(ob(f.temel)[k], 1e9); if (x !== '') b.ff.kat[k] = x; if (y !== '') b.ff.temel[k] = y; }
  for (const k of ['gelir', 'gider']) if (ob(p.nakit)[k] !== undefined) b.nakit[k] = sayi(p.nakit[k], 0, 720);
  const hk = new Set(n.hakedisler.map(h => h.id));
  b.metraj = al(p.metraj).filter(r => kl.has(r.kalemId)).map(r => ({ id: r.id, kalemId: r.kalemId, donem: hk.has(r.donem) ? r.donem : '', yer: yazi(r.yer), adet: sy(r.adet), boy: sy(r.boy), en: sy(r.en), yuk: sy(r.yuk), minha: !!r.minha }));
  for (const k in ob(p.analiz)) if (kl.has(k)) { const a = ob(p.analiz[k]); b.analiz[k] = { satirlar: al(a.satirlar).map(r => ({ id: r.id, tur: ANALIZ_TUR.includes(r.tur) ? r.tur : ANALIZ_TUR[0], ad: yazi(r.ad), birim: yazi(r.birim), miktar: sy(r.miktar), fiyat: sy(r.fiyat) })), genel: sayi(a.genel, 0, 100), kar: sayi(a.kar, 0, 100) }; }
  const say = (o, l) => { const r = {}; for (const k of l) { const v = sy(ob(o)[k], 99999); if (v) r[k] = v; } return r; }, gt = new Set();
  b.gunluk = al(p.gunluk).filter(g => tar(g.tarih) && !gt.has(g.tarih) && gt.add(g.tarih)).map(g => ({ id: g.id, tarih: g.tarih, hava: HAVA.includes(g.hava) ? g.hava : HAVA[0], isi: yazi(g.isi).slice(0, 20), durdu: !!g.durdu, isler: yazi(g.isler), gelen: yazi(g.gelen), sorun: yazi(g.sorun), yazan: yazi(g.yazan), personel: say(g.personel, PERSONEL), makine: say(g.makine, MAKINE) })).sort((a, c) => a.tarih < c.tarih ? -1 : 1);
  b.stok = al(p.stok).map(x => ({ id: x.id, ad: yazi(x.ad), birim: yazi(x.birim), min: sy(x.min) })); const st = new Set(b.stok.map(x => x.id));
  b.hareket = al(p.hareket).filter(x => st.has(x.stokId) && tar(x.tarih)).map(x => ({ id: x.id, stokId: x.stokId, tarih: x.tarih, tur: x.tur === 'Çıkış' ? 'Çıkış' : 'Giriş', miktar: sayi(x.miktar, 0, 1e12), yer: yazi(x.yer), belge: yazi(x.belge) }));
  b.taseronlar = al(p.taseronlar).map(t => { const k = al(t.kalemler).map(x => ({ id: x.id, kod: yazi(x.kod), ad: yazi(x.ad), birim: yazi(x.birim), miktar: sayi(x.miktar, 0, 1e12), satis: sayi(x.satis, 0, 1e12), kalemId: kb(x.kalemId) })); return { id: t.id, ad: yazi(t.ad), konu: yazi(t.konu), ilgili: yazi(t.ilgili), tarih: tar(t.tarih), bitis: tar(t.bitis), belge: tar(t.belge), not: yazi(t.not), kalemler: k, hakedisler: A.hak(al(t.hakedisler), k) }; });
  b.izleme = (Array.isArray(p.izleme) ? p.izleme : []).filter(x => x && tar(x.tarih)).map(x => ({ tarih: x.tarih, yuzde: sayi(x.yuzde, 0, 100) })).sort((a, c) => a.tarih < c.tarih ? -1 : 1).slice(-1500);
  return b;
}
