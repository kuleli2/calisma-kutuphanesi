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
