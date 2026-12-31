/* Çatı takip: ekran. Kayıtlar yalnız bu tarayıcıda (localStorage) durur, hiçbir yere gönderilmez. */
{
  const H = Hesap, $ = s => document.querySelector(s), ANAHTAR = 'sakul-cati-v1';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const say = (v, n = 1) => Number(v).toLocaleString('tr-TR', { minimumFractionDigits: n, maximumFractionDigits: n }), yuzde = v => '%' + Math.floor(v * 100 + 1e-9), mik = (v, br) => say(v, br === 'adet' ? 0 : 1);
  const bugun = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const tarih = g => g.split('-').reverse().join('.'), gunNo = g => Math.round(Date.parse(g + 'T00:00:00Z') / 864e5), noGun = n => new Date(n * 864e5).toISOString().slice(0, 10);
  const DURUM = ['Bekliyor', 'Sürüyor', 'Bitti'];

  const ornekVeri = () => { const modeller = H.ORNEK(); return { tur: 'cati-takip', v: 1, ornek: true, kisi: '', modeller, kayitlar: H.ornekKayit(modeller, bugun()) }; };
  let bozuk = false, ham = null;
  const oku = () => { try { const s = localStorage.getItem(ANAHTAR); if (!s) return null; ham = s; const v = H.dogrula(JSON.parse(s)); if (!v) bozuk = true; return v; } catch (e) { bozuk = true; return null; } };
  let D = oku() || ornekVeri();
  if (bozuk && ham) try { localStorage.setItem(ANAHTAR + '-okunamayan', ham); } catch (e) { }
  let modeller = [], ogeler = new Map(), durum = new Map(), sahne = null;
  const U = { model: 'tum', gor: '3b', kad: null, hizli: false, coklu: false, adlar: false, secim: new Set(), gun: null, bas: null, son: null, tarih: '', not: '' };

  function bildir(m) { const b = $('#bildirim'); b.textContent = m; b.classList.add('ac'); clearTimeout(bildir.t); bildir.t = setTimeout(() => b.classList.remove('ac'), 2800); }
  let kayitHatasi = false;
  function sakla() { try { localStorage.setItem(ANAHTAR, JSON.stringify(D)); kayitHatasi = false; } catch (e) { if (!kayitHatasi) bildir('Tarayıcı kayda izin vermiyor. Sayfayı kapatmadan yedek al.'); kayitHatasi = true; } }
  function modelleriKur() { modeller = D.modeller.map(H.modelKur); ogeler = new Map(modeller.flatMap(m => m.ogeler.map(o => [o.id, o]))); if (U.model !== 'tum' && !modeller.some(m => m.id === U.model)) U.model = 'tum'; U.secim = new Set([...U.secim].filter(i => ogeler.has(i))); }
  const aktif = () => U.model === 'tum' ? modeller : modeller.filter(m => m.id === U.model);
  const aktifOge = () => aktif().flatMap(m => m.ogeler), modelAdi = o => modeller.find(m => m.id === o.model).ad;
  const kilitli = () => !!U.gun;

  /* ---- işaretleme ---- */
  function isaretle(ids, k, s, y = null) {
    if (kilitli()) return bildir('Geçmiş bir güne bakıyorsun. İşaretlemek için bugüne dön.');
    const g = U.tarih && H.tarihMi(U.tarih) ? U.tarih : bugun(); if (g > bugun()) return bildir('İmalat tarihi bugünden ileri olamaz.');
    const hedef = ids.filter(i => ogeler.get(i).tur === H.kadTur(k) && (y == null ? H.KAD[k].yuz ? Array.from({ length: 4 }, (_, q) => H.yuzDurum(durum, i, k, q)).some(q => q !== s) : H.kadDurum(durum, i, k) !== s : H.yuzDurum(durum, i, k, y) !== s)); if (!hedef.length) return;
    const b = D.kayitlar.reduce((t, r) => Math.max(t, r.b), 0) + 1, t = Date.now(), yeni = hedef.map((e, i) => ({ b, t: t + i / 1000, d: g, e, k, y, s, n: U.not.trim().slice(0, 200), w: D.kisi }));
    D.kayitlar.push(...yeni); const m = H.durumlar(D.kayitlar), tutmadi = hedef.some(e => y == null ? H.kadDurum(m, e, k) !== s : H.yuzDurum(m, e, k, y) !== s);
    if (tutmadi) { D.kayitlar.splice(-yeni.length); return bildir(`Bu iş için ${tarih(g)} gününden sonra girilmiş kayıt var. Tarihi kontrol et.`); }
    U.not = ''; sakla(); yenile(); const ad = hedef.length > 1 ? `${hedef.length} öğe` : ogeler.get(hedef[0]).ad + (y == null ? '' : ' ' + H.YUZLER[y].toLowerCase()); bildir(`${ad}: ${H.KAD[k].ad} ${DURUM[s].toLowerCase()} (${tarih(g)})`);
  }
  function geriAl() { if (kilitli() || !D.kayitlar.length) return; const b = D.kayitlar[D.kayitlar.length - 1].b, n = D.kayitlar.length; D.kayitlar = D.kayitlar.filter(r => r.b !== b); sakla(); yenile(); bildir(`Son işlem geri alındı (${n - D.kayitlar.length} kayıt).`); }
  function dokun(id, ekle) {
    if (!id) { if (!U.coklu && U.secim.size) { U.secim.clear(); yenile(); } return; }
    const o = ogeler.get(id);
    if (U.hizli && U.kad) { if (o.tur !== H.kadTur(U.kad)) return bildir(`${H.KAD[U.kad].ad} ${o.tur === 'pir' ? 'çatı bölgesine' : 'piramide'} işlenir.`); return isaretle([id], U.kad, (H.kadDurum(durum, id, U.kad) + 1) % 3); }
    if (U.coklu || ekle) U.secim.has(id) ? U.secim.delete(id) : U.secim.add(id); else U.secim = new Set(U.secim.size === 1 && U.secim.has(id) ? [] : [id]);
    yenile(); $('#panel').scrollTop = 0;
  }

  /* ---- çizim ---- */
  function yenile() {
    durum = H.durumlar(D.kayitlar, U.gun);
    $('#modeller').innerHTML = [{ id: 'tum', ad: 'Tüm çatılar' }, ...D.modeller].map(m => `<button data-model="${esc(m.id)}" aria-pressed="${m.id === U.model}">${esc(m.ad)}</button>`).join('');
    document.querySelectorAll('[data-gor]').forEach(b => b.setAttribute('aria-pressed', b.dataset.gor === U.gor));
    const rap = U.gor === 'rapor'; $('#ana').classList.toggle('tek', rap); $('#sahne').hidden = $('#panel').hidden = rap; $('#rapor').hidden = !rap; $('#plan').hidden = U.gor !== 'plan'; $('#uc').style.visibility = $('#etiket').style.visibility = U.gor === '3b' ? '' : 'hidden';
    $('#coklu').setAttribute('aria-pressed', U.coklu); $('#adlar').setAttribute('aria-pressed', U.adlar); $('#adlar').hidden = $('#sigdir').hidden = U.gor !== '3b'; $('#geri').disabled = kilitli() || !D.kayitlar.length; document.body.classList.toggle('gecmis', kilitli());
    $('#renkler').innerHTML = !U.kad && U.gor === '3b' ? '<span>Bitti: kendi rengi</span><span><i class="k1"></i>Sürüyor</span><span>Bekliyor: boş</span>' : `<span><i class="k2"></i>Bitti</span><span><i class="k1"></i>Sürüyor</span><span><i class="k0"></i>Bekliyor</span>${U.kad ? `<b>${H.KAD[U.kad].ad}</b>` : '<span>cam ve su yalıtımı</span>'}`;
    zamanCiz(); if (rap) raporCiz(); else { panelCiz(); if (U.gor === 'plan') planCiz(); }
    if (sahne) sahne.guncelle({ durum, kad: U.kad, secim: U.secim, model: U.model, adlar: U.adlar });
  }
  function zamanCiz() { const b = gunNo(bugun()), ilk = D.kayitlar.reduce((t, r) => Math.min(t, gunNo(r.d)), b), g = $('#gun'); g.min = Math.min(ilk - 1, b - 1); g.max = b; g.value = U.gun ? gunNo(U.gun) : b; $('#gunYazi').textContent = U.gun ? tarih(U.gun) : 'Bugün'; $('#oynat').textContent = oynar ? 'Durdur' : 'Oynat'; }

  function kesit(p) {
    const B = H.BAZA_H, w = 340, gen = Math.max(p.a, 4), o = Math.min(200 / gen, 92 / (p.h + B)), x = w / 2, y0 = 24 + (p.h + B) * o, a = p.a / 2 * o, r = k => ['var(--b0)', 'var(--b1)', 'var(--b2)'][H.kadDurum(durum, p.id, k)], ub = y0 - B * o, ut = ub - p.h * o;
    return `<svg class="kesit" viewBox="0 0 ${w} ${y0 + 40}" role="img" aria-label="Piramit kesiti"><path d="M20 ${y0}H${x - a}M${x + a} ${y0}H${w - 20}" stroke="var(--soluk)" stroke-width="5"/>
    <path d="M${x - a} ${ub}L${x} ${ut}L${x + a} ${ub}" fill="none" stroke="${r('cam')}" stroke-width="9" stroke-linejoin="round"/><path d="M${x - a + 9} ${ub}L${x} ${ut + 7}L${x + a - 9} ${ub}Z" fill="none" stroke="${r('karkas')}" stroke-width="4" stroke-linejoin="round"/>
    ${[x - a, x + a - 9].map((q, i) => `<path d="M${q} ${ub}h9v${B * o}h-9z" fill="${r('baza')}"/><path d="M${i ? q + 11 : q - 2} ${ub + 2}v${B * o - 2}" stroke="${r('etek')}" stroke-width="4"/>`).join('')}
    <path d="M${x - a} ${y0 + 14}H${x + a}M${x - a} ${y0 + 9}v10M${x + a} ${y0 + 9}v10M${x + a + 34} ${ut}V${ub}M${x + a + 29} ${ut}h10M${x + a + 29} ${ub}h10" stroke="var(--yazi)" fill="none"/><text x="${x}" y="${y0 + 33}" text-anchor="middle">${say(p.a, 2)} m</text><text x="${x + a + 42}" y="${(ut + ub) / 2 + 4}">${say(p.h, 2)}</text></svg>`;
  }
  const isSatiri = (k, sec) => { const l = sec.filter(o => o.tur === H.kadTur(k.id)), ds = new Set(l.map(o => H.kadDurum(durum, o.id, k.id))), tek = ds.size === 1 ? [...ds][0] : null, q = l.reduce((t, o) => t + H.miktar(o, k.id), 0), dis = kilitli() ? 'disabled' : '';
    return `<li class="is"><div><b>${k.ad}</b><small>${mik(q, k.br)} ${k.br}${tek == null ? ', karışık' : ''}</small></div><div class="uclu" role="group" aria-label="${k.ad}">${DURUM.map((d, s) => `<button ${dis} data-is="${k.id}" data-s="${s}" aria-pressed="${tek === s}">${k.yuz && s === 1 && tek === 1 ? 'Kısmen' : d}</button>`).join('')}</div>
    ${k.yuz && l.length === 1 ? `<div class="yuzler" role="group" aria-label="Cam yüzleri">${H.YUZLER.map((y, i) => { const s = H.yuzDurum(durum, l[0].id, k.id, i); return `<button ${dis} class="y${s}" data-yuz="${i}" aria-label="${y} yüzü: ${DURUM[s]}">${y}</button>`; }).join('')}</div>` : ''}</li>`; };
  const uyariYazi = u => `${u.o.ad}: ${H.KAD[u.k].ad.toLowerCase()} ${u.s === 2 ? (H.KAD[u.k].yuz && H.kadDurum(durum, u.o.id, u.k) === 1 ? 'kısmen bitti' : 'bitti') : 'sürüyor'}, ${H.KAD[u.p].ad.toLowerCase()} ${u.q ? 'bitmedi' : 'başlamadı'}`;

  function panelCiz() {
    const P = $('#panel'), sec = [...U.secim].map(i => ogeler.get(i)), acik = [...P.querySelectorAll('details[open]')].map(d => d.id), kay = P.scrollTop, od = document.activeElement, odak = od && P.contains(od) ? ['id', 'data-kad', 'data-yuz', 'data-is'].filter(a => od.hasAttribute(a)).map(a => `[${a}="${od.getAttribute(a)}"]`).join('') + (od.dataset.s ? `[data-s="${od.dataset.s}"]` : '') : '';
    if (!sec.length) {
      const l = aktifOge(), oz = H.ozet(durum, l), uy = H.siraUyari(durum, l), pir = l.filter(o => o.tur === 'pir').length, m = D.modeller.find(x => x.id === U.model), sat = k => `<li><button class="sat" data-kad="${k.id}" aria-pressed="${U.kad === k.id}"><b>${k.ad}</b><small>${mik(k.bit, k.br)} / ${mik(k.tam, k.br)} ${k.br}, ${yuzde(k.oran)}</small><span class="cubuk"><i style="width:${k.oran * 100}%"></i><i style="width:${k.tam ? k.sur / k.tam * 100 : 0}%"></i></span></button>${U.kad === k.id ? `<label class="anahtar"><input type="checkbox" id="hizli" ${U.hizli ? 'checked' : ''}>Çatıya dokununca durumu değiştir</label>` : ''}</li>`;
      P.innerHTML = `<div class="bas"><div><h2>${esc(m ? m.ad : 'Tüm çatılar')}</h2><small>${pir} piramit, ${l.length - pir} çatı bölgesi${m ? `, kot +${say(m.kot, 2)}` : ''}</small></div><strong title="Kademelerin düz ortalaması">${yuzde(H.genelOran(oz))}</strong></div>
      <p class="soluk" style="margin-bottom:12px">${D.ornek ? 'Örnek proje, ölçüler ve kayıtlar uydurmadır. ' : ''}İşaretlemek için bir çatıya, renklendirmek için bir kademeye dokun.</p>
      ${uy.length ? `<h3 class="uyari">Sıra dışı görünen işler</h3><ul class="liste">${uy.slice(0, 8).map(u => `<li><button data-git="${u.o.id}">${esc(uyariYazi(u))}</button></li>`).join('')}${uy.length > 8 ? `<li>ve ${uy.length - 8} iş daha</li>` : ''}</ul>` : ''}
      <h3>Piramitler</h3><ul class="kadlar">${oz.filter(k => H.kadTur(k.id) === 'pir').map(sat).join('')}</ul><h3>Çatı yalıtımı</h3><ul class="kadlar">${oz.filter(k => H.kadTur(k.id) === 'bol').map(sat).join('')}</ul>
      <details id="dModel"><summary>Modeller ve ölçüler</summary><p class="soluk">Kendi çatını ölçüsüyle ekleyebilirsin. Plan ve model birlikte değişir.</p><div class="dizi">${D.modeller.map(x => `<button data-duzen="${esc(x.id)}">${esc(x.ad)}</button>`).join('')}<button class="ana" id="yeniModel">Yeni çatı ekle</button></div></details>
      <details id="dVeri"><summary>Yedek ve veri</summary><p class="soluk">Kayıtlar yalnız bu tarayıcıda durur, hiçbir yere gönderilmez. Tarayıcı verisi silinirse kaybolur, düzenli yedek al.</p><div class="dizi"><button id="yedekAl">Yedek al</button><button id="yedekYukle">Yedek yükle</button><button id="bosalt" class="tehlike">Kayıtları sıfırla</button><button id="ornek" class="tehlike">Örneğe dön</button></div></details>`;
    } else {
      const p = sec[0], tek = sec.length === 1, tur = t => sec.some(o => o.tur === t), gec = tek ? D.kayitlar.filter(r => r.e === p.id && (!U.gun || r.d <= U.gun)).sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : b.t - a.t).slice(0, 12) : [], uy = H.siraUyari(durum, sec);
      P.innerHTML = `<div class="bas"><div><h2>${tek ? esc(p.ad) : sec.length + ' öğe seçili'}</h2><small>${tek ? `${esc(modelAdi(p))}, ${p.aks}` : esc([...new Set(sec.map(modelAdi))].join(', '))}</small></div><strong>${yuzde(sec.reduce((t, o) => t + H.ogeOran(durum, o), 0) / sec.length)}</strong></div>
      ${tek && p.tur === 'pir' ? kesit(p) + `<p class="soluk">${say(p.a, 2)} × ${say(p.b, 2)} m taban, ${say(H.egim(p), 1)}° ${p.a === p.b ? '' : 'en dik '}eğim, ${say(H.miktar(p, 'cam'))} m² cam</p>` : tek ? `<p class="soluk">Çatı bölgesi, piramit boşluğu düşülmüş net alan ${say(p.alan)} m²</p>` : ''}
      <div class="dizi">${tek ? '<button id="yaklas">Yaklaş</button>' : ''}<button id="siraSec">Sırayı seç</button><button id="hepsiSec">Hepsini seç</button><button id="secimYok">Bırak</button></div>
      ${uy.map(u => `<p class="uyari">${esc(uyariYazi(u))}.</p>`).join('')}
      <div class="alanlar"><label>İmalat tarihi (boşsa bugün)<input type="date" id="tarih" max="${bugun()}" value="${U.tarih}"></label><label>Kaydeden<input id="kisi" maxlength="40" autocomplete="off" value="${esc(D.kisi)}"></label><label class="tam">Sonraki işaretlemeye not<input id="not" maxlength="200" autocomplete="off" value="${esc(U.not)}"></label></div>
      ${tur('pir') ? `<h3>Piramit</h3><ul class="kadlar">${H.KADEME.pir.map(k => isSatiri(k, sec)).join('')}</ul>` : ''}${tur('bol') ? `<h3>Çatı yalıtımı</h3><ul class="kadlar">${H.KADEME.bol.map(k => isSatiri(k, sec)).join('')}</ul>` : ''}
      ${gec.length ? `<h3>Geçmiş</h3><ul class="liste">${gec.map(r => `<li>${tarih(r.d)}, ${H.KAD[r.k].ad.toLowerCase()}${r.y == null ? '' : ' ' + H.YUZLER[r.y].toLowerCase()} ${DURUM[r.s].toLowerCase()}${r.w ? `, ${esc(r.w)}` : ''}${r.n ? `<br><small>${esc(r.n)}</small>` : ''}</li>`).join('')}</ul>` : ''}`;
    }
    acik.forEach(i => { const d = document.getElementById(i); if (d) d.open = true; }); P.scrollTop = kay; if (odak) { const e = P.querySelector(odak); if (e) e.focus({ preventScroll: true }); }
  }

  /* Mimari plan: modelle aynı ölçülerden çizilir, birim metre */
  function planCiz() {
    const l = aktif(), tek = l.length === 1, x0 = Math.min(...l.map(m => m.x)), x1 = Math.max(...l.map(m => m.x + m.G)), z0 = Math.min(...l.map(m => m.z)), z1 = Math.max(...l.map(m => m.z + m.D)), kutu = $('#plan'), oran = kutu.clientHeight ? Math.max(.3, (kutu.clientWidth - 16) / Math.max(100, kutu.clientHeight - 150)) : 1;
    const en = Math.max(x1 - x0, (z1 - z0) * oran), f = Math.min(tek ? 1.5 : 3, en / 34) * (innerWidth < 860 ? 1.35 : 1), pay = tek ? f * 6.4 : f * 1.4, c = f / 14, kt = U.kad && H.kadTur(U.kad), yz = (x, y, t, s = f, e = '') => `<text x="${x}" y="${y}" font-size="${s}" ${e}>${t}</text>`;
    let s = '';
    for (const m of l) { let g = '';
      g += `<path class="cz" stroke-width="${c * 2.6}" d="M-.3-.3H${m.G + .3}V${m.D + .3}H-.3Z"/>`;
      for (const b of m.bol) { const d = kt === 'bol' ? H.kadDurum(durum, b.id, U.kad) : kt ? 0 : H.kadDurum(durum, b.id, 'su'); g += `<g class="oge" data-oge="${b.id}"><path class="bd${d} ${kt === 'bol' ? 'tam' : ''}" d="${b.parca.map(r => `M${r.x0} ${r.z0}H${r.x1}V${r.z1}H${r.x0}Z`).join('')}"/></g>`; }
      for (let i = 0; i <= m.nx; i++) g += `<path class="aks pn" stroke-width="${c * .7}" stroke-dasharray="${f} ${f / 4} ${f / 6} ${f / 4}" d="M${i * m.ax} ${tek ? -f * 1.2 : 0}V${m.D + (tek ? f * 3.4 : 0)}"/>`;
      for (let i = 0; i <= m.nz; i++) g += `<path class="aks pn" stroke-width="${c * .7}" stroke-dasharray="${f} ${f / 4} ${f / 6} ${f / 4}" d="M${tek ? -f * 3.4 : 0} ${i * m.az}H${m.G + (tek ? f * 1.2 : 0)}"/>`;
      for (const p of m.pir) { const a = p.a / 2, b = p.b / 2, k = [[-a, -b], [a, -b], [a, b], [-a, b]], yd = i => kt === 'pir' && U.kad !== 'cam' ? H.kadDurum(durum, p.id, U.kad) : kt === 'bol' ? 0 : H.yuzDurum(durum, p.id, 'cam', i);
        g += `<g class="oge" data-oge="${p.id}" transform="translate(${p.x} ${p.z})">${k.map((q, i) => `<path class="cz d${yd(i)}" stroke-width="${c}" d="M${q}L${k[(i + 1) % 4]}L0 0Z"/>`).join('')}<path class="cz" stroke-width="${c * 2}" d="M${k.join('L')}Z"/>${yz(0, 0, p.ad, Math.min(p.a / (tek ? 3.6 : 2.6), f * 1.25), `class="et" stroke-width="${f / 4}"`)}</g>`; }
      if (tek) { const dy = m.D + f * 2.3, dx = -f * 2.3, dt = -f * 2.6, ok = (x, y) => `M${x - f / 4} ${y + f / 4}l${f / 2}-${f / 2}`;
        g += `<path class="cz pn" stroke-width="${c}" d="M0 ${dy}H${m.G}M${dx} 0V${m.D}M0 ${dt}H${m.G}${ok(0, dt)}${ok(m.G, dt)}${Array.from({ length: m.nx + 1 }, (_, i) => ok(i * m.ax, dy)).join('')}${Array.from({ length: m.nz + 1 }, (_, i) => ok(dx, i * m.az)).join('')}"/>${yz(m.G / 2, dt - f * .8, say(m.G, 2))}`;
        for (let i = 0; i < m.nx; i++) g += yz((i + .5) * m.ax, dy - f * .7, say(m.ax, 2), f * .85); for (let i = 0; i < m.nz; i++) g += yz(dx - f * .7, (i + .5) * m.az, say(m.az, 2), f * .85, `transform="rotate(-90 ${dx - f * .7} ${(i + .5) * m.az})"`);
        const bal = (x, y, t) => `<circle class="cz d0" stroke-width="${c * 1.4}" cx="${x}" cy="${y}" r="${f}"/>${yz(x, y, t, f * 1.05)}`; for (let i = 0; i <= m.nx; i++) g += bal(i * m.ax, m.D + f * 4.4, i + 1); for (let i = 0; i <= m.nz; i++) g += bal(-f * 4.8, i * m.az, H.harf(i));
        g += `<g transform="translate(${m.G + f * 3.6} ${f})"><path class="cz" stroke-width="${c * 1.6}" d="M0 ${f * 2.6}V-${f}L-${f * .6} ${f * .4}M0-${f}L${f * .6} ${f * .4}"/>${yz(0, -f * 1.9, 'K', f * 1.2)}</g>`; }
      for (const i of U.secim) { const o = ogeler.get(i); if (o.model === m.id) g += o.tur === 'pir' ? `<rect class="sc pn" stroke-width="${c * 5}" x="${o.x - o.a / 2 - .2}" y="${o.z - o.b / 2 - .2}" width="${o.a + .4}" height="${o.b + .4}"/>` : `<rect class="sc pn" stroke-width="${c * 5}" x="${o.x0 + .15}" y="${o.z0 + .15}" width="${o.x1 - o.x0 - .3}" height="${o.z1 - o.z0 - .3}"/>`; }
      s += `<g transform="translate(${m.x} ${m.z})">${g}</g>`; }
    const adim = [1, 2, 5, 10, 20].find(v => v * 4 > en / 5) || 50, sy = z1 + pay + (tek ? 0 : f), sx = x0;
    s += `<g><path class="cz d2" stroke-width="${c}" d="M${sx} ${sy}h${adim}v${f / 2}h-${adim}z"/><path class="cz d0" stroke-width="${c}" d="M${sx + adim} ${sy}h${adim}v${f / 2}h-${adim}z"/>${yz(sx, sy + f * 1.4, 0, f * .9)}${yz(sx + adim, sy + f * 1.4, adim, f * .9)}${yz(sx + 2 * adim, sy + f * 1.4, 2 * adim + ' m', f * .9)}</g>`;
    $('#plan').innerHTML = `<svg viewBox="${x0 - pay} ${z0 - (tek ? f * 4.6 : pay)} ${x1 - x0 + pay * (tek ? 1.8 : 2)} ${sy + f * 2.2 - z0 + (tek ? f * 4.6 : pay)}" role="img" aria-label="Çatı planı">${s}</svg>`;
  }

  function donemler() { const b = bugun(); return { bas: U.bas || b.slice(0, 8) + '01', son: U.son || b }; }
  function raporCiz() {
    const { bas, son } = donemler(), l = aktifOge(), d = H.donem(D.kayitlar, l, bas, son), g = (ad, t) => { const x = d.filter(k => H.kadTur(k.id) === t && k.tam > 0); return x.length ? `<tr class="ayrac"><th colspan="6">${ad}</th></tr>` + x.map(k => `<tr><td>${k.ad} <small>${k.br}</small></td><td class="kucukgizle">${mik(k.tam, k.br)}</td><td>${mik(k.onceki, k.br)}</td><td class="bu">${mik(k.bu, k.br)}</td><td>${mik(k.toplam, k.br)}</td><td>${yuzde(k.oran)}</td></tr>`).join('') : ''; };
    const od = document.activeElement && document.activeElement.id;
    $('#rapor').innerHTML = `<div class="ust"><div><h2>${esc(U.model === 'tum' ? 'Tüm çatılar' : D.modeller.find(m => m.id === U.model).ad)}, dönem imalatı</h2><small>${tarih(bas)} ile ${tarih(son)} arası${D.ornek ? '. Örnek proje, veriler uydurmadır' : ''}</small></div><div class="alanlar"><label>Başlangıç<input type="date" id="rBas" value="${bas}"></label><label>Bitiş<input type="date" id="rSon" value="${son}"></label></div></div>
    ${bas > son ? '<p class="uyari">Başlangıç bitişten sonra görünüyor.</p>' : `<div class="tablo"><table><thead><tr><th>İmalat</th><th class="kucukgizle">Toplam iş</th><th>Önceki</th><th>Bu dönem</th><th>Biten</th><th>Oran</th></tr></thead><tbody>${g('Piramitler', 'pir')}${g('Çatı yalıtımı', 'bol')}</tbody></table></div>`}
    <div class="dizi" style="margin-top:18px"><button class="ana" id="csvDonem">Dönemi Excel’e aktar</button><button id="csvOge">Çatı çatı döküm</button><button id="csvKayit">Bütün kayıtlar</button></div>
    <p class="soluk">Miktarlar model ölçülerinden hesaplanır. Yalnız “Bitti” sayılır, cam yüz yüz sayılır. Etek yalıtımı ${say(H.BAZA_H, 2)} m baza yüksekliğine göredir. Fire, kesim payı ve gerçek profil yerleşimi yoktur; hakedişten önce proje metrajıyla karşılaştır.</p>`;
    if (od) { const e = document.getElementById(od); if (e) e.focus(); }
  }

  /* ---- dosya ---- */
  let indirici = null; if (window.claude && claude.use) claude.use('downloads').then(d => { indirici = d; }).catch(() => { });
  async function indir(ad, veri, tur) {
    try { if (indirici) { await indirici.save({ filename: ad, data: new Blob([veri], { type: tur }) }); return; } if (window.claude) return bildir('Dosya kaydetme şu an açılamadı, biraz sonra yeniden dene.');
      const a = document.createElement('a'), u = URL.createObjectURL(new Blob([veri], { type: tur })); a.href = u; a.download = ad; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); } catch (e) { bildir('Dosya kaydedilmedi.'); }
  }
  const csvIndir = (ad, s) => indir(`cati-${ad}-${bugun()}.csv`, H.csv(s), 'text/csv;charset=utf-8');
  const DISA = {
    csvDonem() { const { bas, son } = donemler(); csvIndir('donem', [['Dönem', tarih(bas), tarih(son)], ['İmalat', 'Birim', 'Toplam iş', 'Önceki', 'Bu dönem', 'Biten', 'Oran %'], ...H.donem(D.kayitlar, aktifOge(), bas, son).filter(k => k.tam > 0).map(k => [k.ad, k.br, k.tam, k.onceki, k.bu, k.toplam, k.oran * 100])]); },
    csvOge() { csvIndir('dokum', [['Model', 'No', 'Aks', 'Kademe', 'Durum', 'Birim', 'Miktar', 'Biten'], ...aktifOge().flatMap(o => H.KADEME[o.tur].map(k => [modelAdi(o), o.ad, o.aks, k.ad, DURUM[H.kadDurum(durum, o.id, k.id)], k.br, H.miktar(o, k.id), H.biten(durum, o, k.id)]))]); },
    csvKayit() { csvIndir('kayitlar', [['İmalat günü', 'Model', 'No', 'Kademe', 'Yüz', 'Durum', 'Kaydeden', 'Not', 'Yazılma anı'], ...D.kayitlar.filter(r => ogeler.has(r.e)).map(r => { const o = ogeler.get(r.e); return [tarih(r.d), modelAdi(o), o.ad, H.KAD[r.k].ad, r.y == null ? '' : H.YUZLER[r.y], DURUM[r.s], r.w, r.n, new Date(r.t).toLocaleString('tr-TR')]; })]); }
  };

  /* ---- pencereler ---- */
  const K = $('#kutu');
  function sor(baslik, metin, evet, is) { K.innerHTML = `<h2>${esc(baslik)}</h2><p>${esc(metin)}</p><div class="dizi"><button data-kapat>Vazgeç</button><button class="ana" id="evet">${esc(evet)}</button></div>`; K.showModal(); $('#evet').onclick = () => { K.close(); is(); }; }
  function modelPenceresi(id) {
    const m = id ? D.modeller.find(x => x.id === id) : { ad: '', kod: '', kot: 8, nx: 4, ax: 9, nz: 2, az: 9, a: 5, b: 5, h: 1.8 }, a = (k, ad, v, ek = '') => `<label>${ad}<input id="m_${k}" value="${esc(v)}" ${ek || 'inputmode="decimal"'}></label>`, t = v => String(v).replace('.', ',');
    K.innerHTML = `<h2>${id ? 'Çatı ölçüleri' : 'Yeni çatı'}</h2><div class="alanlar">${a('ad', 'Çatının adı', m.ad, 'maxlength="40"')}${a('kod', 'Numara harfi', m.kod, 'maxlength="1"')}${a('kot', 'Çatı kotu (m)', t(m.kot))}${m.liste ? '' : `<span></span>${a('nx', 'Yatayda açıklık sayısı', m.nx)}${a('ax', 'Aks aralığı (m)', t(m.ax))}${a('nz', 'Düşeyde açıklık sayısı', m.nz)}${a('az', 'Aks aralığı (m)', t(m.az))}${a('a', 'Piramit eni (m)', t(m.a))}${a('b', 'Piramit boyu (m)', t(m.b))}${a('h', 'Piramit yüksekliği (m)', t(m.h))}`}</div>
    ${m.liste ? `<h3>Piramitler: en, boy, yükseklik (m)</h3>${m.liste.map((p, i) => `<div class="uclu" style="gap:8px;margin-bottom:8px">${['a', 'b', 'h'].map(k => `<input id="l_${i}_${k}" aria-label="${i + 1}. piramit ${{ a: 'en', b: 'boy', h: 'yükseklik' }[k]}" inputmode="decimal" value="${t(p[k])}">`).join('')}</div>`).join('')}` : '<p class="soluk" style="margin-top:10px">Her aks gözüne bir piramit ortalanır.</p>'}
    <p id="mHata" class="uyari" role="alert"></p><div class="dizi">${id && D.modeller.length > 1 ? '<button class="tehlike" id="mSil">Sil</button>' : ''}<button data-kapat>Vazgeç</button><button class="ana" id="mTamam">${id ? 'Kaydet' : 'Ekle'}</button></div>`; K.showModal();
    $('#mTamam').onclick = () => {
      const no = s => { const v = $(s).value.trim().replace(',', '.'); return /^\d+(\.\d+)?$/.test(v) ? +v : NaN; }, y = { ...m, ad: $('#m_ad').value.trim(), kod: $('#m_kod').value.trim().toLocaleUpperCase('tr-TR'), kot: no('#m_kot') }, hata = h => { $('#mHata').textContent = h; };
      if (!y.ad) return hata('Çatıya bir ad ver.'); if (!/^[A-ZÇĞİÖŞÜ]$/.test(y.kod)) return hata('Numara harfi tek bir harf olmalı.'); if (D.modeller.some(x => x.id !== id && x.kod === y.kod)) return hata(`${y.kod} harfi başka çatıda kullanılıyor.`); if (!(y.kot >= 3 && y.kot <= 100)) return hata('Çatı kotu 3 ile 100 m arasında olmalı.');
      if (m.liste) { y.liste = m.liste.map((p, i) => ({ ...p, a: no(`#l_${i}_a`), b: no(`#l_${i}_b`), h: no(`#l_${i}_h`) })); if (y.liste.some(p => !(p.a >= .6 && p.b >= .6 && p.h >= .2 && p.h <= 20))) return hata('Piramit ölçülerini kontrol et.');
        const G = m.nx * m.ax, Dr = m.nz * m.az; if (y.liste.some(p => p.x - p.a / 2 < 0 || p.x + p.a / 2 > G || p.z - p.b / 2 < 0 || p.z + p.b / 2 > Dr)) return hata('Bir piramit çatının dışına taşıyor.'); if (y.liste.some((p, i) => y.liste.some((q, j) => j > i && Math.abs(p.x - q.x) < (p.a + q.a) / 2 && Math.abs(p.z - q.z) < (p.b + q.b) / 2))) return hata('İki piramit birbirine giriyor.'); }
      else { for (const k of ['nx', 'ax', 'nz', 'az', 'a', 'b', 'h']) y[k] = no('#m_' + k); if (!Number.isInteger(y.nx) || !Number.isInteger(y.nz) || y.nx < 1 || y.nz < 1 || y.nx > 20 || y.nz > 20 || y.nx * y.nz > 150) return hata('Açıklık sayıları 1 ile 20 arasında, toplam en çok 150 olmalı.'); if (!(y.ax >= 2 && y.ax <= 40 && y.az >= 2 && y.az <= 40)) return hata('Aks aralığı 2 ile 40 m arasında olmalı.'); if (!(y.a >= .6 && y.b >= .6 && y.a <= y.ax - .4 && y.b <= y.az - .4)) return hata('Piramit, aks aralığından en az 0,40 m küçük olmalı.'); if (!(y.h >= .2 && y.h <= 20)) return hata('Yükseklik 0,20 ile 20 m arasında olmalı.'); }
      if (!id) { y.id = 'm' + Date.now().toString(36); y.x = Math.max(...modeller.map(q => q.x + q.G)) + 14; y.z = 0; } const son = H.modelDuzenle(y); if (!son) return hata('Ölçüler kabul edilmedi.');
      const kayitli = id && D.kayitlar.some(r => r.e.startsWith(id + ':'));
      const uygula = () => { D.modeller = id ? D.modeller.map(x => x.id === id ? son : x) : [...D.modeller, son]; K.close(); U.model = son.id; yenidenKur(); };
      if (kayitli && (son.nx !== m.nx || son.nz < m.nz)) return hata('Bu çatının kayıtları var. Açıklık sayısı değişirse numaralar kayar ve kayıtlar yanlış çatıya geçer. Farklı düzen için yeni çatı ekle.'); uygula();
    };
    if ($('#mSil')) $('#mSil').onclick = () => sor(`${m.ad} silinsin mi?`, 'Çatı ve ona ait bütün kayıtlar silinir. Geri alınamaz, önce yedek alabilirsin.', 'Sil', () => { D.modeller = D.modeller.filter(x => x.id !== id); D.kayitlar = D.kayitlar.filter(r => !r.e.startsWith(id + ':')); U.model = 'tum'; yenidenKur(); });
  }
  function yenidenKur() { sakla(); modelleriKur(); U.gun = null; if (sahne) sahne.kur(modeller); yenile(); if (sahne) sahne.sigdir(aktif()); }
  function yukle() { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.onchange = async () => { const f = i.files[0]; if (!f) return; if (f.size > 15e6) return bildir('Dosya çok büyük.'); let v = null; try { v = H.dogrula(JSON.parse(await f.text())); } catch (e) { } if (!v) return bildir('Bu dosya Çatı takip yedeği değil ya da bozuk.'); sor('Yedek yüklensin mi?', `Yedekte ${v.modeller.length} çatı ve ${v.kayitlar.length} kayıt var. Şimdiki verinin yerine geçer.`, 'Yükle', () => { D = v; U.secim.clear(); yenidenKur(); }); }; i.click(); }

  /* ---- zaman oynatma ---- */
  let oynar = null; function dur() { clearInterval(oynar); oynar = null; }
  function oynat() { if (oynar) { dur(); return zamanCiz(); } const g = $('#gun'); if (!U.gun) U.gun = noGun(+g.min); oynar = setInterval(() => { const n = gunNo(U.gun) + 1; if (n >= gunNo(bugun())) { dur(); U.gun = null; } else U.gun = noGun(n); yenile(); }, 170); yenile(); }

  /* ---- olaylar ---- */
  const TIK = {
    coklu() { U.coklu = !U.coklu; if (U.coklu) { U.hizli = false; bildir('Çatılara dokunarak birden çok seçebilirsin.'); } yenile(); }, adlar() { U.adlar = !U.adlar; yenile(); }, sigdir() { sahne && sahne.sigdir(aktif()); }, geri: geriAl, oynat,
    yaklas() { U.gor = '3b'; yenile(); sahne && sahne.yakin([...U.secim][0]); if (innerWidth <= 860) $('#panel').scrollTop = 0; },
    siraSec() { const s = [...U.secim].map(i => ogeler.get(i)); U.secim = new Set([...ogeler.values()].filter(o => s.some(p => p.model === o.model && p.sira === o.sira && p.tur === o.tur)).map(o => o.id)); yenile(); },
    hepsiSec() { const s = [...U.secim].map(i => ogeler.get(i)); U.secim = new Set([...ogeler.values()].filter(o => s.some(p => p.model === o.model && p.tur === o.tur)).map(o => o.id)); yenile(); }, secimYok() { U.secim.clear(); yenile(); },
    yeniModel() { modelPenceresi(null); }, yedekAl() { indir(`cati-yedek-${bugun()}.json`, JSON.stringify(D), 'application/json'); }, yedekYukle: yukle,
    bosalt() { sor('Kayıtlar sıfırlansın mı?', 'Çatılar kalır, bütün ilerleme kayıtları silinir. Geri alınamaz.', 'Sıfırla', () => { D.kayitlar = []; D.ornek = false; yenidenKur(); }); }, ornek() { sor('Örnek projeye dönülsün mü?', 'Şimdiki çatılar ve kayıtlar silinir, uydurma örnek proje gelir.', 'Örneğe dön', () => { D = ornekVeri(); U.model = 'tum'; U.secim.clear(); yenidenKur(); }); }, ...DISA
  };
  document.addEventListener('click', e => {
    const o = e.target.closest('[data-oge]'); if (o) return dokun(o.dataset.oge, e.shiftKey || e.ctrlKey || e.metaKey); const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
    if ('kapat' in d) return K.close(); if (d.model) { U.model = d.model; U.secim.clear(); yenile(); return sahne && sahne.sigdir(aktif()); } if (d.gor) { U.gor = d.gor; yenile(); return U.gor === '3b' && sahne && sahne.boyut(); }
    if (d.kad) { U.kad = U.kad === d.kad ? null : d.kad; if (!U.kad) U.hizli = false; return yenile(); } if (d.is) return isaretle([...U.secim], d.is, +d.s); if (d.yuz) { const i = [...U.secim][0]; return isaretle([i], 'cam', (H.yuzDurum(durum, i, 'cam', +d.yuz) + 1) % 3, +d.yuz); }
    if (d.git) { U.secim = new Set([d.git]); yenile(); $('#panel').scrollTop = 0; return sahne && sahne.yakin(d.git); } if (d.duzen) return modelPenceresi(d.duzen); if (Object.prototype.hasOwnProperty.call(TIK, b.id)) TIK[b.id]();
  });
  document.addEventListener('input', e => { const i = e.target.id, v = e.target.value; if (i === 'gun') { dur(); U.gun = +v >= gunNo(bugun()) ? null : noGun(+v); yenile(); } else if (i === 'not') U.not = v; else if (i === 'kisi') { D.kisi = v.slice(0, 40); sakla(); } });
  document.addEventListener('change', e => { const i = e.target.id, v = e.target.value; if (i === 'hizli') { U.hizli = e.target.checked; if (U.hizli) U.coklu = false; yenile(); } else if (i === 'tarih') U.tarih = H.tarihMi(v) ? v : ''; else if ((i === 'rBas' || i === 'rSon') && H.tarihMi(v)) { U[i === 'rBas' ? 'bas' : 'son'] = v; raporCiz(); } });
  document.addEventListener('keydown', e => { if (K.open || /INPUT|TEXTAREA/.test(e.target.tagName)) return; if (e.key === 'Escape' && U.secim.size) TIK.secimYok(); if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); geriAl(); } });

  /* ---- başlat ---- */
  const renk = k => { const s = document.createElement('i'); s.style.color = `var(${k})`; document.body.append(s); const c = getComputedStyle(s).color; s.remove(); return c; };
  const tema = () => { if (sahne) { const koyu = parseInt(renk('--gok').match(/\d+/)[0]) < 120; sahne.tema(renk('--gok'), renk('--yer'), koyu ? .82 : 1); } };
  modelleriKur(); const po = new ResizeObserver(() => { if (U.gor === 'plan') planCiz(); }); po.observe($('#sahne'));
  document.fonts.load('650 60px Archivo').catch(() => { }).then(() => {
    try { sahne = sahneKur($('#uc'), { dokun, etiketKutu: $('#etiket') }); tema(); sahne.kur(modeller); tema(); sahne.boyut(); $('#yukle').remove(); } catch (e) { console.error(e); $('#yukle').textContent = 'Bu tarayıcı 3B görüntü açamıyor. Plan üzerinden devam edebilirsin.'; sahne = null; U.gor = 'plan'; $('#yukle').hidden = true; bildir('3B görüntü açılamadı, plan gösteriliyor.'); }
    yenile(); if (sahne) sahne.sigdir(aktif(), true); if (bozuk) bildir('Kayıtlı veri okunamadı, örnek proje açıldı.'); window.catiSahne = sahne;
  });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', tema); const mo = new MutationObserver(tema); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
}
