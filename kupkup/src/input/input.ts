/**
 * Unified input: virtual joystick + swipe-look + tap/hold on touch screens,
 * WASD + pointer lock on desktop. Gameplay reads a plain state object.
 */
export type InputEvent =
  | 'tap' | 'digStart' | 'digEnd' | 'place' | 'toggleFly' | 'menu' | 'panel'
  | 'undo' | 'redo' | 'paintTool' | 'mirror' | 'size' | `slot${number}` | 'slotNext' | 'slotPrev';

export interface InputState {
  moveX: number; // strafe right +
  moveZ: number; // forward +
  lookX: number; // accumulated yaw delta (radians)
  lookY: number;
  jump: boolean;
  down: boolean;
  sprint: boolean;
}

const HOLD_MS = 280;
const TAP_MOVE = 14;

export class Input {
  readonly state: InputState = { moveX: 0, moveZ: 0, lookX: 0, lookY: 0, jump: false, down: false, sprint: false };
  private events: InputEvent[] = [];
  enabled = false;
  sensitivity = 1;
  leftHanded = false;
  /** Set by game: whether touch controls are shown. */
  touchMode = false;
  private keys = new Set<string>();
  private lastJumpTap = 0;
  // joystick
  private joyId = -1;
  private joyOrigin = { x: 0, y: 0 };
  private joyVec = { x: 0, y: 0 };
  private joyBase: HTMLElement;
  private joyKnob: HTMLElement;
  // look
  private lookId = -1;
  private lookStart = { x: 0, y: 0, t: 0 };
  private lookLast = { x: 0, y: 0 };
  private lookMoved = 0;
  private digging = false;
  private holdTimer = 0;
  // mouse
  private mouseDown = false;
  onPointerLockChange?: (locked: boolean) => void;

  constructor(surface: HTMLElement, private canvas: HTMLCanvasElement) {
    this.joyBase = document.createElement('div');
    this.joyBase.className = 'joy-base';
    this.joyKnob = document.createElement('div');
    this.joyKnob.className = 'joy-knob';
    this.joyBase.appendChild(this.joyKnob);
    surface.appendChild(this.joyBase);

    surface.addEventListener('pointerdown', (e) => this.onDown(e));
    window.addEventListener('pointermove', (e) => this.onMove(e), { passive: false });
    window.addEventListener('pointerup', (e) => this.onUp(e));
    window.addEventListener('pointercancel', (e) => this.onUp(e));
    surface.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('keydown', (e) => this.onKey(e, true));
    window.addEventListener('keyup', (e) => this.onKey(e, false));
    window.addEventListener('blur', () => { this.keys.clear(); this.resetTouches(); });
    window.addEventListener('wheel', (e) => { if (this.enabled && !this.touchMode) this.push(e.deltaY > 0 ? 'slotNext' : 'slotPrev'); }, { passive: true });
    document.addEventListener('pointerlockchange', () => this.onPointerLockChange?.(this.locked));
    document.addEventListener('mousemove', (e) => {
      if (!this.locked || !this.enabled) return;
      this.state.lookX -= e.movementX * 0.0024 * this.sensitivity;
      this.state.lookY -= e.movementY * 0.0024 * this.sensitivity;
    });
    this.updateJoyVisual();
  }

  get locked() { return document.pointerLockElement === this.canvas; }

  requestLock() {
    if (this.touchMode) return;
    const p = this.canvas.requestPointerLock?.() as unknown as Promise<void> | undefined;
    p?.catch?.(() => {});
  }

  exitLock() {
    if (this.locked) document.exitPointerLock();
  }

  /** Take all queued events. */
  drain(): InputEvent[] {
    const e = this.events;
    this.events = [];
    return e;
  }

  push(e: InputEvent) {
    if (this.enabled) this.events.push(e);
  }

  get isDigging() { return this.digging || this.mouseDown; }

  consumeLook(): [number, number] {
    const r: [number, number] = [this.state.lookX, this.state.lookY];
    this.state.lookX = 0; this.state.lookY = 0;
    return r;
  }

  /** Jump button pressed via HUD: handles double-tap to fly. */
  jumpPress(down: boolean) {
    if (down) {
      const now = performance.now();
      if (now - this.lastJumpTap < 320) { this.push('toggleFly'); this.lastJumpTap = 0; }
      else this.lastJumpTap = now;
    }
    this.state.jump = down;
  }

  resetTouches() {
    this.joyId = -1; this.lookId = -1; this.joyVec.x = this.joyVec.y = 0;
    if (this.digging) { this.digging = false; this.push('digEnd'); }
    clearTimeout(this.holdTimer);
    this.state.jump = false; this.state.down = false;
    this.mouseDown = false;
    this.updateJoyVisual();
    this.updateMove();
  }

  private inJoyZone(x: number, y: number): boolean {
    const w = window.innerWidth, h = window.innerHeight;
    const left = this.leftHanded ? x > w * 0.6 : x < w * 0.4;
    return left && y > h * 0.3;
  }

  private onDown(e: PointerEvent) {
    if (!this.enabled) return;
    if (e.pointerType === 'mouse') {
      if (!this.locked) { this.requestLock(); return; }
      if (e.button === 0) { this.mouseDown = true; this.push('digStart'); }
      else if (e.button === 2) this.push('place');
      return;
    }
    e.preventDefault();
    if (this.joyId < 0 && this.inJoyZone(e.clientX, e.clientY)) {
      this.joyId = e.pointerId;
      this.joyOrigin = { x: e.clientX, y: e.clientY };
      this.joyVec = { x: 0, y: 0 };
      this.updateJoyVisual();
      return;
    }
    if (this.lookId < 0) {
      this.lookId = e.pointerId;
      this.lookStart = { x: e.clientX, y: e.clientY, t: performance.now() };
      this.lookLast = { x: e.clientX, y: e.clientY };
      this.lookMoved = 0;
      clearTimeout(this.holdTimer);
      this.holdTimer = window.setTimeout(() => {
        if (this.lookId === e.pointerId && this.lookMoved < TAP_MOVE) { this.digging = true; this.push('digStart'); }
      }, HOLD_MS);
    }
  }

  private onMove(e: PointerEvent) {
    if (e.pointerType === 'mouse') return;
    if (e.pointerId === this.joyId) {
      e.preventDefault();
      const R = 56;
      let dx = e.clientX - this.joyOrigin.x, dy = e.clientY - this.joyOrigin.y;
      const len = Math.hypot(dx, dy);
      if (len > R) {
        // Follow the finger so the stick never "sticks".
        this.joyOrigin.x += (dx / len) * (len - R);
        this.joyOrigin.y += (dy / len) * (len - R);
        dx = (dx / len) * R; dy = (dy / len) * R;
      }
      this.joyVec = { x: dx / R, y: dy / R };
      this.updateJoyVisual();
      this.updateMove();
    } else if (e.pointerId === this.lookId) {
      e.preventDefault();
      const dx = e.clientX - this.lookLast.x, dy = e.clientY - this.lookLast.y;
      this.lookLast = { x: e.clientX, y: e.clientY };
      this.lookMoved += Math.abs(dx) + Math.abs(dy);
      const k = 0.0058 * this.sensitivity;
      this.state.lookX -= dx * k;
      this.state.lookY -= dy * k;
    }
  }

  private onUp(e: PointerEvent) {
    if (e.pointerType === 'mouse') {
      if (e.button === 0 && this.mouseDown) { this.mouseDown = false; this.push('digEnd'); }
      return;
    }
    if (e.pointerId === this.joyId) {
      this.joyId = -1;
      this.joyVec = { x: 0, y: 0 };
      this.updateJoyVisual();
      this.updateMove();
    } else if (e.pointerId === this.lookId) {
      this.lookId = -1;
      clearTimeout(this.holdTimer);
      const dt = performance.now() - this.lookStart.t;
      if (this.digging) { this.digging = false; this.push('digEnd'); }
      else if (dt < HOLD_MS + 40 && this.lookMoved < TAP_MOVE && e.type === 'pointerup') this.push('tap');
    }
  }

  private updateJoyVisual() {
    const active = this.joyId >= 0;
    this.joyBase.classList.toggle('active', active);
    if (active) {
      this.joyBase.style.left = this.joyOrigin.x + 'px';
      this.joyBase.style.top = this.joyOrigin.y + 'px';
    } else {
      this.joyBase.style.left = '';
      this.joyBase.style.top = '';
    }
    this.joyKnob.style.transform = `translate(${this.joyVec.x * 40}px, ${this.joyVec.y * 40}px)`;
  }

  private updateMove() {
    const k = this.keys;
    let mx = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    let mz = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
    if (this.joyId >= 0) {
      mx = this.joyVec.x; mz = -this.joyVec.y;
      const len = Math.hypot(mx, mz);
      if (len < 0.15) { mx = 0; mz = 0; }
    }
    const len = Math.hypot(mx, mz);
    if (len > 1) { mx /= len; mz /= len; }
    this.state.moveX = mx;
    this.state.moveZ = mz;
    this.state.sprint = k.has('ControlLeft') || (this.joyId >= 0 && len > 0.95);
  }

  private onKey(e: KeyboardEvent, down: boolean) {
    if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
    const code = e.code;
    if (down && !this.enabled) {
      if (code === 'Escape') this.events.push('menu');
      return;
    }
    if (down) {
      if (e.repeat && code !== 'Space') return;
      if ((e.ctrlKey || e.metaKey) && code === 'KeyZ') { this.push(e.shiftKey ? 'redo' : 'undo'); e.preventDefault(); return; }
      if ((e.ctrlKey || e.metaKey) && code === 'KeyY') { this.push('redo'); e.preventDefault(); return; }
      if (code.startsWith('Digit')) { const n = Number(code.slice(5)); if (n >= 1 && n <= 9) this.push(`slot${n - 1}`); }
      if (code === 'Space' && !e.repeat) this.jumpPress(true);
      if (code === 'KeyE') this.push('panel');
      if (code === 'Escape') this.push('menu');
      if (code === 'KeyF') this.push('toggleFly');
      if (code === 'KeyP') this.push('paintTool');
      if (code === 'KeyM') this.push('mirror');
      if (code === 'KeyG') this.push('size');
      if (code === 'KeyZ' && !(e.ctrlKey || e.metaKey)) this.push('undo');
      if (code === 'KeyX') this.push('redo');
      if (code === 'Space' || code.startsWith('Arrow')) e.preventDefault();
      this.keys.add(code);
    } else {
      this.keys.delete(code);
      if (code === 'Space') this.state.jump = false;
    }
    this.state.down = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.downButton;
    this.updateMove();
  }

  downButton = false;
  setDown(v: boolean) {
    this.downButton = v;
    this.state.down = v || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
  }
}
