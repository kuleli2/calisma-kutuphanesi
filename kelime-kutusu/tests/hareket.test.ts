import { describe, expect, it } from 'vitest';
import { SallamaAlgilayici, egimdenYercekimi } from '../src/hareket';

describe('sallama algılama', () => {
  it('kısa sürede 3 güçlü darbe = sallama', () => {
    const s = new SallamaAlgilayici();
    expect(s.ornek(20, 0)).toBe(false);
    expect(s.ornek(20, 150)).toBe(false);
    expect(s.ornek(20, 300)).toBe(true);
  });
  it('zayıf hareket ve seyrek darbeler sallama sayılmaz', () => {
    const s = new SallamaAlgilayici();
    for (let t = 0; t < 2000; t += 50) expect(s.ornek(5, t)).toBe(false);
    expect(s.ornek(20, 3000)).toBe(false);
    expect(s.ornek(20, 4000)).toBe(false);
    expect(s.ornek(20, 5000)).toBe(false);
  });
  it('aynı darbenin ardışık ölçümleri tek sayılır', () => {
    const s = new SallamaAlgilayici();
    expect(s.ornek(20, 0)).toBe(false);
    expect(s.ornek(20, 16)).toBe(false);
    expect(s.ornek(20, 32)).toBe(false);
  });
  it('iki sallama arasında bekleme süresi var', () => {
    const s = new SallamaAlgilayici();
    s.ornek(20, 0); s.ornek(20, 100);
    expect(s.ornek(20, 200)).toBe(true);
    s.ornek(20, 300); s.ornek(20, 400);
    expect(s.ornek(20, 500)).toBe(false);
    s.ornek(20, 1500); s.ornek(20, 1600);
    expect(s.ornek(20, 1700)).toBe(true);
  });
});

describe('eğimden yerçekimi', () => {
  const yakin = (v: { x: number; y: number }, x: number, y: number) => {
    expect(v.x).toBeCloseTo(x, 1);
    expect(v.y).toBeCloseTo(y, 1);
  };
  it('Android dik tutuş: aşağı', () => yakin(egimdenYercekimi(0, 9.81, 0, false), 0, 1));
  it('iOS dik tutuş: aşağı', () => yakin(egimdenYercekimi(0, -9.81, 0, true), 0, 1));
  it('Android sağa eğik: sağa', () => yakin(egimdenYercekimi(-9.81, 0, 0, false), 1, 0));
  it('masada düz: neredeyse sıfır', () => yakin(egimdenYercekimi(0, 0, 0, false), 0, 0));
  it('yatay ekran (90°): cihazın sol kenarı aşağıda → ekranda aşağı', () => yakin(egimdenYercekimi(9.81, 0, 90, false), 0, 1));
  it('yatay ekran (270°)', () => yakin(egimdenYercekimi(-9.81, 0, 270, false), 0, 1));
});
