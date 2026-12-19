import Matter from 'matter-js';
import { bugununKartlari, calismaKelimeleri, cevapKaydet } from '../calisma';
import { hareketiDinle, hareketIzniIste, hareketIzniVar, hareketVar, izinGerekli } from '../hareket';
import { ayarlariOku, gunArtir } from '../veri/db';
import { modOzeti, modPenceresi } from './calisma-modu';
import type { Kelime } from '../veri/tipler';
import { azHareket, bildir, kac, karistir, konfeti, titret, type Ekran } from '../ui';
import { kartAc } from './kart';
import { efekt } from '../efekt';
import { Kutucuk, renkUygula } from '../karakter';
import { rozetKontrol } from '../rozet-kontrol';

const { Engine, Bodies, Body, Composite } = Matter;

/** Bir düşüşte altın sürpriz kart çıkma olasılığı. */
const ALTIN_OLASILIK = 0.2;
const RENKLER = ['#7b68ee', '#ff9f43', '#2f80ed', '#27ae60', '#eb5757', '#f368e0', '#00b8d4'];

interface SahneKarti {
  k: Kelime;
  govde: Matter.Body;
  el: HTMLButtonElement;
  w: number;
  h: number;
  altin: boolean;
  /** yeni: henüz cevaplanmadı · bekliyor: "Tekrar" dendi, yanda bekliyor · gidiyor: kutuya uçuyor */
  durum: 'yeni' | 'bekliyor' | 'gidiyor';
  /** Serbest oyun kartı: cevaplar Leitner'e işlenmez. */
  pratik: boolean;
}

export const kutuEkrani: Ekran = async (kok) => {
  kok.innerHTML = `
    <div class="kutu-ust">
      <h1 class="baslik">Kelime Kutusu</h1>
      <button class="mod-cip" aria-label="Dil ve seviye seç"></button>
      <span class="kalan-rozet" aria-live="polite"></span>
    </div>
    <div class="sahne">
      <div class="sandik-kutu" aria-hidden="true"></div>
      <div class="kartlar"></div>
    </div>
    <p class="ipucu durum-yazi" aria-live="polite"></p>
    <div class="kutu-alt">
      <button class="izin-dugme ikincil" hidden>📳 Sallamayı aç</button>
      <button class="salla-dugme turuncu">🫨 Salla!</button>
      <button class="serbest-dugme ikincil" hidden>🎲 Serbest oyun</button>
    </div>`;

  const sahne = kok.querySelector<HTMLElement>('.sahne')!;
  const kartlarEl = kok.querySelector<HTMLElement>('.kartlar')!;
  const sandik = kok.querySelector<HTMLElement>('.sandik-kutu')!;
  const kutucuk = new Kutucuk(sandik);
  renkUygula(sandik, (await ayarlariOku()).kutuRengi);
  const durumYazi = kok.querySelector<HTMLElement>('.durum-yazi')!;
  const kalanRozet = kok.querySelector<HTMLElement>('.kalan-rozet')!;
  const sallaDugme = kok.querySelector<HTMLButtonElement>('.salla-dugme')!;
  const izinDugme = kok.querySelector<HTMLButtonElement>('.izin-dugme')!;
  const serbestDugme = kok.querySelector<HTMLButtonElement>('.serbest-dugme')!;
  const modCip = kok.querySelector<HTMLButtonElement>('.mod-cip')!;
  modCip.textContent = `🎯 ${modOzeti(await ayarlariOku())}`;
  modCip.onclick = async () => {
    // Seçim değişince ekranı baştan kur (kartlar yeni dil/seviyeye göre gelsin)
    if (await modPenceresi()) window.dispatchEvent(new HashChangeEvent('hashchange'));
  };

  const engine = Engine.create({ enableSleeping: false });
  engine.gravity.y = 1;
  const kartlar: SahneKarti[] = [];
  let duvarlar: Matter.Body[] = [];
  let W = 0, H = 0;
  let sandikR = { x: 0, y: 0, w: 0, h: 0 };
  let kalan = 0;
  let mesgul = false;
  let acikKart = false;
  let bitti = false;

  // ---------- Yerleşim ----------
  function olcule() {
    const r = sahne.getBoundingClientRect();
    W = r.width; H = r.height;
    const sw = Math.min(W > 700 ? 340 : 280, Math.max(170, W * 0.5), H * 0.55);
    const sh = sw * 0.62;
    sandikR = { x: W / 2, y: H - sh / 2 - 4, w: sw, h: sh };
    sandik.style.width = `${sw}px`;
    sandik.style.height = `${sh}px`;
    sandik.style.fontSize = `${sw / 10}px`;
    Composite.remove(engine.world, duvarlar);
    const t = 400; // kalın duvarlar: hızlı kartlar delip geçmesin
    duvarlar = [
      Bodies.rectangle(W / 2, H + t / 2, W + 2 * t, t, { isStatic: true, friction: 0.6 }), // zemin
      Bodies.rectangle(-t / 2, H / 2, t, H * 4, { isStatic: true }), // sol
      Bodies.rectangle(W + t / 2, H / 2, t, H * 4, { isStatic: true }), // sağ
      Bodies.rectangle(W / 2, -t / 2, W + 2 * t, t, { isStatic: true }), // tavan
      Bodies.rectangle(sandikR.x, sandikR.y + sh * 0.08, sw * 0.92, sh * 0.84, { isStatic: true, chamfer: { radius: 14 }, friction: 0.3 }), // sandık
    ];
    Composite.add(engine.world, duvarlar);
    // Dışarıda kalan kartları içeri al
    for (const c of kartlar) {
      const x = Math.min(W - c.w / 2, Math.max(c.w / 2, c.govde.position.x));
      const y = Math.min(H - c.h / 2 - 2, Math.max(c.h / 2, c.govde.position.y));
      if (x !== c.govde.position.x || y !== c.govde.position.y) Body.setPosition(c.govde, { x, y });
    }
  }
  const kartBoyu = () => {
    const w = Math.round(Math.min(150, Math.max(96, Math.min(W, H) * 0.27)));
    return { w, h: Math.round(w * 0.86) };
  };

  // ---------- Fizik döngüsü ----------
  let rafId = 0, onceki = 0, birikim = 0;
  const ADIM = 1000 / 60;
  function dongu(t: number) {
    rafId = requestAnimationFrame(dongu);
    if (!onceki) onceki = t;
    birikim = Math.min(birikim + (t - onceki), 100);
    onceki = t;
    while (birikim >= ADIM) {
      Engine.update(engine, ADIM);
      birikim -= ADIM;
      // Kartlar okunabilsin diye yavaşlayınca kendiliğinden dik dururlar.
      for (const c of kartlar) {
        if (c.durum === 'gidiyor' || c.el.classList.contains('tutuluyor')) continue;
        const a = Math.atan2(Math.sin(c.govde.angle), Math.cos(c.govde.angle));
        if (c.govde.speed < 4 && Math.abs(a) > 0.02) Body.setAngularVelocity(c.govde, c.govde.angularVelocity * 0.85 - a * 0.035);
      }
    }
    gozleriGezdir();
    for (const c of kartlar) {
      if (c.durum === 'gidiyor') continue;
      const { x, y } = c.govde.position;
      c.el.style.transform = `translate(${x - c.w / 2}px, ${y - c.h / 2}px) rotate(${c.govde.angle}rad)`;
    }
  }
  let parmak: { x: number; y: number; t: number } | null = null;
  /** Kutucuk tutulan karta, uçan karta ya da parmağa bakar. */
  function gozleriGezdir() {
    const gx = sandikR.x, gy = sandikR.y - sandikR.h / 2;
    const tutulan = kartlar.find((c) => c.el.classList.contains('tutuluyor'));
    const ucan = [...kartlar].reverse().find((c) => c.durum !== 'gidiyor' && c.govde.speed > 1.5);
    const hedef = tutulan?.govde.position ?? ucan?.govde.position ?? (parmak && performance.now() - parmak.t < 3000 ? parmak : null);
    if (hedef) kutucuk.bak(hedef.x, hedef.y, gx, gy);
    else kutucuk.bak(gx, gy, gx, gy);
  }
  const parmakTakip = (e: PointerEvent) => {
    const r = sahne.getBoundingClientRect();
    parmak = { x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() };
    kutucuk.canlan();
  };
  sahne.addEventListener('pointermove', parmakTakip);
  sahne.addEventListener('pointerdown', parmakTakip);

  const gorunurluk = () => {
    cancelAnimationFrame(rafId);
    if (!document.hidden) { onceki = 0; rafId = requestAnimationFrame(dongu); }
  };

  // ---------- Kartlar ----------
  function kartEkle(k: Kelime, altin: boolean, pratik: boolean) {
    const { w, h } = kartBoyu();
    const el = document.createElement('button');
    el.className = `mini-kart${altin ? ' altin' : ''}`;
    el.style.width = `${w}px`;
    el.style.height = `${h}px`;
    const renk = RENKLER[[...k.id].reduce((t, c) => t + c.charCodeAt(0), 0) % RENKLER.length];
    el.style.setProperty('--renk', renk);
    el.innerHTML = `<span class="mk-emoji" aria-hidden="true">${kac(k.emoji)}</span><span class="mk-tr">${kac(k.tr)}</span>${altin ? '<span class="mk-pirilti" aria-hidden="true">✨</span>' : ''}`;
    el.setAttribute('aria-label', `${altin ? 'Altın kart: ' : 'Kart: '}${k.tr}`);
    kartlarEl.append(el);
    const x = sandikR.x + (Math.random() - 0.5) * sandikR.w * 0.4;
    const y = sandikR.y - sandikR.h / 2 - h / 2 - 6;
    const govde = Bodies.rectangle(x, y, w, h, {
      chamfer: { radius: 14 }, restitution: azHareket() ? 0.1 : 0.35, friction: 0.4, frictionAir: 0.012, density: 0.002,
    });
    const tepe = H * (0.45 + Math.random() * 0.3);
    Body.setVelocity(govde, { x: (Math.random() - 0.5) * W * 0.045, y: -Math.sqrt(2 * 0.28 * tepe) });
    Body.setAngularVelocity(govde, (Math.random() - 0.5) * 0.25);
    Composite.add(engine.world, govde);
    efekt.pop();
    const c: SahneKarti = { k, govde, el, w, h, altin, durum: 'yeni', pratik };
    kartlar.push(c);
    surukle(c);
  }

  /** Dokun = kartı aç, sürükle = fırlat. */
  function surukle(c: SahneKarti) {
    let basla: { x: number; y: number; t: number } | null = null;
    let son = { x: 0, y: 0, t: 0 };
    let hiz = { x: 0, y: 0 };
    let tasiniyor = false;
    const nokta = (e: PointerEvent) => { const r = sahne.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    c.el.addEventListener('pointerdown', (e) => {
      if (c.durum === 'gidiyor') return;
      const p = nokta(e);
      basla = { ...p, t: performance.now() };
      son = { ...basla };
      tasiniyor = false;
      try { c.el.setPointerCapture(e.pointerId); } catch { /* yok say */ }
    });
    c.el.addEventListener('pointermove', (e) => {
      if (!basla) return;
      const p = nokta(e);
      const t = performance.now();
      if (!tasiniyor && Math.hypot(p.x - basla.x, p.y - basla.y) > 10) { tasiniyor = true; c.el.classList.add('tutuluyor'); }
      if (!tasiniyor) return;
      const dt = Math.max(1, t - son.t);
      hiz = { x: ((p.x - son.x) / dt) * ADIM, y: ((p.y - son.y) / dt) * ADIM };
      const x = Math.min(W - c.w / 2, Math.max(c.w / 2, p.x)), y = Math.min(H - c.h / 2, Math.max(c.h / 2, p.y));
      Body.setPosition(c.govde, { x, y });
      Body.setVelocity(c.govde, { x: 0, y: 0 });
      son = { ...p, t };
    });
    const birak = (e: PointerEvent) => {
      if (!basla) return;
      if (tasiniyor) {
        const sinir = 40;
        Body.setVelocity(c.govde, { x: Math.max(-sinir, Math.min(sinir, hiz.x)), y: Math.max(-sinir, Math.min(sinir, hiz.y)) });
        c.el.classList.remove('tutuluyor');
      } else if (e.type === 'pointerup') {
        kartiAc(c);
      }
      basla = null;
    };
    c.el.addEventListener('pointerup', birak);
    c.el.addEventListener('pointercancel', birak);
    // klavye ile erişim
    c.el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); kartiAc(c); } });
  }

  async function kartiAc(c: SahneKarti) {
    if (acikKart || c.durum === 'gidiyor') return;
    acikKart = true;
    const sonuc = await kartAc(c.k, { cevap: true, altin: c.altin, kaynak: c.el.getBoundingClientRect() });
    acikKart = false;
    if (sonuc === 'biliyorum') {
      if (c.durum === 'yeni' && !c.pratik) c.k = await cevapKaydet(c.k, true);
      if (c.altin && c.durum === 'yeni') {
        if (!c.pratik) await gunArtir({ altin: 1 }).then(rozetKontrol);
        const r = c.el.getBoundingClientRect();
        konfeti(r.left + r.width / 2, r.top + r.height / 2, ['⭐', '🌟', '💛', '✨', '🏆']);
        bildir('🌟 Altın kartı bildin! Süper!');
        efekt.altin();
      }
      kutuyaUcur(c);
    } else if (sonuc === 'tekrar') {
      if (c.durum === 'yeni' && !c.pratik) c.k = await cevapKaydet(c.k, false);
      c.durum = 'bekliyor';
      c.el.classList.add('bekliyor');
      kutucuk.ruh('uzgun', 1800);
      kutucuk.soyle('tekrar');
      const sola = c.govde.position.x < W / 2;
      Body.setVelocity(c.govde, { x: sola ? -14 : 14, y: -8 });
    }
    await durumuGuncelle();
  }

  function kutuyaUcur(c: SahneKarti) {
    c.durum = 'gidiyor';
    Composite.remove(engine.world, c.govde);
    const { x, y } = c.govde.position;
    const hx = sandikR.x - c.w / 2, hy = sandikR.y - sandikR.h / 2 - c.h / 2;
    kutucuk.ac();
    const bitir = () => {
      c.el.remove();
      kartlar.splice(kartlar.indexOf(c), 1);
      kutucuk.kapa();
      kutucuk.yut(c.altin);
    };
    if (azHareket()) return bitir();
    c.el.animate(
      [
        { transform: `translate(${x - c.w / 2}px, ${y - c.h / 2}px) rotate(${c.govde.angle}rad)` },
        { transform: `translate(${(x + hx) / 2 - c.w / 2}px, ${Math.min(y, hy) - 120}px) rotate(180deg) scale(.8)`, offset: 0.5 },
        { transform: `translate(${hx}px, ${hy + c.h * 0.4}px) rotate(360deg) scale(.15)`, opacity: 0.6 },
      ],
      { duration: 600, easing: 'ease-in-out', fill: 'forwards' },
    ).finished.then(bitir, bitir);
  }

  // ---------- Sallama ----------
  function sars(guc = 1, sersem = false) {
    for (const c of kartlar) {
      if (c.durum === 'gidiyor') continue;
      Body.setVelocity(c.govde, { x: c.govde.velocity.x + (Math.random() - 0.5) * 18 * guc, y: c.govde.velocity.y - (6 + Math.random() * 10) * guc });
      Body.setAngularVelocity(c.govde, (Math.random() - 0.5) * 0.3 * guc);
    }
    kutucuk.sallan(sersem);
  }

  async function salla(serbest = false) {
    if (mesgul || acikKart) return;
    titret([30, 40, 30]);
    if (kartlar.some((c) => c.durum === 'yeni')) {
      sars(1, true);
      durum('👀 Önce yerdeki kartlara dokun!');
      return;
    }
    mesgul = true;
    try {
      let liste: Kelime[];
      const sahnedekiler = new Set(kartlar.map((c) => c.k.id));
      if (serbest) {
        const hepsi = (await calismaKelimeleri()).filter((k) => !sahnedekiler.has(k.id));
        const gorulen = hepsi.filter((k) => k.sonTekrar);
        liste = karistir(gorulen.length >= 3 ? gorulen : hepsi);
      } else {
        liste = (await bugununKartlari()).filter((k) => !sahnedekiler.has(k.id));
      }
      if (!liste.length) {
        sars();
        kutucuk.ruh('tok', 1800);
        kutucuk.soyle('bitti');
        await durumuGuncelle();
        return;
      }
      const adet = Math.min(liste.length, 3 + Math.floor(Math.random() * 3));
      const altinNo = Math.random() < ALTIN_OLASILIK ? Math.floor(Math.random() * adet) : -1;
      sars(0.6);
      kutucuk.ac();
      kutucuk.soyle('dok', 1500);
      efekt.acil();
      durum('');
      for (let i = 0; i < adet; i++) {
        await bekle(azHareket() ? 60 : 200);
        if (bitti) return;
        kartEkle(liste[i], i === altinNo, serbest);
      }
      if (altinNo >= 0) {
        titret([60, 40, 60]);
        bildir('✨ Altın sürpriz kart düştü!');
        kutucuk.ruh('heyecan', 2200);
        kutucuk.soyle('altinDustu');
      }
      await bekle(700);
      kutucuk.kapa();
      await durumuGuncelle();
    } finally {
      mesgul = false;
    }
  }

  // ---------- Durum ----------
  function durum(m: string) { durumYazi.textContent = m; }
  async function durumuGuncelle() {
    if (bitti) return;
    const sahnedekiler = new Set(kartlar.map((c) => c.k.id));
    kalan = (await bugununKartlari()).filter((k) => !sahnedekiler.has(k.id)).length;
    const yerde = kartlar.filter((c) => c.durum === 'yeni').length;
    const bekleyen = kartlar.filter((c) => c.durum === 'bekliyor').length;
    kalanRozet.textContent = kalan ? `🃏 Kutuda ${kalan} kart` : '✅ Kutu boş';
    serbestDugme.hidden = kalan > 0 || yerde > 0;
    kutucuk.temel = !kalan && !yerde && !bekleyen ? 'tok' : 'normal';
    if (yerde) durum('Bir karta dokun, ne olduğunu hatırla!');
    else if (kalan) durum(hareketIzniVar() && hareketVar() ? '📳 Telefonu salla ya da “Salla!”ya bas' : '“Salla!”ya bas, kartlar dökülsün!');
    else if (bekleyen) durum('🔁 Yandaki kartlara bir daha bak, sonra kutuya at!');
    else durum('🎉 Bugünkü kartların bitti! İstersen serbest oyna.');
  }

  // ---------- Olaylar ----------
  sallaDugme.onclick = async () => {
    if (izinGerekli() && !hareketIzniVar()) { await izniIste(); }
    salla(kalan === 0 && !kartlar.some((c) => c.durum === 'yeni'));
  };
  serbestDugme.onclick = () => salla(true);

  let hareketiBirak = () => {};
  function hareketBaslat() {
    hareketiBirak();
    hareketiBirak = hareketiDinle({
      salla: () => salla(kalan === 0 && !kartlar.some((c) => c.durum === 'yeni')),
      egim: (x, y) => { engine.gravity.x = x; engine.gravity.y = Math.max(0.35, y); },
      sarsinti: (x, y) => {
        if (Math.hypot(x, y) < 4) return;
        for (const c of kartlar) if (c.durum !== 'gidiyor') Body.setVelocity(c.govde, { x: c.govde.velocity.x - x * 0.25, y: c.govde.velocity.y - y * 0.25 });
      },
    });
  }
  async function izniIste() {
    if (await hareketIzniIste()) {
      izinDugme.hidden = true;
      hareketBaslat();
      bildir('📳 Artık telefonu sallayabilirsin!');
    } else {
      izinDugme.hidden = true;
      bildir('Sorun değil, “Salla!” düğmesi hep çalışır.');
    }
    await durumuGuncelle();
  }
  if (izinGerekli() && !hareketIzniVar()) {
    izinDugme.hidden = false;
    izinDugme.onclick = izniIste;
  } else {
    hareketBaslat();
  }

  const ro = new ResizeObserver(() => olcule());
  ro.observe(sahne);
  olcule();
  document.addEventListener('visibilitychange', gorunurluk);
  gorunurluk();
  await durumuGuncelle();
  if (kutucuk.temel === 'tok') kutucuk.ruh('tok', 0);
  setTimeout(() => kutucuk.soyle(kutucuk.temel === 'tok' ? 'bitti' : 'merhaba', 2600), 500);

  return () => {
    kutucuk.temizle();
    bitti = true;
    cancelAnimationFrame(rafId);
    hareketiBirak();
    ro.disconnect();
    document.removeEventListener('visibilitychange', gorunurluk);
    Composite.clear(engine.world, false);
    Engine.clear(engine);
  };
};

const bekle = (ms: number) => new Promise((r) => setTimeout(r, ms));
