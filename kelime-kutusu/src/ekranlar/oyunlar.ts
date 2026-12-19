import { calismaKelimeleri } from '../calisma';
import { oku } from '../ses';
import { efekt } from '../efekt';
import { rozetKontrol } from '../rozet-kontrol';
import { ayarlariOku, degerOku, degerYaz, gunArtir, uniteler } from '../veri/db';
import { UNITE_SIMGELERI } from '../veri/seviyeler';
import { UNITE_SIMGE } from '../veri/paketler';
import type { Ayarlar, Kelime } from '../veri/tipler';
import { almancaHtml, azHareket, bildir, kac, karistir, konfeti, titret, type Ekran } from '../ui';

type Dil = 'tr' | 'en' | 'de';
const DIL_ADI: Record<Dil, string> = { tr: '🇹🇷 Türkçe', en: '🇬🇧 İngilizce', de: '🇩🇪 Almanca' };
const almancaOkunus = (k: Kelime) => (k.deArtikel === '–' ? k.de : `${k.deArtikel} ${k.de}`);

function yazi(k: Kelime, dil: Dil, html = false): string {
  if (dil === 'tr') return html ? kac(k.tr) : k.tr;
  if (dil === 'en') return html ? kac(k.en) : k.en;
  return html ? almancaHtml(k) : almancaOkunus(k);
}
const seslendir = (k: Kelime, dil: Dil) => oku(dil === 'de' ? almancaOkunus(k) : dil === 'en' ? k.en : k.tr, dil);

/** Oyun için kelime havuzu: seçili ünite; önce görülmüş kelimeler, azsa hepsi. */
async function havuz(unite: string, ayar: Ayarlar, kosul: (k: Kelime) => boolean, en_az: number): Promise<Kelime[]> {
  const tum = (await calismaKelimeleri(ayar)).filter(kosul);
  // Seçili ünite artık seçili seviyelerde değilse hepsinden oyna
  const hepsi = unite && tum.some((k) => k.unite === unite) ? tum.filter((k) => k.unite === unite) : tum;
  const gorulen = hepsi.filter((k) => k.sonTekrar);
  return karistir(gorulen.length >= en_az ? gorulen : hepsi);
}

/** Aynı yazılışlı tekrarları ayıkla (ör. iki "📅"lı gün değil; aynı İngilizce kelime iki kez). */
function tekil(liste: Kelime[], anahtar: (k: Kelime) => string): Kelime[] {
  const gorulen = new Set<string>();
  return liste.filter((k) => { const a = anahtar(k).toLocaleLowerCase('tr'); if (gorulen.has(a)) return false; gorulen.add(a); return true; });
}

function yildiz(oran: number) { return oran >= 0.9 ? 3 : oran >= 0.6 ? 2 : 1; }

function sonucGoster(kok: HTMLElement, baslik: string, ayrinti: string, yildizSayisi: number, tekrar: () => void) {
  gunArtir({ oyun: 1 }).then(rozetKontrol);
  kok.innerHTML = `
    <div class="oyun-sonuc">
      <div class="yildizlar" aria-label="${yildizSayisi} yıldız">${[1, 2, 3].map((i) => `<span class="${i <= yildizSayisi ? 'dolu' : ''}">⭐</span>`).join('')}</div>
      <h2>${baslik}</h2>
      <p>${ayrinti}</p>
      <div class="form-dugmeler orta">
        <button class="ikincil geri">🎮 Oyunlar</button>
        <button class="yesil tekrar">🔁 Tekrar oyna</button>
      </div>
    </div>`;
  if (yildizSayisi >= 2) efekt.altin();
  const r = kok.querySelector('.yildizlar')!.getBoundingClientRect();
  if (yildizSayisi >= 2) konfeti(r.left + r.width / 2, r.top + r.height / 2);
  kok.querySelector<HTMLButtonElement>('.geri')!.onclick = () => { location.hash = '#/oyunlar'; };
  kok.querySelector<HTMLButtonElement>('.tekrar')!.onclick = tekrar;
}

function salla(el: Element) {
  if (azHareket()) return;
  el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(0)' }], { duration: 300 });
}

// ------------------------------------------------------------------ Menü
export const oyunlarEkrani: Ekran = async (kok) => {
  const ayar = await ayarlariOku();
  const [, , oyun] = location.hash.split('/');
  const unite = sessionStorage.getItem('oyunUnite') ?? '';
  const temizlikler: (() => void)[] = [];

  if (oyun === 'esle') await eslestirme(kok, ayar, unite);
  else if (oyun === 'harf') await harfOyunu(kok, ayar, unite);
  else if (oyun === 'artikel') temizlikler.push(await artikelOyunu(kok, ayar, unite));
  else await menu(kok, ayar, unite);
  return () => temizlikler.forEach((f) => f());
};

async function menu(kok: HTMLElement, ayar: Ayarlar, unite: string) {
  const varolan = new Set((await calismaKelimeleri(ayar)).map((k) => k.unite));
  const u = (await uniteler()).filter((x) => varolan.has(x));
  const enIyi = await degerOku('enIyiArtikel', 0);
  kok.innerHTML = `
    <h1 class="baslik">🎮 Oyunlar</h1>
    <label class="unite-sec">Hangi ünite?
      <select>
        <option value="">📚 Hepsi karışık</option>
        ${u.map((x) => `<option value="${kac(x)}" ${x === unite ? 'selected' : ''}>${UNITE_SIMGE[x] ?? UNITE_SIMGELERI[x] ?? '⭐'} ${kac(x)}</option>`).join('')}
      </select>
    </label>
    <div class="oyun-menu">
      <a class="oyun-kart mor" href="#/oyunlar/esle">
        <span class="oyun-simge" aria-hidden="true">🧩</span>
        <b>Eşleştir</b><small>Türkçe, İngilizce ve Almanca kelimeleri eşleştir</small>
      </a>
      <a class="oyun-kart turuncu" href="#/oyunlar/harf">
        <span class="oyun-simge" aria-hidden="true">🔤</span>
        <b>Harf Karıştır</b><small>Karışık harflerden kelimeyi kur</small>
      </a>
      ${ayar.diller.de ? `<a class="oyun-kart yesil" href="#/oyunlar/artikel">
        <span class="oyun-simge" aria-hidden="true"><i class="art-der">der</i> <i class="art-die">die</i> <i class="art-das">das</i></span>
        <b>der mi, die mi, das mı?</b><small>Hızlı tur! ${enIyi ? `En iyi skorun: ${enIyi}` : '45 saniyede kaç tane bilirsin?'}</small>
      </a>` : ''}
    </div>`;
  kok.querySelector('select')!.addEventListener('change', (e) => sessionStorage.setItem('oyunUnite', (e.target as HTMLSelectElement).value));
}

function geriDugmesi() {
  return '<a class="dugme ikincil geri-dugme" href="#/oyunlar" aria-label="Oyunlara dön">⬅️</a>';
}

// ------------------------------------------------------------------ Eşleştirme
async function eslestirme(kok: HTMLElement, ayar: Ayarlar, unite: string) {
  const modlar: [Dil, Dil][] = [];
  if (ayar.diller.en) modlar.push(['tr', 'en']);
  if (ayar.diller.de) modlar.push(['tr', 'de']);
  if (ayar.diller.en && ayar.diller.de) modlar.push(['en', 'de']);
  let mod = modlar[Number(sessionStorage.getItem('esleMod') ?? 0)] ?? modlar[0];
  const cift = window.innerWidth >= 700 ? 6 : 5;

  const basla = async () => {
    const [sol, sag] = mod;
    let liste = await havuz(unite, ayar, (k) => (sol === 'tr' || !!k[sol]) && !!k[sag], cift);
    liste = tekil(tekil(liste, (k) => yazi(k, sol)), (k) => yazi(k, sag)).slice(0, cift);
    if (liste.length < 3) { kok.innerHTML = `${geriDugmesi()}<p class="ipucu">Bu ünitede yeterli kelime yok. Başka bir ünite seç.</p>`; return; }
    const solSira = karistir(liste), sagSira = karistir(liste);
    let secili: HTMLButtonElement | null = null;
    let hata = 0, bulunan = 0;
    const baslangic = performance.now();
    kok.innerHTML = `
      <div class="oyun-ust">${geriDugmesi()}<h1 class="baslik">🧩 Eşleştir</h1><span></span></div>
      <div class="mod-secici" role="group" aria-label="Diller">
        ${modlar.map((m, i) => `<button class="cip" data-i="${i}" aria-pressed="${m === mod}">${DIL_ADI[m[0]].split(' ')[0]} ↔ ${DIL_ADI[m[1]].split(' ')[0]}</button>`).join('')}
      </div>
      <p class="ipucu">Soldan bir kelime, sağdan karşılığını seç.</p>
      <div class="esle-izgara">
        <div class="sutun">${solSira.map((k) => `<button class="esle-kart" data-id="${kac(k.id)}" data-taraf="sol">${sol === 'tr' ? `<span aria-hidden="true">${kac(k.emoji)}</span> ` : ''}${yazi(k, sol, true)}</button>`).join('')}</div>
        <div class="sutun">${sagSira.map((k) => `<button class="esle-kart" data-id="${kac(k.id)}" data-taraf="sag">${yazi(k, sag, true)}</button>`).join('')}</div>
      </div>`;
    kok.querySelectorAll<HTMLButtonElement>('.mod-secici .cip').forEach((b) => {
      b.onclick = () => { mod = modlar[Number(b.dataset.i)]; sessionStorage.setItem('esleMod', b.dataset.i!); basla(); };
    });
    kok.querySelector('.esle-izgara')!.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>('.esle-kart');
      if (!b || b.disabled) return;
      const k = liste.find((x) => x.id === b.dataset.id)!;
      if (!secili || secili.dataset.taraf === b.dataset.taraf) {
        secili?.classList.remove('secili');
        secili = b;
        b.classList.add('secili');
        seslendir(k, b.dataset.taraf === 'sol' ? sol : sag);
        return;
      }
      if (secili.dataset.id === b.dataset.id) {
        for (const x of [secili, b]) { x.classList.remove('secili'); x.classList.add('dogru'); x.disabled = true; }
        titret(20);
        efekt.dogru();
        seslendir(k, sag);
        secili = null;
        if (++bulunan === liste.length) {
          const sn = Math.round((performance.now() - baslangic) / 1000);
          setTimeout(() => sonucGoster(kok, 'Hepsini eşleştirdin! 🎉', `${sn} saniye · ${hata} hata`, yildiz(liste.length / (liste.length + hata)), basla), 600);
        }
      } else {
        hata++;
        titret(60);
        efekt.yanlis();
        for (const x of [secili, b]) { x.classList.add('yanlis'); salla(x); setTimeout(() => x.classList.remove('yanlis'), 450); }
        secili.classList.remove('secili');
        secili = null;
      }
    });
  };
  await basla();
}

// ------------------------------------------------------------------ Harf karıştırma
async function harfOyunu(kok: HTMLElement, ayar: Ayarlar, unite: string) {
  const diller: Dil[] = (['en', 'de'] as Dil[]).filter((d) => ayar.diller[d as 'en' | 'de']);
  let dil: Dil = (sessionStorage.getItem('harfDil') as Dil) ?? diller[0];
  if (!diller.includes(dil)) dil = diller[0];
  const TUR = 6;

  const basla = async () => {
    // Çok uzun ya da çok kısa kelimeler bu oyun için uygun değil
    const uygun = (k: Kelime) => { const s = dil === 'en' ? k.en : k.de; return !!s && s.replace(/\s/g, '').length >= 3 && s.length <= 12; };
    const liste = tekil(await havuz(unite, ayar, uygun, TUR), (k) => (dil === 'en' ? k.en : k.de)).slice(0, TUR);
    if (!liste.length) { kok.innerHTML = `${geriDugmesi()}<p class="ipucu">Bu ünitede uygun kelime yok. Başka bir ünite seç.</p>`; return; }
    let tur = 0, puan = 0;

    const turBaslat = () => {
      const k = liste[tur];
      const hedef = dil === 'en' ? k.en : k.de;
      const harfler = [...hedef];
      const bosluksuz = harfler.map((h, i) => ({ h, i })).filter((x) => x.h !== ' ');
      let karisik = karistir(bosluksuz);
      // Karışık hali doğru sırayla aynı olmasın
      for (let n = 0; n < 5 && karisik.map((x) => x.h).join('') === bosluksuz.map((x) => x.h).join(''); n++) karisik = karistir(bosluksuz);
      const yerler: (number | null)[] = harfler.map(() => null); // yuvaya konan karisik indeksi
      let ipucuSayisi = 0;
      let hataYapti = false;

      kok.innerHTML = `
        <div class="oyun-ust">${geriDugmesi()}<h1 class="baslik">🔤 Harf Karıştır</h1><span class="tur-sayac">${tur + 1}/${liste.length}</span></div>
        ${diller.length > 1 ? `<div class="mod-secici" role="group" aria-label="Dil">${diller.map((d) => `<button class="cip" data-d="${d}" aria-pressed="${d === dil}">${DIL_ADI[d]}</button>`).join('')}</div>` : ''}
        <div class="harf-soru">
          <span class="harf-emoji" aria-hidden="true">${kac(k.emoji)}</span>
          <b>${kac(k.tr)}</b>
          ${dil === 'de' && k.deArtikel !== '–' ? `<span class="art-${k.deArtikel} artikel buyuk">${k.deArtikel}</span>` : ''}
        </div>
        <div class="yuvalar" aria-label="Cevabın">${harfler.map((h, i) => (h === ' ' ? '<span class="bosluk"></span>' : `<button class="yuva" data-i="${i}" aria-label="${i + 1}. harf"></button>`)).join('')}</div>
        <div class="harfler">${karisik.map((x, j) => `<button class="harf" data-j="${j}">${kac(x.h)}</button>`).join('')}</div>
        <div class="form-dugmeler orta"><button class="ikincil ipucu-dugme">💡 İpucu</button><button class="ikincil gec">⏭️ Geç</button></div>`;
      kok.querySelectorAll<HTMLButtonElement>('.mod-secici .cip').forEach((b) => {
        b.onclick = () => { dil = b.dataset.d as Dil; sessionStorage.setItem('harfDil', dil); basla(); };
      });
      const yuvaEl = (i: number) => kok.querySelector<HTMLButtonElement>(`.yuva[data-i="${i}"]`)!;
      const harfEl = (j: number) => kok.querySelector<HTMLButtonElement>(`.harf[data-j="${j}"]`)!;

      const yerlestir = (j: number) => {
        const i = yerler.findIndex((v, n) => v === null && harfler[n] !== ' ');
        if (i < 0) return;
        yerler[i] = j;
        yuvaEl(i).textContent = karisik[j].h;
        harfEl(j).disabled = true;
        efekt.pop();
        kontrol();
      };
      const kontrol = () => {
        if (yerler.some((v, n) => v === null && harfler[n] !== ' ')) return;
        const cevap = harfler.map((h, n) => (h === ' ' ? ' ' : karisik[yerler[n]!].h)).join('');
        if (cevap.toLocaleLowerCase() === hedef.toLocaleLowerCase()) {
          if (!hataYapti && ipucuSayisi === 0) puan++;
          kok.querySelector('.yuvalar')!.classList.add('dogru');
          titret([20, 30, 20]);
          efekt.dogru();
          seslendir(k, dil);
          const r = kok.querySelector('.yuvalar')!.getBoundingClientRect();
          konfeti(r.left + r.width / 2, r.top, ['⭐', '✨'], 8);
          setTimeout(sonraki, 1300);
        } else {
          hataYapti = true;
          titret(60);
          efekt.yanlis();
          const y = kok.querySelector('.yuvalar')!;
          y.classList.add('yanlis');
          salla(y);
          setTimeout(() => {
            y.classList.remove('yanlis');
            // ipucuyla konmuş doğru harfler kalsın
            yerler.forEach((v, n) => { if (v !== null && n >= ipucuSayisi) { harfEl(v).disabled = false; yerler[n] = null; yuvaEl(n).textContent = ''; } });
          }, 600);
        }
      };
      kok.querySelector('.harfler')!.addEventListener('click', (e) => {
        const b = (e.target as HTMLElement).closest<HTMLButtonElement>('.harf');
        if (b && !b.disabled) yerlestir(Number(b.dataset.j));
      });
      kok.querySelector('.yuvalar')!.addEventListener('click', (e) => {
        const b = (e.target as HTMLElement).closest<HTMLButtonElement>('.yuva');
        if (!b) return;
        const i = Number(b.dataset.i);
        if (i < ipucuSayisi || yerler[i] === null) return;
        harfEl(yerler[i]!).disabled = false;
        yerler[i] = null;
        b.textContent = '';
      });
      kok.querySelector<HTMLButtonElement>('.ipucu-dugme')!.onclick = () => {
        // baştaki doğru harfleri sırayla aç
        let i = 0;
        while (i < harfler.length && (harfler[i] === ' ' || (yerler[i] !== null && karisik[yerler[i]!].h === harfler[i]))) i++;
        if (i >= harfler.length) return;
        // o yuvadaki ve gerekli harfi bul
        yerler.forEach((v, n) => { if (v !== null && n >= i) { harfEl(v).disabled = false; yerler[n] = null; yuvaEl(n).textContent = ''; } });
        const j = karisik.findIndex((x, jj) => x.h === harfler[i] && !harfEl(jj).disabled);
        if (j < 0) return;
        yerler[i] = j;
        yuvaEl(i).textContent = karisik[j].h;
        yuvaEl(i).classList.add('ipucu-harf');
        harfEl(j).disabled = true;
        ipucuSayisi = i + 1;
        kontrol();
      };
      kok.querySelector<HTMLButtonElement>('.gec')!.onclick = () => {
        hataYapti = true;
        harfler.forEach((h, n) => { if (h !== ' ') yuvaEl(n).textContent = h; });
        kok.querySelector('.yuvalar')!.classList.add('gosterildi');
        seslendir(k, dil);
        setTimeout(sonraki, 1600);
      };
    };
    const sonraki = () => {
      if (++tur >= liste.length) sonucGoster(kok, 'Tur bitti!', `${liste.length} kelimeden ${puan} tanesini ipucusuz bildin.`, yildiz(puan / liste.length), basla);
      else turBaslat();
    };
    turBaslat();
  };
  await basla();
}

// ------------------------------------------------------------------ der / die / das
async function artikelOyunu(kok: HTMLElement, ayar: Ayarlar, unite: string): Promise<() => void> {
  const SURE = 45;
  let zamanlayici: ReturnType<typeof setInterval> | undefined;
  const durdur = () => clearInterval(zamanlayici);
  if (!ayar.diller.de) { kok.innerHTML = `${geriDugmesi()}<p class="ipucu">Bu oyun için Ayarlar'dan Almanca'yı aç.</p>`; return durdur; }

  const basla = async () => {
    durdur();
    let liste = await havuz(unite, ayar, (k) => k.deArtikel !== '–' && !!k.de, 10);
    if (liste.length < 4) liste = await havuz('', ayar, (k) => k.deArtikel !== '–' && !!k.de, 10);
    let sira = 0, dogru = 0, yanlis = 0, kalan = SURE, kilitli = false;
    const yanlislar: Kelime[] = [];
    kok.innerHTML = `
      <div class="oyun-ust">${geriDugmesi()}<h1 class="baslik">der · die · das</h1><span class="tur-sayac">⏱️ <b class="sure">${SURE}</b></span></div>
      <div class="sure-cubuk"><i></i></div>
      <div class="artikel-soru" aria-live="polite"><span class="harf-emoji" aria-hidden="true"></span><b class="soru-de"></b><small class="soru-tr"></small></div>
      <p class="skor">✅ <b class="d">0</b> &nbsp; ❌ <b class="y">0</b></p>
      <div class="artikel-dugmeler">
        <button class="a-der" data-a="der">der</button>
        <button class="a-die" data-a="die">die</button>
        <button class="a-das" data-a="das">das</button>
      </div>`;
    const soru = () => {
      if (sira >= liste.length) { liste = karistir(liste); sira = 0; }
      const k = liste[sira];
      kok.querySelector('.artikel-soru .harf-emoji')!.textContent = k.emoji;
      kok.querySelector('.soru-de')!.textContent = k.de;
      kok.querySelector('.soru-de')!.className = 'soru-de';
      kok.querySelector('.soru-tr')!.textContent = k.tr;
    };
    const bitir = async () => {
      durdur();
      const toplam = dogru + yanlis;
      const enIyi = await degerOku('enIyiArtikel', 0);
      const rekor = dogru > enIyi;
      if (rekor) await degerYaz('enIyiArtikel', dogru);
      sonucGoster(kok, rekor ? `🏆 Yeni rekor: ${dogru}!` : `${dogru} doğru!`,
        `${toplam} sorudan ${dogru} doğru.${yanlislar.length ? `<br>Tekrar bak: ${tekil(yanlislar, (k) => k.id).slice(0, 6).map((k) => almancaHtml(k)).join(', ')}` : ''}`,
        dogru >= 15 ? 3 : dogru >= 8 ? 2 : 1, basla);
    };
    kok.querySelector('.artikel-dugmeler')!.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
      if (!b || kilitli || kalan <= 0) return;
      const k = liste[sira];
      const soruEl = kok.querySelector<HTMLElement>('.soru-de')!;
      if (b.dataset.a === k.deArtikel) {
        dogru++;
        titret(15);
        efekt.dogru();
        soruEl.innerHTML = almancaHtml(k);
        b.animate([{ transform: 'scale(1.1)' }, { transform: 'scale(1)' }], { duration: 200 });
      } else {
        yanlis++;
        yanlislar.push(k);
        titret(80);
        efekt.yanlis();
        soruEl.innerHTML = almancaHtml(k);
        salla(b);
      }
      kok.querySelector('.d')!.textContent = String(dogru);
      kok.querySelector('.y')!.textContent = String(yanlis);
      kilitli = true;
      oku(almancaOkunus(k), 'de');
      setTimeout(() => { kilitli = false; sira++; if (kalan > 0) soru(); }, b.dataset.a === k.deArtikel ? 450 : 1100);
    });
    soru();
    const cubuk = kok.querySelector<HTMLElement>('.sure-cubuk i')!;
    zamanlayici = setInterval(() => {
      kalan--;
      kok.querySelector('.sure')!.textContent = String(kalan);
      cubuk.style.width = `${(kalan / SURE) * 100}%`;
      if (kalan <= 0) bitir();
      else if (kalan === 10) bildir('⏱️ Son 10 saniye!', 1200);
    }, 1000);
  };
  await basla();
  return durdur;
}
