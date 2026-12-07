/**
 * "Kutucuk" — kutu ekranındaki sandık karakteri.
 * Kocaman oynak gözler, dişli ağız, minik ayaklar, konuşma balonu ve olaylara göre ruh hâli.
 */
import { azHareket } from './ui';

export type Ruh = 'normal' | 'mutlu' | 'sersem' | 'uzgun' | 'heyecan' | 'uyku' | 'gidik' | 'tok';

const SOZLER = {
  merhaba: ['Selam! Beni salla!', 'Hadi oynayalım!', 'İçimde kelimeler var!', 'Gıdıklama ama… ya da gıdıkla!'],
  dok: ['Hapşuu!', 'Al bakalım!', 'Sürpriiiz!', 'Kartlar geliyooor!', 'Hoppaa!'],
  sersem: ['Başım dönüyor!', 'Dur dur dur!', 'Deprem mi oluyor?', 'Vıııı!', 'Önce yerdekilere bak!'],
  yut: ['Nyam nyam!', 'Mmm, lezzetli kelime!', 'Aferin sana!', 'Bir tane daha!', 'Hap diye yuttum!', 'Süpersin!'],
  tekrar: ['Olsun, yine gelir!', 'Bunu birlikte öğreniriz.', 'Hmm, zor bir kelimeydi.', 'Sonra bir daha bakarız!'],
  altinDustu: ['Vay! Altın kart!', 'Parıl parıl!', 'Bu çok özel!'],
  altinYut: ['Altııın! Harikasın!', 'Hazine benim! Yani senin!'],
  gidik: ['Hihi, gıdıklanıyorum!', 'Hey, orası gıdık!', 'Hahaha, dur!', 'Beni salla, beni!'],
  bitti: ['Karnım tok!', 'Bugünlük bu kadar. Yarın yine gel!', 'Ohh, doydum!'],
  uyku: ['Zzz…', 'Hıımm… beni salla…'],
  uyan: ['Ha? Uyumuyordum!', 'Buradayım!', 'Uyandım uyandım!'],
} as const;
export type Olay = keyof typeof SOZLER;

const rastgele = <T,>(dizi: readonly T[]) => dizi[Math.floor(Math.random() * dizi.length)];

export const KUTUCUK_HTML = `
  <div class="balon" aria-live="polite"></div>
  <span class="zzz" aria-hidden="true">Z<i>z</i><b>z</b></span>
  <div class="agiz-ic"><span class="dil"></span></div>
  <div class="kapak">
    <span class="kas sol"></span><span class="kas sag"></span>
    <span class="goz sol"><i class="bebek"></i></span><span class="goz sag"><i class="bebek"></i></span>
    <span class="dis sol"></span><span class="dis sag"></span>
    <span class="kapak-serit"></span>
  </div>
  <div class="sandik-govde">
    <span class="yanak sol"></span><span class="yanak sag"></span>
    <span class="kilit"></span>
  </div>
  <span class="ayak sol"></span><span class="ayak sag"></span>`;

export class Kutucuk {
  private ruhZamani?: ReturnType<typeof setTimeout>;
  private balonZamani?: ReturnType<typeof setTimeout>;
  private sonHareket = performance.now();
  private uyuyor = false;
  private bakis = { x: 0, y: 0 };
  private uykuDenetimi: ReturnType<typeof setInterval>;
  private balon: HTMLElement;
  /** Geçici ruh hâli bitince dönülecek hâl. */
  temel: Ruh = 'normal';

  constructor(public el: HTMLElement) {
    this.el.innerHTML = KUTUCUK_HTML;
    this.balon = this.el.querySelector('.balon')!;
    this.el.dataset.ruh = 'normal';
    this.uykuDenetimi = setInterval(() => {
      if (!this.uyuyor && performance.now() - this.sonHareket > 20000) {
        this.uyuyor = true;
        this.ruh('uyku', 0);
        this.soyle('uyku');
      }
    }, 2000);
    this.el.addEventListener('pointerdown', () => this.gidikla());
  }

  /** Ruh hâlini değiştirir; süre > 0 ise sonra temel hâle döner. */
  ruh(r: Ruh, sure = 1600) {
    clearTimeout(this.ruhZamani);
    this.el.dataset.ruh = r;
    if (sure > 0) this.ruhZamani = setTimeout(() => { this.el.dataset.ruh = this.uyuyor ? 'uyku' : this.temel; }, sure);
  }

  konus(metin: string, sure = 2200) {
    clearTimeout(this.balonZamani);
    this.balon.textContent = metin;
    this.balon.classList.remove('gorunur');
    void this.balon.offsetWidth; // animasyonu yeniden başlat
    this.balon.classList.add('gorunur');
    this.balonZamani = setTimeout(() => this.balon.classList.remove('gorunur'), sure);
  }

  soyle(olay: Olay, sure?: number) { this.konus(rastgele(SOZLER[olay]), sure); }

  /** Kullanıcı bir şey yaptı: uyanık kal (uyuyorsa uyan). */
  canlan() {
    this.sonHareket = performance.now();
    if (this.uyuyor) {
      this.uyuyor = false;
      this.ruh('heyecan', 900);
      this.soyle('uyan', 1500);
    }
  }

  ac() { this.el.classList.add('acik'); }
  kapa() { this.el.classList.remove('acik'); }

  /** Kart yutma: kapak birkaç kez çatırdar. */
  yut(altin = false) {
    this.el.classList.remove('yiyor');
    void this.el.offsetWidth;
    this.el.classList.add('yiyor');
    setTimeout(() => this.el.classList.remove('yiyor'), 700);
    this.ruh(altin ? 'heyecan' : 'mutlu', 1400);
    this.soyle(altin ? 'altinYut' : 'yut', 1800);
  }

  gidikla() {
    const uyuyordu = this.uyuyor;
    this.canlan();
    if (uyuyordu) return;
    this.ruh('gidik', 1200);
    this.soyle('gidik', 1500);
  }

  /**
   * Gözler bir noktaya baksın (sahne koordinatı). Göz merkezi `gx, gy`.
   */
  bak(hedefX: number, hedefY: number, gozX: number, gozY: number) {
    const dx = hedefX - gozX, dy = hedefY - gozY;
    const d = Math.hypot(dx, dy) || 1;
    const guc = Math.min(1, d / 160);
    const x = (dx / d) * guc, y = (dy / d) * guc;
    if (Math.abs(x - this.bakis.x) + Math.abs(y - this.bakis.y) < 0.03) return;
    this.bakis = { x, y };
    this.el.style.setProperty('--bx', x.toFixed(2));
    this.el.style.setProperty('--by', y.toFixed(2));
  }

  /** Sallanma: gövde sallanır, gözler döner. */
  sallan(guclu = false) {
    this.canlan();
    if (!azHareket()) this.el.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-7deg)' }, { transform: 'rotate(7deg)' }, { transform: 'rotate(-4deg)' }, { transform: 'rotate(0)' }], { duration: 420 });
    if (guclu) { this.ruh('sersem', 1600); this.soyle('sersem', 1600); }
  }

  temizle() {
    clearTimeout(this.ruhZamani);
    clearTimeout(this.balonZamani);
    clearInterval(this.uykuDenetimi);
  }
}

// ---------------------------------------------------------------- Renkler
export interface KutucukRengi {
  ad: string;
  govde: string;
  kapak: string;
  kenar: string;
  serit: string;
  seritKenar: string;
  ayak: string;
  ayakKenar: string;
  kas: string;
  yanak: string;
}

const dik = (ust: string, alt: string) => `linear-gradient(180deg, ${ust}, ${alt})`;

export const KUTUCUK_RENKLERI: Record<string, KutucukRengi> = {
  ahsap: { ad: 'Ahşap', govde: dik('#d9772f', '#a9501b'), kapak: dik('#e8843a', '#b85a1f'), kenar: '#6b3410', serit: '#ffd34d', seritKenar: '#d6a92e', ayak: '#8b4513', ayakKenar: '#5a2a0b', kas: '#5a2a0b', yanak: '#ff7d9c' },
  siyah: { ad: 'Gece Siyahı', govde: dik('#3d3d4a', '#1c1c24'), kapak: dik('#4b4b5a', '#26262f'), kenar: '#0a0a0f', serit: '#ffd34d', seritKenar: '#c9971f', ayak: '#26262f', ayakKenar: '#0a0a0f', kas: '#1c1c24', yanak: '#ff7d9c' },
  mor: { ad: 'Mor Büyü', govde: dik('#9b7bf0', '#6a4fd6'), kapak: dik('#ad8ff5', '#7a5ee0'), kenar: '#3f2a8c', serit: '#ffd34d', seritKenar: '#d6a92e', ayak: '#5a43c0', ayakKenar: '#3f2a8c', kas: '#3f2a8c', yanak: '#ff8fc0' },
  okyanus: { ad: 'Okyanus', govde: dik('#2ec4c9', '#14919a'), kapak: dik('#4fd8dc', '#1aa3ab'), kenar: '#0b5a60', serit: '#ff9f43', seritKenar: '#d47b23', ayak: '#127d85', ayakKenar: '#0b5a60', kas: '#0b5a60', yanak: '#ff7d9c' },
  pembe: { ad: 'Şeker Pembe', govde: dik('#ff8fc0', '#e35a99'), kapak: dik('#ffa6cd', '#ee6aa8'), kenar: '#9c2f63', serit: '#ffffff', seritKenar: '#f0c4dc', ayak: '#c8467f', ayakKenar: '#9c2f63', kas: '#9c2f63', yanak: '#ff4f7d' },
  orman: { ad: 'Orman', govde: dik('#5fc46b', '#2f9142'), kapak: dik('#7ad485', '#3aa04e'), kenar: '#1b5e2a', serit: '#ffd34d', seritKenar: '#d6a92e', ayak: '#2a7d3a', ayakKenar: '#1b5e2a', kas: '#1b5e2a', yanak: '#ff8fa3' },
  ates: { ad: 'Ateş', govde: dik('#ef5a4c', '#b8281e'), kapak: dik('#f7766a', '#c93a2e'), kenar: '#6e140e', serit: '#ffd34d', seritKenar: '#d6a92e', ayak: '#9e2219', ayakKenar: '#6e140e', kas: '#6e140e', yanak: '#ffb3a7' },
  altin: { ad: 'Altın', govde: dik('#ffd34d', '#e0a81e'), kapak: dik('#ffe27a', '#eab42e'), kenar: '#8a6300', serit: '#fff3b0', seritKenar: '#c9971f', ayak: '#c99212', ayakKenar: '#8a6300', kas: '#8a6300', yanak: '#ff8f8f' },
  buz: { ad: 'Buz', govde: dik('#e6f4ff', '#a9d4f5'), kapak: dik('#f3faff', '#bfe0fa'), kenar: '#4a86b8', serit: '#7cc4ff', seritKenar: '#4a86b8', ayak: '#8cc0e8', ayakKenar: '#4a86b8', kas: '#4a86b8', yanak: '#ffa6c9' },
  gokkusagi: { ad: 'Gökkuşağı', govde: 'linear-gradient(90deg, #ff5e5e, #ffb84d, #ffe14d, #5fd36b, #4db8ff, #9b7bf0)', kapak: 'linear-gradient(90deg, #ff7a7a, #ffc96b, #ffea6b, #7ddf87, #6fc6ff, #b097f5)', kenar: '#4b3a8c', serit: '#ffffff', seritKenar: '#d9d2f5', ayak: '#7b68ee', ayakKenar: '#4b3a8c', kas: '#4b3a8c', yanak: '#ff7d9c' },
};

/** Kutucuk'u verilen renge boyar (bilinmeyen renk → ahşap). */
export function renkUygula(el: HTMLElement, id: string) {
  const r = KUTUCUK_RENKLERI[id] ?? KUTUCUK_RENKLERI.ahsap;
  const degerler: Record<string, string> = {
    '--k-govde': r.govde, '--k-kapak': r.kapak, '--k-kenar': r.kenar, '--k-serit': r.serit, '--k-serit-kenar': r.seritKenar,
    '--k-ayak': r.ayak, '--k-ayak-kenar': r.ayakKenar, '--k-kas': r.kas, '--k-yanak': r.yanak,
  };
  for (const [k, v] of Object.entries(degerler)) el.style.setProperty(k, v);
}
