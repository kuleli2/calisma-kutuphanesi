// Telefonu tanıtma ekranı: aynı kapının birkaç fotoğrafı → kameranın gerçek odağı. Fotoğraflar kaydedilmez, yalnız bellekte durur.
import { e, svg, dugme, bildir, alanGir } from './arac.js'; import * as depo from './depo.js'; import { sahne } from './sahne.js'; import { resimAc } from './liste.js';
import { sirala, disbukey } from './geo.js'; import { pikselOdak } from './exif.js'; import { dortgenBul, kenaraOturt, kenarNoktalari, koseyeOturt, griYap } from './kose.js'; import { tanit, ENAZ, ENCOK } from './kalibre.js'; import { say, sayiOku } from './bicim.js';

// Kapının beş çekimde nasıl görüneceği
const CEKIM = [['Tam karşıdan', 0, 0], ['Soldan', -34, 0], ['Sağdan', 34, 0], ['Soldan, çömelerek', -30, -20], ['Sağdan, kolunu kaldırarak', 30, 20]];
const gorunus = (yaw, pitch) => { const a = yaw * Math.PI / 180, b = pitch * Math.PI / 180, p = [[-.45, -1.02], [.45, -1.02], [.45, 1.02], [-.45, 1.02]].map(([x, y]) => { const X = Math.cos(a) * x, Z0 = -Math.sin(a) * x, Y = Math.cos(b) * y - Math.sin(b) * Z0, Z = Math.sin(b) * y + Math.cos(b) * Z0 + 2.5; return [30 + X / Z * 74, 40 + Y / Z * 74]; });
  return svg('svg', { viewBox: '0 0 60 80', class: 'cekim', 'aria-hidden': 'true' }, svg('rect', { x: .75, y: .75, width: 58.5, height: 78.5 }), svg('polygon', { points: p.map(q => q.map(v => v.toFixed(1)).join()).join(' ') })); };

export async function tanitEkran(ekran, git) {
  let en = null, boy = null, kapandi = false, s = null; const G = [], bekle = y => { const b = e('div', { class: 'bekle', role: 'status' }, y); document.body.append(b); return () => b.remove(); }, nefes = () => new Promise(ok => setTimeout(ok, 40));
  const sayfa = (baslik, geri, ...i) => { s?.kapat(); s = null; document.body.dataset.ekran = 'tanit'; ekran.replaceChildren(e('div', { class: 'sayfa' }, e('header', { class: 'tepe' }, dugme('', geri, { class: 'ikon', simge: 'geri', etiket: 'Geri' }), e('h1', {}, baslik)), i)); scrollTo(0, 0); };

  function giris(uyari) {
    const eg = alanGir('Eni', { birim: 'cm', value: en ? say(en * 100, 1) : '' }), bg = alanGir('Boyu', { birim: 'cm', value: boy ? say(boy * 100, 1) : '' });
    const oku = () => { let ok = true; const v = [eg, bg].map(q => { const n = sayiOku(q.g.value), iyi = n >= 20 && n <= 1000; q.g.toggleAttribute('aria-invalid', !iyi); if (!iyi && ok) { q.g.focus(); ok = false; } return n / 100; }); if (ok) [en, boy] = v; return ok; }, hazir = G.length && G.every(g => g.p);
    const sec = () => { if (!oku()) return; const g = e('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, onchange: () => { const l = [...g.files]; g.remove(); if (l.length) al(l); } }); document.body.append(g); g.click(); };
    sayfa('Telefonunu tanıt', () => git('ayar'), uyari && e('p', { class: 'uyari', role: 'alert' }, uyari),
      e('p', {}, 'Mira kameranı şimdilik fotoğrafın etiketindeki yuvarlak değerle tanıyor. Bir kapıyı farklı açılardan çekersen gerçek odağı kendisi bulur. Bir kere yapman yeter.'),
      e('section', {}, e('h2', {}, '1. Kapıyı ölç'), e('p', {}, 'Kapalı bir oda kapısı ya da pencere seç. Hep aynı kenarı ölç: ya kanadın ya kasanın dışı. Metreyi iki ayrı yerde tut, fark varsa başka kapı seç.'), e('div', { class: 'ikili' }, eg, bg)),
      e('section', {}, e('h2', {}, '2. Beş fotoğraf çek'), e('ol', { class: 'cekimler' }, CEKIM.map(([a, y, p]) => e('li', {}, gorunus(y, p), e('span', {}, a)))), e('p', {}, 'Telefonun kendi kamerasıyla, 1x’te, telefonu dik tutarak. Kapının dört köşesi de karede olsun ve kareyi olabildiğince doldursun. Yandan çekerken iki adım yana geç.')),
      e('section', {}, e('h2', {}, '3. Hepsini birden seç'), hazir ? dugme('Aynı fotoğraflarla hesapla', () => { if (oku()) hesapla(); }, { class: 'dugme ana buyuk' }) : null, dugme(G.length ? 'Fotoğrafları yeniden seç' : 'Fotoğrafları seç', sec, { class: G.length ? 'dugme genis' : 'dugme ana buyuk', simge: 'galeri' }), G.length ? dugme('Köşelere dön', () => { if (oku()) kose(0); }, { class: 'dugme genis' }) : null, e('p', { class: 'not' }, `En az ${ENAZ}, en çok ${ENCOK} fotoğraf. Yalnız hesap için açılır, Mira’ya kaydedilmez.`)));
  }

  async function al(l) {
    const bit = bekle('Fotoğraflar okunuyor'), fazla = l.length > ENCOK; G.length = 0; const kotu = { etiket: 0, acilmadi: 0, baska: 0 };
    try { for (const d of l.slice(0, ENCOK)) { await nefes(); if (kapandi) return; try { const a = await resimAc(d); a.t.width = 0; if (!a.kam) kotu.etiket++; else G.push({ d, kam: a.kam, model: a.x.model, f35: a.od.f35, w: a.w, h: a.h, p: null, s: null, elle: false }); } catch { kotu.acilmadi++; } } } finally { bit(); }
    const say2 = new Map(); for (const g of G) say2.set(g.kam, (say2.get(g.kam) || 0) + 1); const cok = [...say2].sort((a, b) => b[1] - a[1])[0]?.[0]; for (let i = G.length; i--;) if (G[i].kam !== cok) { G.splice(i, 1); kotu.baska++; }
    const n = [kotu.etiket && `${kotu.etiket} fotoğrafta kamera bilgisi yok ya da yakınlaştırılmış; telefonun kendi kamerasıyla 1x’te çekilmiş asıl dosyayı seç.`, kotu.baska && `${kotu.baska} fotoğraf başka mercekle ya da başka en boy oranında çekilmiş.`, kotu.acilmadi && `${kotu.acilmadi} dosya açılamadı.`].filter(Boolean).join(' ');
    if (G.length < ENAZ) { const v = G.length; G.length = 0; giris(`Kullanılabilir ${v} fotoğraf var, en az ${ENAZ} gerekiyor. ${n}`); return; }
    if (n || fazla) bildir(n || `İlk ${ENCOK} fotoğraf alındı.`, 6000); kose(0);
  }

  // Köşe onayı: her fotoğraf sırayla açılır, dörtgen kendiliğinden aranır.
  async function kose(i, uyari) {
    const g = G[i], bit = bekle('Kapı aranıyor'); await nefes(); let a; try { a = await resimAc(g.d); } catch { bildir('Fotoğraf yeniden açılamadı.'); giris(); return; } finally { bit(); } if (kapandi) return;
    const im = a.t.getContext('2d').getImageData(0, 0, a.w, a.h), gri = griYap(im.data, a.w, a.h), sB = Math.max(1, a.w / 2400); let p = g.p ? g.p.map(q => [...q]) : null, elle = !!g.p;
    const k = Math.min(1, 900 / Math.max(a.w, a.h)), kc = e('canvas', { width: Math.round(a.w * k), height: Math.round(a.h * k) }), kx = kc.getContext('2d', { willReadFrequently: true }); kx.imageSmoothingQuality = 'high'; kx.drawImage(a.t, 0, 0, kc.width, kc.height); const kr = kx.getImageData(0, 0, kc.width, kc.height).data;
    const ara = q => { const b = dortgenBul(kr, kc.width, kc.height, [q[0] * k, q[1] * k]); if (!b) return null; const r = b.map(v => [v[0] / k, v[1] / k]); return kenaraOturt(gri, r, Math.max(6, 5 / k)) || r; };
    const buyuk = q => { const X = q.map(v => v[0]), Y = q.map(v => v[1]); return (Math.max(...X) - Math.min(...X)) * (Math.max(...Y) - Math.min(...Y)) > .08 * a.w * a.h; };
    if (!p) for (const [x, y] of [[.5, .5], [.5, .35], [.5, .65], [.42, .5], [.58, .5]]) { const q = ara([a.w * x, a.h * y]); if (q && buyuk(q)) { p = q; break; } }
    const tuval = e('canvas', { class: 'tuval', 'aria-label': `${i + 1}. fotoğraf` }), alt = e('div', { class: 'altlik' }), adim = e('header', { class: 'ust' }); s?.kapat(); document.body.dataset.ekran = 'foto'; ekran.replaceChildren(e('div', { class: 'olcum' }, adim, tuval, alt));
    const ciz = (x, yer, _, b) => { if (!p) return; for (const [w, r] of [[b ? 2 : 4.5, 'rgba(0,0,0,.6)'], [b ? 1 : 2, '#fff']]) { x.beginPath(); p.forEach((q, j) => j ? x.lineTo(...yer(q)) : x.moveTo(...yer(q))); if (p.length === 4) x.closePath(); x.lineWidth = w; x.strokeStyle = r; x.stroke(); } for (const q of p) { const o = yer(q); for (const [w, r] of [[b ? 1.5 : 4, '#14181a'], [b ? 1 : 2, '#fff']]) { x.beginPath(); x.arc(...o, b ? 4 : 10, 0, 7); x.lineWidth = w; x.strokeStyle = r; x.stroke(); } } };
    const oturt = q => koseyeOturt(gri, q, Math.max(6, Math.min(16, 13 / s.olcek()))) || q;
    s = sahne(tuval, { ciz, noktalar: () => p || [], aktif: () => !p || p.length < 4, basla: q => { if (!p && !elle) { const r = ara(q); if (r) { p = r; s.odakla(p); panel(); s.yenile(); return null; } elle = true; } p ??= []; p.push(q); return p.length - 1; }, tasi: (j, q) => { if (p) p[j] = q; }, bitir: (j, iptal, yeni, oynadi) => { if (!p) return; if (iptal && yeni) p.splice(j, 1); else if (yeni || oynadi) p[j] = oturt(p[j]); if (p.length === 4 && yeni) p = sirala(p); panel(); s.yenile(); }, dokun: () => {} });
    s.resimKoy(a.t, a.w, a.h); if (p) s.odakla(p);
    const geri = () => i ? kose(i - 1) : giris(), ileri = () => {
      if (!disbukey(p)) { bildir('Köşeler çapraz duruyor. Baştan koy.'); return; } const kn = kenarNoktalari(gri, p, Math.max(5, 4 * sB)); Object.assign(g, { p, kenar: kn.some(Boolean) ? kn : null, s: 2 * sB }); a.t.width = 0; const j = G.findIndex(x => !x.p); if (j >= 0) kose(j); else hesapla(); };
    function panel() {
      const n = p?.length || 0; adim.replaceChildren(dugme('', geri, { class: 'ikon', simge: 'geri', etiket: 'Geri' }), e('div', { class: 'baslik' }, e('b', {}, `Fotoğraf ${i + 1} / ${G.length}`)));
      alt.replaceChildren(...[uyari && e('p', { class: 'uyari' }, uyari), e('p', { class: 'ipucu' }, n === 4 ? `Dört köşe, metreyle ölçtüğün ${say(en * 100, 1)} × ${say(boy * 100, 1)} cm’nin köşeleri mi? Değilse sürükle.` : elle ? `Kapının köşelerine dokun (${n}/4).` : 'Kapıyı bulamadım. İçine dokun, yine olmazsa köşelerini koyarsın.'),
        e('div', { class: 'sira' }, n ? dugme('Baştan koy', () => { p = null; elle = true; s.sigdir(); panel(); }) : !elle && dugme('Köşeleri elle koy', () => { elle = true; panel(); }), dugme('Bu fotoğrafı atla', () => { if (G.length <= ENAZ) { bildir(`En az ${ENAZ} fotoğraf gerekiyor.`); return; } G.splice(i, 1); a.t.width = 0; const j = G.findIndex(x => !x.p); if (j >= 0) kose(j); else hesapla(); }), n === 4 && dugme('Doğru, devam', ileri, { class: 'dugme ana' }))].filter(Boolean));
    }
    panel();
  }

  async function hesapla() {
    const bit = bekle('Kamera hesaplanıyor'); await nefes(); let r; try { r = tanit(G.map(g => ({ foto: { w: g.w, h: g.h, f: pikselOdak(g.f35, g.w, g.h) }, p: g.p, s: g.s, kenar: g.kenar })), en, boy); } catch (h) { console.error(h); r = { tamam: false, neden: 'uyum' }; } finally { bit(); } if (kapandi) return;
    if (r.tamam) return sonuc(r);
    if (r.neden === 'foto') return kose(r.no, 'Bu fotoğraf ötekilerle uyuşmuyor. Köşelerden biri kaymış olabilir; değilse atla.');
    const cm = v => say(v * 100, 1), don = dugme('Köşeleri gözden geçir', () => kose(0), { class: 'dugme genis' }), olc = dugme('Ölçüyü düzelt', () => giris(), { class: 'dugme genis' });
    const Y = { ters: ['En ile boy yer değiştirmiş', 'Fotoğraflara göre yazdığın enle boy ters duruyor.', [dugme('Yer değiştir', () => { [en, boy] = [boy, en]; hesapla(); }, { class: 'dugme ana genis' }), olc]], olcu: ['Ölçüler tutmuyor', `Fotoğraflara göre kapının biçimi ${cm(en)} × ${cm(boy)} cm değil. Boyu doğruysa eni ${cm(r.en)} cm, eni doğruysa boyu ${cm(r.boy)} cm olmalı. Metreyle yeniden bak; köşeleri ölçtüğün yerden başka kenara koymuş da olabilirsin.`, [olc, don]],
      aci: ['Açılar yetmedi', 'Fotoğrafların çoğu karşıdan çekilmiş, odak bunlardan anlaşılmıyor. İki adım sola ve sağa geçerek çektiklerini de ekleyip yeniden seç.', [dugme('Yeniden seç', () => giris(), { class: 'dugme ana genis' })]], uyum: ['Sonuç çıkmadı', 'Köşeler, ölçüler ve kamera birbirini tutmuyor. Kapı eğri olabilir ya da köşeler farklı kenarlara konmuştur.', [don, olc]] }[r.neden];
    sayfa(Y[0], () => giris(), e('p', {}, Y[1]), Y[2]);
  }

  function sonuc(r) {
    const g = G[0], f35 = g.f35 * r.oran, d = r.deneme, mutlak = k => d.reduce((t, x) => t + Math.abs(x[k]), 0) / d.length, orta = k => d.reduce((t, x) => t + x[k], 0) / d.length, a = mutlak('once'), b = mutlak('sonra'), cm = v => say(v * 100, 1), isaret = v => (v >= .0005 ? '+' : v <= -.0005 ? '−' : '') + cm(Math.abs(v)), iyi = d.length && b < a * .9 && b < orta('sonraPay');
    const kotu = d.length && b > a * 1.1, asan = d.some(x => Math.abs(x.sonra) > 1.3 * x.sonraPay);
    const kaydet = () => { depo.kameraKoy({ kam: g.kam, ad: `${g.model}, ${say(g.f35, 0)} mm mercek`, oran: Math.max(g.w, g.h) / Math.min(g.w, g.h), tarih: new Date().toISOString(), adet: G.length, f35, k1: r.k1, fGuven: r.fGuven, k1Guven: r.k1Guven }); if (depo.ayar().kameralar[0]?.kam !== g.kam) { bildir('Kaydedilemedi. Gizli sekmede olabilirsin.'); return; } bildir('Kaydedildi. Bu kamerayla alacağın yeni fotoğraflarda kullanılacak.', 5000); git('ayar'); };
    sayfa('Sonuç', () => giris(),
      e('p', {}, `Etikette ${say(g.f35, 0)} mm yazıyor, kameranın odağı ${say(f35, 1)} mm çıktı (±${say(f35 * 1.96 * r.fGuven, 1)}).`),
      e('section', {}, e('h2', {}, 'Kendi kapında denedim'), e('p', {}, `Her fotoğrafta boyu yalnız enden hesapladım. Kamerayı da o fotoğrafı katmadan, ötekilerden öğrendim. Metreyle ölçtüğün ${cm(boy)} cm’den farkı:`),
        e('table', { class: 'deneme' }, e('thead', {}, e('tr', {}, e('th', { scope: 'col' }, 'Fotoğraf'), e('th', { scope: 'col' }, 'Tanımadan'), e('th', { scope: 'col' }, 'Tanıyınca'))), e('tbody', {}, d.map((x, i) => e('tr', {}, e('th', { scope: 'row' }, String(i + 1)), e('td', {}, `${isaret(x.once)} cm`), e('td', {}, `${isaret(x.sonra)} cm`)))), e('tfoot', {}, e('tr', {}, e('th', { scope: 'row' }, 'Ortalama fark'), e('td', {}, `${cm(a)} cm`), e('td', {}, `${cm(b)} cm`)))),
        e('p', { class: kotu || asan ? 'uyari' : 'not' }, asan ? 'Farklardan biri beklenen paydan büyük. Kaydetmeden önce köşeleri ve ölçüyü gözden geçir.' : kotu ? 'Tanıyınca fark büyüdü. Bunu kaydetme; köşeleri gözden geçir ya da başka bir kapıyla yeniden dene.' : iyi ? `Hesaptaki pay da ±${cm(orta('oncePay'))} cm’den ±${cm(orta('sonraPay'))} cm’ye indi.` : `Belirgin fark yok: kameranın etiketi zaten doğruya yakınmış. Kaydedersen pay ±${cm(orta('oncePay'))} cm’den ±${cm(orta('sonraPay'))} cm’ye iner.`)),
      e('p', { class: 'not' }, 'En çok, pencerenin ya da kapının tek kenarını bildiğinde işe yarar. A4 kâğıtla ölçerken pek fark etmez. Yalnız bu mercek için geçerlidir; geniş açı ve yakın çekim merceği ayrı tanıtılır.'),
      dugme('Kaydet', kaydet, { class: kotu || asan ? 'dugme genis' : 'dugme ana genis' }), dugme('Köşeleri gözden geçir', () => kose(0), { class: 'dugme genis' }), dugme('Vazgeç', () => git('ayar'), { class: 'bag' }));
  }
  giris(); return () => { kapandi = true; s?.kapat(); G.length = 0; };
}
