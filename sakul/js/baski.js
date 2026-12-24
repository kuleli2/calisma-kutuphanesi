/* Yazdırma: içerik #baski'ye konur, ekranda görünmez, yalnız baskıda çıkar */
'use strict';
function yazdir(html, boyut) { $('#baski').innerHTML = html; let s = $('#baskis'); if (!s) { s = document.createElement('style'); s.id = 'baskis'; document.head.append(s); } s.textContent = `@page{size:${boyut};margin:${boyut.startsWith('A3') ? '8mm' : '14mm'}}`; setTimeout(() => window.print(), 60); }
const baskiUst = (ad, alt) => `<header class="bust"><div><h1>${K(ad)}</h1><p>${alt}</p></div><p>${K(P.sozlesme.isveren)}${P.sozlesme.no ? `<br>Sözleşme no: ${K(P.sozlesme.no)}` : ''}</p></header>`;
const imza = l => `<div class="imza">${l.map(x => `<div>${x}</div>`).join('')}</div>`;
function baskiHakedis(o, i, ad, imzalar) {
  const h = o.hakedisler[i], onc = o.hakedisler[i - 1], s = Motor.hakedisHesapla(o, i);
  yazdir(baskiUst(ad, `${i + 1} no’lu hakediş, ${trTarih(h.tarih)}. Durum: ${h.durum}`) + `<table class="liste"><thead><tr><th>Poz</th><th>Açıklama</th><th>Birim</th><th class="s">Sözleşme</th><th class="s">Önceki</th><th class="s">Toplam</th><th class="s">Bu dönem</th><th class="s">Birim fiyat</th><th class="s">Tutar</th></tr></thead><tbody>${o.kalemler.map(k => { const a = onc ? onc.miktar[k.id] || 0 : 0, b = h.miktar[k.id] || 0; return `<tr><td>${K(k.kod)}</td><td>${K(k.ad)}</td><td>${K(k.birim)}</td><td class="s">${sf(k.miktar, 3)}</td><td class="s">${sf(a, 3)}</td><td class="s">${sf(b, 3)}</td><td class="s">${sf(b - a, 3)}</td><td class="s">${para(k.satis)}</td><td class="s">${para(Motor.kurus(b * k.satis) - Motor.kurus(a * k.satis))}</td></tr>`; }).join('')}</tbody></table><div class="yarim">${icmal(s)}</div>${imza(imzalar)}`, 'A4 landscape');
}
function baskiGunluk(g) {
  const s = (ad, l, k) => { const v = l.filter(x => g[k][x]); return `<section><h2>${ad}</h2>${v.length ? `<table class="kunye"><tbody>${v.map(x => `<tr><th>${x}</th><td>${sf(g[k][x])}</td></tr>`).join('')}</tbody></table>` : '<p>Yok.</p>'}</section>`; }, m = (a, v) => `<section><h2>${a}</h2><p class="cok">${K(v) || 'Yok.'}</p></section>`;
  yazdir(baskiUst(P.ad, `Günlük rapor, ${trTarih(g.tarih)}`) + `<p>Hava: ${g.hava}${g.isi ? `, sıcaklık ${K(g.isi)} °C` : ''}${g.durdu ? '. <b>İş durdu.</b>' : ''}</p>${m('Yapılan işler', g.isler)}${m('Gelen malzeme', g.gelen)}${m('Sorun, ziyaret, talimat', g.sorun)}<div class="iki">${s(`Personel (${kisiSay(g)} kişi)`, PERSONEL, 'personel')}${s('Makine', MAKINE, 'makine')}</div>${imza([K(g.yazan) || 'Düzenleyen', 'Şantiye şefi', 'Kontrol'])}`, 'A4 portrait');
}
function baskiMetraj() {
  const hs = P.hakedisler.findIndex(h => h.id === metDonem), l = P.kalemler.map(k => [k, P.metraj.filter(r => r.kalemId === k.id && r.donem === metDonem)]).filter(x => x[1].length); if (!l.length) return bildir('Bu dönemde metraj satırı yok.');
  yazdir(baskiUst(P.ad, metDonem ? `Yeşil defter, ${hs + 1} no’lu hakediş dönemi` : 'Keşif metrajı') + `<table class="liste"><thead><tr><th>Yer / açıklama</th><th class="s">Adet</th><th class="s">Boy</th><th class="s">En</th><th class="s">Yükseklik</th><th class="s">Miktar</th></tr></thead><tbody>${l.map(([k, r]) => `<tr class="bgr"><th colspan="5">${K(k.kod)} ${K(k.ad)} (${K(k.birim)})</th><th class="s">${sf(r.reduce((a, x) => a + metrajSatir(x), 0), 3)}</th></tr>` + r.map(x => `<tr><td>${K(x.yer)}${x.minha ? ' (minha)' : ''}</td>${['adet', 'boy', 'en', 'yuk'].map(a => `<td class="s">${x[a] === '' ? '' : sf(x[a], 3)}</td>`).join('')}<td class="s">${sf(metrajSatir(x), 3)}</td></tr>`).join('')).join('')}</tbody></table>${imza(['Düzenleyen', 'Kontrol'])}`, 'A4 portrait');
}
/* A3 yatay iş programı: açık satırlar, sayfa başına 42 */
function baskiProgram() {
  if (H.hata || !P.isler.length) return bildir('Yazdırılacak iş yok.');
  const R = 23, UST = 40, SOL = 584, G = 1580, N = 42, kes = (s, n) => s.length > n ? s.slice(0, n - 1) + '…' : s;
  const bolum = [gorunen().map(i => { const t = P.isler[i], s = H.son[t.id]; return { no: i + 1, id: t.id, ad: t.ad || 'Adsız iş', sev: t.seviye, s, oz: s.ozet, mil: s.kilometre, kr: s.kritik && s.yuzde < 100, renk: { tasarim: '#4a70ad', izin: '#a87716' }[t.kayit] || '#2b7276', onc: t.oncul }; }), ayakProgram(P, H, bugun()).filter(x => x.gorunur).map(x => ({ no: '', id: x.id, ad: x.ad, sev: x.seviye, s: { bas: x.bas, bit: x.bit, sure: x.sure, yuzde: x.yuzde }, oz: x.ozet, mil: x.mil, renk: '#2c7348', onc: [] }))].filter(x => x.length), sayfa = []; let q0 = 0; const topl = bolum.reduce((a, x) => a + Math.ceil(x.length / N), 0);
  for (const l of bolum) {
  const ilk = l.reduce((a, x) => x.s.bas < a ? x.s.bas : a, l[0].s.bas).slice(0, 8) + '01', son = Motor.gunEkle(ayEkle(l.reduce((a, x) => x.s.bit > a ? x.s.bit : a, l[0].s.bit).slice(0, 8) + '01', 1), -1), k = (G - SOL) / (Motor.gunFark(ilk, son) + 1), X = t => SOL + Motor.gunFark(ilk, t) * k, ay = aylar(ilk, son), at = Math.max(1, Math.ceil(44 / (k * 30)));
  for (let q = 0; q < l.length; q += N) {
    const b = l.slice(q, q + N), Y = UST + b.length * R; let g = `<rect width="${G}" height="${UST}" fill="#eceff0"/>`;
    ay.forEach((m, i) => { const x = X(m + '-01'); g += `<path d="M${x} ${i % at ? UST - 6 : 0}V${Y}" stroke="#ccd3d5" stroke-width=".7"/>`; if (i % at === 0) g += `<text x="${x + 3}" y="25" font-size="10.5">${ayAd(m)}</text>`; });
    for (const [x, a] of [[6, 'No'], [36, 'İş'], [352, 'Süre'], [396, 'Başlangıç'], [470, 'Bitiş'], [552, '%']]) g += `<text x="${x}" y="25" font-weight="700" font-size="11">${a}</text>`;
    const yer = {};
    b.forEach((o, i) => { const y = UST + i * R, m = y + R / 2, x = X(o.s.bas), w = X(Motor.gunEkle(o.s.bit, 1)) - x, kal = o.oz ? 'font-weight="700"' : ''; yer[o.id] = { x: o.mil ? x + k : x, x2: o.mil ? x + k : x + w, y: m, oz: o.oz };
      g += `<path d="M0 ${y + R}H${G}" stroke="#e0e5e6" stroke-width=".7"/><g font-size="11" ${kal}><text x="6" y="${m + 4}">${o.no}</text><text x="${36 + o.sev * 10}" y="${m + 4}">${K(kes(o.ad, 54 - o.sev * 2))}</text><text x="352" y="${m + 4}">${o.s.sure}</text><text x="396" y="${m + 4}">${trTarih(o.s.bas)}</text><text x="470" y="${m + 4}">${trTarih(o.s.bit)}</text><text x="552" y="${m + 4}">${o.s.yuzde}</text></g>`;
      const r = o.kr ? '#bd3f2b' : o.renk; g += o.oz ? `<path d="M${x} ${m - 5}H${x + w}V${m + 4}l-4-4H${x + 4}l-4 4z" fill="#1c2326"/>` : o.mil ? `<path d="M${x + k} ${m - 6}l6 6-6 6-6-6z" fill="${r}"/>` : `<rect x="${x}" y="${m - 6}" width="${Math.max(1.5, w)}" height="12" fill="${r}" opacity=".4"/><rect x="${x}" y="${m - 6}" width="${w * o.s.yuzde / 100}" height="12" fill="${r}"/>`; });
    b.forEach(o => { if (!o.oz) for (const p of o.onc) { const a = yer[p.id], c = yer[o.id]; if (!a || a.oz) continue; const x1 = p.tip[0] === 'F' ? a.x2 : a.x, x2 = p.tip[1] === 'S' ? c.x : c.x2; g += `<path d="M${x1} ${a.y}h3V${c.y}H${x2}" fill="none" stroke="#8a9699" stroke-width=".8"/>`; } });
    const bx = X(bugun()); if (bx > SOL && bx < G) g += `<path d="M${bx} ${UST}V${Y}" stroke="#d0700f" stroke-width="1.4" stroke-dasharray="4 3"/>`;
    sayfa.push(`<section class="a3">${baskiUst(P.ad, `İş programı, ${trTarih(bugun())}. ${trTarih(H.bas)} – ${trTarih(H.bit)}. Sayfa ${++q0} / ${topl}`)}<svg viewBox="0 0 ${G} ${Y}" font-family="Archivo,Segoe UI,sans-serif" fill="#1c2326">${g}</svg><p class="acik">Kırmızı: kritik iş. Mavi: tasarım. Hardal: resmî izin. Yeşil: karbon ve su verisi. Koyu kısım tamamlanan. Süreler iş günüdür.</p></section>`);
  } }
  yazdir(sayfa.join(''), 'A3 landscape');
}
