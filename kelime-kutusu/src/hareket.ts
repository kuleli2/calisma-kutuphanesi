/** Sallama ve eğme algılama (devicemotion). Sensör yoksa hiçbir şey olmaz; "Salla!" düğmesi her zaman çalışır. */

/** Sallamayı ivme büyüklüğü örneklerinden algılayan saf sınıf (test edilebilir). */
export class SallamaAlgilayici {
  private vuruslar: number[] = [];
  private son = -Infinity;
  constructor(
    private esik = 13, // m/s², yerçekimi hariç
    private gerekenVurus = 3,
    private pencere = 700, // ms
    private bekleme = 1200, // iki sallama arası en az süre (ms)
  ) {}
  /** Yeni bir ölçüm ekler; sallama tamamlandıysa true döner. */
  ornek(buyukluk: number, zaman: number): boolean {
    if (buyukluk < this.esik) return false;
    this.vuruslar = this.vuruslar.filter((t) => zaman - t <= this.pencere);
    // aynı darbenin ardışık ölçümlerini tek say
    if (this.vuruslar.length && zaman - this.vuruslar[this.vuruslar.length - 1] < 60) return false;
    this.vuruslar.push(zaman);
    if (this.vuruslar.length >= this.gerekenVurus && zaman - this.son >= this.bekleme) {
      this.son = zaman;
      this.vuruslar = [];
      return true;
    }
    return false;
  }
}

/**
 * accelerationIncludingGravity (cihaz ekseni) → ekrandaki yerçekimi yönü (x sağ, y aşağı, ~[-1, 1]).
 * @param aci ekran dönüş açısı (screen.orientation.angle: 0, 90, 180, 270)
 * @param ios iOS işaretleri Android'in tersidir
 */
export function egimdenYercekimi(ax: number, ay: number, aci: number, ios: boolean): { x: number; y: number } {
  const s = ios ? 1 : -1;
  // dikey (portre) cihaz koordinatlarında yerçekimi
  const dx = (s * ax) / 9.81;
  const dy = (-s * ay) / 9.81;
  const r = (-aci * Math.PI) / 180;
  const x = dx * Math.cos(r) - dy * Math.sin(r);
  const y = dx * Math.sin(r) + dy * Math.cos(r);
  const sinirla = (v: number) => Math.max(-1, Math.min(1, v));
  return { x: sinirla(x) + 0, y: sinirla(y) + 0 };
}

type IzinliOlay = typeof DeviceMotionEvent & { requestPermission?: () => Promise<'granted' | 'denied'> };

export const hareketVar = () => typeof window !== 'undefined' && 'DeviceMotionEvent' in window;
export const izinGerekli = () => hareketVar() && typeof (window.DeviceMotionEvent as IzinliOlay).requestPermission === 'function';
const ios = typeof navigator !== 'undefined' && (/iPad|iPhone|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1));

let izinVerildi = !izinGerekli();

/** iOS'ta izni ister; mutlaka bir dokunuşun içinden çağrılmalı. */
export async function hareketIzniIste(): Promise<boolean> {
  if (!hareketVar()) return false;
  if (izinVerildi) return true;
  try {
    izinVerildi = (await (window.DeviceMotionEvent as IzinliOlay).requestPermission!()) === 'granted';
  } catch {
    izinVerildi = false;
  }
  return izinVerildi;
}
export const hareketIzniVar = () => izinVerildi;

export interface HareketDinleyici {
  salla?: () => void;
  /** Ekrana göre yerçekimi yönü. */
  egim?: (x: number, y: number) => void;
  /** Anlık sarsıntı (yerçekimsiz ivme, ekran ekseninde, m/s²). */
  sarsinti?: (x: number, y: number) => void;
}

/** Dinlemeye başlar; durdurma fonksiyonu döner. */
export function hareketiDinle(d: HareketDinleyici): () => void {
  if (!hareketVar()) return () => {};
  const algilayici = new SallamaAlgilayici();
  let gx = 0, gy = 0, gz = 0, ilk = true;
  const dinle = (e: DeviceMotionEvent) => {
    const g = e.accelerationIncludingGravity;
    if (!g || g.x == null || g.y == null) return;
    const z = g.z ?? 0;
    // alçak geçiren süzgeçle yerçekimini tahmin et
    if (ilk) { gx = g.x; gy = g.y; gz = z; ilk = false; }
    gx = gx * 0.85 + g.x * 0.15; gy = gy * 0.85 + g.y * 0.15; gz = gz * 0.85 + z * 0.15;
    const a = e.acceleration && e.acceleration.x != null ? e.acceleration : { x: g.x - gx, y: g.y - gy, z: z - gz };
    const ax = a.x ?? 0, ay = a.y ?? 0, az = a.z ?? 0;
    const aci = ekranAcisi();
    if (algilayici.ornek(Math.hypot(ax, ay, az), e.timeStamp || performance.now())) d.salla?.();
    if (d.egim) { const y = egimdenYercekimi(gx, gy, aci, ios); d.egim(y.x, y.y); }
    if (d.sarsinti) { const s = egimdenYercekimi(ax, ay, aci, ios); d.sarsinti(s.x * 9.81, s.y * 9.81); }
  };
  window.addEventListener('devicemotion', dinle);
  return () => window.removeEventListener('devicemotion', dinle);
}

function ekranAcisi(): number {
  const a = screen.orientation?.angle ?? (window as unknown as { orientation?: number }).orientation ?? 0;
  return ((a % 360) + 360) % 360;
}
