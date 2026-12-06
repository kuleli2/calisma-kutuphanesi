/** Candy rain scheduler: every few minutes harmless candy falls from the sky. */
export class CandyRain {
  enabled = true;
  active = false;
  private timer = 60 + Math.random() * 90;
  /** 0..1 intensity, eased in and out. */
  intensity = 0;

  update(dt: number) {
    this.timer -= dt;
    if (this.timer <= 0) {
      this.active = !this.active;
      this.timer = this.active ? 25 + Math.random() * 15 : 150 + Math.random() * 180;
    }
    const target = this.active && this.enabled ? 1 : 0;
    this.intensity += (target - this.intensity) * Math.min(1, dt * 0.8);
  }

  /** Start right now (for the settings preview / fun button). */
  start() {
    this.active = true;
    this.timer = 30;
  }
}
