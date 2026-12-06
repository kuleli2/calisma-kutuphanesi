/**
 * All sounds are synthesised with the Web Audio API — no audio files.
 */
type SfxName = 'place' | 'break' | 'dig' | 'step' | 'jump' | 'boing' | 'teleport' | 'kupcuk' | 'click' | 'potion' | 'undo' | 'splash' | 'pop' | 'paint';

export class Sound {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  volume = 0.8;
  muted = false;
  music = true;
  private musicTimer = 0;
  private musicStep = 0;

  /** Must be called from a user gesture (iOS). */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
      this.sfxBus = this.ctx.createGain();
      this.sfxBus.connect(this.master);
      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = 0.22;
      this.musicBus.connect(this.master);
      const len = this.ctx.sampleRate * 0.5;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.apply();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  apply() {
    if (this.master) this.master.gain.value = this.muted ? 0 : this.volume;
    if (this.musicBus) this.musicBus.gain.value = this.music ? 0.22 : 0;
  }

  suspend() { this.ctx?.suspend().catch(() => {}); }
  resume() { if (this.ctx && this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); }

  private tone(freq: number, dur: number, type: OscillatorType, vol: number, slideTo?: number, delay = 0, bus?: GainNode) {
    const ctx = this.ctx;
    if (!ctx || !this.sfxBus) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(bus ?? this.sfxBus);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private noise(dur: number, vol: number, freq: number, q = 1, delay = 0) {
    const ctx = this.ctx;
    if (!ctx || !this.sfxBus || !this.noiseBuf) return;
    const t = ctx.currentTime + delay;
    const s = ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    s.playbackRate.value = 0.8 + Math.random() * 0.4;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.sfxBus);
    s.start(t);
    s.stop(t + dur + 0.05);
  }

  play(name: SfxName) {
    if (!this.ctx || this.muted) return;
    const r = 0.9 + Math.random() * 0.2;
    switch (name) {
      case 'place': this.tone(220 * r, 0.09, 'triangle', 0.35, 140); this.noise(0.06, 0.25, 900); break;
      case 'break': this.noise(0.18, 0.45, 600 * r, 0.8); this.tone(160 * r, 0.12, 'square', 0.08, 70); break;
      case 'dig': this.noise(0.05, 0.18, 1200 * r, 2); break;
      case 'step': this.noise(0.05, 0.07, 500 * r, 1.5); break;
      case 'jump': this.tone(300 * r, 0.12, 'sine', 0.15, 520); break;
      case 'boing':
        this.tone(160, 0.45, 'sine', 0.45, 680);
        this.tone(320, 0.35, 'triangle', 0.15, 900, 0.03);
        break;
      case 'teleport':
        [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.25, 'sine', 0.18, f * 1.02, i * 0.05));
        this.noise(0.4, 0.08, 4000, 3);
        break;
      case 'kupcuk':
        this.tone(880 * r, 0.08, 'square', 0.06, 1320);
        this.tone(1320 * r, 0.08, 'square', 0.05, 990, 0.09);
        break;
      case 'click': this.tone(660, 0.05, 'triangle', 0.15); break;
      case 'potion': [392, 494, 587, 784].forEach((f, i) => this.tone(f, 0.18, 'triangle', 0.2, f * 1.5, i * 0.06)); break;
      case 'undo': this.tone(700, 0.08, 'sine', 0.18, 420); break;
      case 'splash': this.noise(0.35, 0.3, 700, 0.6); break;
      case 'pop': this.tone(500 * r, 0.06, 'sine', 0.25, 900); break;
      case 'paint': this.noise(0.12, 0.2, 2500, 1.2); this.tone(880 * r, 0.06, 'sine', 0.08); break;
    }
  }

  /** Soft generative ambient melody (pentatonic). Call every frame. */
  tickMusic(dt: number, night: boolean) {
    if (!this.ctx || !this.music || this.muted || !this.musicBus) return;
    this.musicTimer -= dt;
    if (this.musicTimer > 0) return;
    const scale = night ? [220, 261.6, 293.7, 349.2, 392, 440] : [261.6, 293.7, 329.6, 392, 440, 523.3];
    this.musicStep++;
    const pick = scale[Math.floor(Math.random() * scale.length)];
    this.tone(pick, 1.6, 'sine', 0.25, undefined, 0, this.musicBus);
    if (this.musicStep % 4 === 0) this.tone(pick / 2, 2.6, 'triangle', 0.18, undefined, 0, this.musicBus);
    if (Math.random() < 0.3) this.tone(pick * 1.5, 1.2, 'sine', 0.12, undefined, 0.4, this.musicBus);
    this.musicTimer = 0.9 + Math.random() * 1.6 + (night ? 0.8 : 0);
  }
}

export const sound = new Sound();
