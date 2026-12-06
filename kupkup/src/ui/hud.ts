/** In-game heads-up display: hotbar, touch buttons, crosshair, dig ring, feature toggles. */
import { blockDef } from '../world/blocks';
import { PAINT_PALETTE, PAINT_NAMES } from '../world/constants';
import type { SizeMode } from '../world/players';
import { h, clear } from './dom';
import { blockIcon } from './icons';

export interface HudCallbacks {
  slot(i: number): void;
  panel(): void;
  pause(): void;
  undo(): void;
  redo(): void;
  mirror(): void;
  mirrorAxis(): void;
  paintTool(): void;
  paintColor(i: number): void;
  sizeMenu(): void;
  size(mode: SizeMode): void;
  fly(): void;
  jump(down: boolean): void;
  down(down: boolean): void;
}

function holdButton(el: HTMLElement, cb: (down: boolean) => void) {
  let id = -1;
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault(); e.stopPropagation();
    id = e.pointerId;
    el.setPointerCapture?.(e.pointerId);
    el.classList.add('pressed');
    cb(true);
  });
  const up = (e: PointerEvent) => {
    if (e.pointerId !== id) return;
    id = -1;
    el.classList.remove('pressed');
    cb(false);
  };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('lostpointercapture', up);
}

function tapButton(el: HTMLElement, cb: () => void) {
  el.addEventListener('pointerdown', (e) => { e.stopPropagation(); });
  el.addEventListener('click', (e) => { e.stopPropagation(); cb(); });
}

export class Hud {
  readonly root: HTMLElement;
  private hotbar: HTMLElement;
  private slots: HTMLElement[] = [];
  private ringFg: SVGCircleElement;
  private ring: SVGSVGElement;
  private blockName: HTMLElement;
  private nameTimer = 0;
  private flyBtn: HTMLElement;
  private downBtn: HTMLElement;
  private undoBtn: HTMLElement;
  private redoBtn: HTMLElement;
  private mirrorBtn: HTMLElement;
  private paintBtn: HTMLElement;
  private sizeBtn: HTMLElement;
  private palette: HTMLElement;
  private mirrorChip: HTMLElement;
  private sizeMenuEl: HTMLElement;
  private fps: HTMLElement;
  private hint: HTMLElement;
  private touchEls: HTMLElement[] = [];

  constructor(parent: HTMLElement, private cb: HudCallbacks) {
    this.root = h('div', { id: 'hud', class: 'hidden' });
    parent.appendChild(this.root);

    this.root.appendChild(h('div', { class: 'crosshair passive' }));
    this.ring = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    this.ring.setAttribute('class', 'dig-ring passive');
    this.ring.setAttribute('viewBox', '0 0 64 64');
    this.ring.innerHTML = '<circle class="bg" cx="32" cy="32" r="26"/><circle class="fg" cx="32" cy="32" r="26" stroke-dasharray="163.4" stroke-dashoffset="163.4"/>';
    this.ringFg = this.ring.querySelector('.fg')!;
    this.ring.style.display = 'none';
    this.root.appendChild(this.ring);

    // Top-left: pause, undo, redo
    const pause = h('button', { class: 'hbtn', 'aria-label': 'Menü' }, '☰');
    tapButton(pause, cb.pause);
    this.undoBtn = h('button', { class: 'hbtn', 'aria-label': 'Geri al' }, '↩️');
    tapButton(this.undoBtn, cb.undo);
    this.redoBtn = h('button', { class: 'hbtn', 'aria-label': 'Yinele' }, '↪️');
    tapButton(this.redoBtn, cb.redo);
    this.root.appendChild(h('div', { class: 'top-left' }, pause, this.undoBtn, this.redoBtn));

    // Top-right: features
    this.mirrorBtn = h('button', { class: 'hbtn', 'aria-label': 'Ayna modu' }, '🪞');
    tapButton(this.mirrorBtn, cb.mirror);
    this.paintBtn = h('button', { class: 'hbtn', 'aria-label': 'Boya fırçası' }, '🖌️');
    tapButton(this.paintBtn, cb.paintTool);
    this.sizeBtn = h('button', { class: 'hbtn', 'aria-label': 'Küçülme-Büyüme İksiri' }, '🧪');
    tapButton(this.sizeBtn, cb.sizeMenu);
    this.root.appendChild(h('div', { class: 'top-right' }, this.mirrorBtn, this.paintBtn, this.sizeBtn));

    this.sizeMenuEl = h('div', { class: 'size-menu hidden' });
    for (const [mode, label] of [['tiny', '🐜 Minik'], ['normal', '🙂 Normal'], ['giant', '🦖 Dev']] as [SizeMode, string][]) {
      const b = h('button', { class: 'btn small', 'data-size': mode }, label);
      tapButton(b, () => cb.size(mode));
      this.sizeMenuEl.appendChild(b);
    }
    this.root.appendChild(this.sizeMenuEl);

    this.mirrorChip = h('div', { class: 'chip hidden' });
    this.root.appendChild(this.mirrorChip);

    // Right cluster (touch)
    const jump = h('button', { class: 'hbtn big jump', 'aria-label': 'Zıpla' }, '⤒');
    holdButton(jump, cb.jump);
    this.flyBtn = h('button', { class: 'hbtn fly', 'aria-label': 'Uç' }, '🕊️');
    tapButton(this.flyBtn, cb.fly);
    this.downBtn = h('button', { class: 'hbtn down hidden', 'aria-label': 'İn' }, '⤓');
    holdButton(this.downBtn, cb.down);
    const cluster = h('div', { class: 'right-cluster' }, jump, this.flyBtn, this.downBtn);
    this.root.appendChild(cluster);
    this.touchEls.push(cluster);

    // Hotbar
    this.hotbar = h('div', { class: 'hotbar' });
    this.root.appendChild(this.hotbar);
    this.palette = h('div', { class: 'palette hidden' });
    this.root.appendChild(this.palette);
    this.blockName = h('div', { class: 'block-name passive' });
    this.root.appendChild(this.blockName);
    this.fps = h('div', { class: 'fps passive hidden' });
    this.root.appendChild(this.fps);
    this.hint = h('div', { class: 'desktop-hint passive hidden' }, 'Oynamak için ekrana tıkla');
    this.root.appendChild(this.hint);
  }

  show(v: boolean) { this.root.classList.toggle('hidden', !v); document.body.classList.toggle('hud-on', v); }

  setTouch(touch: boolean) {
    for (const el of this.touchEls) el.classList.toggle('hidden', !touch);
  }

  setHotbar(ids: number[], selected: number) {
    if (this.slots.length !== ids.length + 1) {
      clear(this.hotbar);
      this.slots = ids.map((_, i) => {
        const s = h('div', { class: 'slot' }, h('img', { alt: '' }), h('span', { class: 'num' }, String(i + 1)));
        tapButton(s, () => this.cb.slot(i));
        this.hotbar.appendChild(s);
        return s;
      });
      const p = h('div', { class: 'slot panel-btn', 'aria-label': 'Bloklar' }, '▦');
      tapButton(p, this.cb.panel);
      this.hotbar.appendChild(p);
      this.slots.push(p);
    }
    ids.forEach((id, i) => {
      const img = this.slots[i].querySelector('img')!;
      const src = blockIcon(id, 64);
      if (img.getAttribute('src') !== src) img.setAttribute('src', src);
      this.slots[i].classList.toggle('sel', i === selected);
    });
  }

  flashBlockName(text: string) {
    this.blockName.textContent = text;
    this.blockName.style.opacity = '1';
    clearTimeout(this.nameTimer);
    this.nameTimer = window.setTimeout(() => (this.blockName.style.opacity = '0'), 1400);
  }

  setDig(p: number | null) {
    if (p === null) { this.ring.style.display = 'none'; return; }
    this.ring.style.display = '';
    this.ringFg.setAttribute('stroke-dashoffset', String(163.4 * (1 - Math.min(1, p))));
  }

  setFlying(f: boolean) {
    this.flyBtn.classList.toggle('on', f);
    this.downBtn.classList.toggle('hidden', !f);
  }

  setUndo(canUndo: boolean, canRedo: boolean) {
    this.undoBtn.style.opacity = canUndo ? '1' : '0.45';
    this.redoBtn.style.opacity = canRedo ? '1' : '0.45';
  }

  setPaint(active: boolean, color: number) {
    this.paintBtn.classList.toggle('on', active);
    this.palette.classList.toggle('hidden', !active);
    if (active) {
      clear(this.palette);
      PAINT_PALETTE.forEach((c, i) => {
        const sw = h('div', { class: 'swatch' + (i === 0 ? ' none' : '') + (i === color ? ' sel' : ''), style: c ? `background:${c}` : '', title: PAINT_NAMES[i] });
        tapButton(sw, () => this.cb.paintColor(i));
        this.palette.appendChild(sw);
      });
    }
  }

  setMirror(enabled: boolean, axis: 'x' | 'z') {
    this.mirrorBtn.classList.toggle('on', enabled);
    this.mirrorChip.classList.toggle('hidden', !enabled);
    if (enabled) {
      clear(this.mirrorChip);
      const b = h('button', { class: 'btn small yellow' }, axis === 'x' ? '↔ Sol-Sağ' : '↕ Ön-Arka');
      tapButton(b, this.cb.mirrorAxis);
      this.mirrorChip.append('🪞 Ayna açık', b);
    }
  }

  toggleSizeMenu(force?: boolean) {
    this.sizeMenuEl.classList.toggle('hidden', force === undefined ? undefined : !force);
  }

  setSize(mode: SizeMode) {
    this.sizeBtn.classList.toggle('on', mode !== 'normal');
    this.sizeMenuEl.querySelectorAll('button').forEach((b) => b.classList.toggle('yellow', b.getAttribute('data-size') === mode));
  }

  setFps(text: string | null) {
    this.fps.classList.toggle('hidden', text === null);
    if (text !== null) this.fps.textContent = text;
  }

  setDesktopHint(v: boolean) {
    this.hint.classList.toggle('hidden', !v);
  }

  blockLabel(id: number) {
    return blockDef(id).name;
  }
}
