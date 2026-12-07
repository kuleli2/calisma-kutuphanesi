import { oku, sus } from '../ses';
import { efekt } from '../efekt';
import { ayarlariOku } from '../veri/db';
import type { Kelime } from '../veri/tipler';
import { almancaHtml, azHareket, kac, titret } from '../ui';

export type KartSonucu = 'biliyorum' | 'tekrar' | 'duzenle' | null;

interface Secenek {
  /** "Biliyorum / Tekrar" düğmeleri gösterilsin mi? */
  cevap?: boolean;
  /** "Düzenle" düğmesi gösterilsin mi? */
  duzenle?: boolean;
  /** Altın sürpriz kart mı? */
  altin?: boolean;
  /** Kartın büyümeye başlayacağı ekran konumu. */
  kaynak?: DOMRect;
}

const almancaOkunus = (k: Kelime) => (k.deArtikel === '–' ? k.de : `${k.deArtikel} ${k.de}`);

/** Büyük kartı açar. Ön yüz: emoji + Türkçe. Arka yüz: açık diller. */
export async function kartAc(k: Kelime, s: Secenek = {}): Promise<KartSonucu> {
  const { diller } = await ayarlariOku();
  return new Promise((coz) => {
    const perde = document.createElement('div');
    perde.className = 'kart-perde';
    perde.innerHTML = `
      <div class="buyuk-kart ${s.altin ? 'altin' : ''}" role="dialog" aria-modal="true" aria-label="Kelime kartı: ${kac(k.tr)}">
        <div class="kart-ic">
          <section class="yuz on" aria-hidden="false">
            ${s.altin ? '<p class="altin-yazi">✨ Altın kart! ✨</p>' : ''}
            <div class="kart-emoji" aria-hidden="true">${kac(k.emoji)}</div>
            <h2 class="kart-tr">${kac(k.tr)}</h2>
            <button class="oku-dugme ikincil" data-dil="tr" aria-label="Türkçesini dinle">🔊</button>
            <p class="ipucu">Çevirmek için karta dokun</p>
          </section>
          <section class="yuz arka" aria-hidden="true">
            <div class="kart-emoji kucuk" aria-hidden="true">${kac(k.emoji)}</div>
            <p class="kart-tr-kucuk">${kac(k.tr)}</p>
            ${diller.en && k.en ? `<div class="dil-satir"><span class="bayrak" aria-label="İngilizce">🇬🇧</span><span class="en" lang="en">${kac(k.en)}</span><button class="oku-dugme ikincil" data-dil="en" aria-label="İngilizcesini dinle">🔊</button></div>` : ''}
            ${diller.de && k.de ? `<div class="dil-satir"><span class="bayrak" aria-label="Almanca">🇩🇪</span><span lang="de">${almancaHtml(k)}</span><button class="oku-dugme ikincil" data-dil="de" aria-label="Almancasını dinle">🔊</button></div>` : ''}
          </section>
        </div>
      </div>
      <div class="kart-dugmeler">
        <button class="cevir turuncu">🔄 Çevir</button>
        ${s.cevap ? '<button class="tekrar kirmizi" data-sonuc="tekrar">🔁 Tekrar</button><button class="biliyorum yesil" data-sonuc="biliyorum">✅ Biliyorum</button>' : ''}
        ${s.duzenle ? '<button class="ikincil" data-sonuc="duzenle">✏️ Düzenle</button>' : ''}
        <button class="kapat ikincil" aria-label="Kapat">✖</button>
      </div>`;
    document.body.append(perde);
    const kart = perde.querySelector<HTMLElement>('.buyuk-kart')!;
    const on = perde.querySelector<HTMLElement>('.on')!;
    const arka = perde.querySelector<HTMLElement>('.arka')!;
    const onceki = document.activeElement as HTMLElement | null;

    // Kaynaktan büyüme animasyonu
    if (s.kaynak && !azHareket()) {
      const r = kart.getBoundingClientRect();
      const dx = s.kaynak.left + s.kaynak.width / 2 - (r.left + r.width / 2);
      const dy = s.kaynak.top + s.kaynak.height / 2 - (r.top + r.height / 2);
      kart.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${s.kaynak.width / r.width})` }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,1.3,.5,1)' });
    }

    let cevrildi = false;
    const cevir = () => {
      cevrildi = !cevrildi;
      kart.classList.toggle('cevrik', cevrildi);
      perde.classList.add('goruldu');
      on.setAttribute('aria-hidden', String(cevrildi));
      arka.setAttribute('aria-hidden', String(!cevrildi));
      titret(15);
      sus();
      if (cevrildi) arkayiOku();
      else oku(k.tr, 'tr');
    };
    const arkayiOku = async () => {
      if (diller.en && k.en) await oku(k.en, 'en');
      if (!cevrildi) return;
      if (diller.de && k.de) await oku(almancaOkunus(k), 'de');
    };

    const bitir = (sonuc: KartSonucu) => {
      sus();
      document.removeEventListener('keydown', tus);
      const son = () => { perde.remove(); onceki?.focus?.(); coz(sonuc); };
      if (azHareket()) return son();
      const anim = sonuc === 'biliyorum'
        ? [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-60vh) scale(.2) rotate(20deg)', opacity: 0 }]
        : sonuc === 'tekrar'
          ? [{ transform: 'none', opacity: 1 }, { transform: 'translateX(60vw) scale(.3) rotate(-15deg)', opacity: 0 }]
          : [{ transform: 'none', opacity: 1 }, { transform: 'scale(.6)', opacity: 0 }];
      perde.classList.add('kapaniyor');
      kart.animate(anim, { duration: 260, easing: 'ease-in', fill: 'forwards' }).finished.then(son, son);
    };

    kart.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>('.oku-dugme');
      if (b) {
        e.stopPropagation();
        sus();
        const dil = b.dataset.dil as 'tr' | 'en' | 'de';
        oku(dil === 'tr' ? k.tr : dil === 'en' ? k.en : almancaOkunus(k), dil);
        return;
      }
      cevir();
    });
    perde.querySelector<HTMLButtonElement>('.cevir')!.onclick = cevir;
    perde.querySelector<HTMLButtonElement>('.kapat')!.onclick = () => bitir(null);
    perde.querySelectorAll<HTMLButtonElement>('[data-sonuc]').forEach((b) => {
      b.onclick = () => {
        // Cevap vermeden önce arka yüzü en az bir kez görsün
        if (!cevrildi && b.dataset.sonuc !== 'duzenle') { cevir(); return; }
        titret(b.dataset.sonuc === 'biliyorum' ? [20, 40, 20] : 40);
        if (b.dataset.sonuc === 'biliyorum') efekt.dogru();
        else if (b.dataset.sonuc === 'tekrar') efekt.yanlis();
        bitir(b.dataset.sonuc as KartSonucu);
      };
    });
    perde.addEventListener('click', (e) => { if (e.target === perde) bitir(null); });
    const tus = (e: KeyboardEvent) => {
      if (e.key === 'Escape') bitir(null);
      else if (e.key === ' ' || e.key === 'Enter') { if (document.activeElement === document.body || document.activeElement === kart) { e.preventDefault(); cevir(); } }
    };
    document.addEventListener('keydown', tus);
    kart.tabIndex = 0;
    kart.focus();
    oku(k.tr, 'tr');
  });
}
