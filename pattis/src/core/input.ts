// Tek girdi katmanı: canvas üzerindeki pointer olayları + klavye, yalnızca aktif oyuna iletilir.
import { view } from "./scale.js";

type PointerHandler = (e: PointerEvent) => void;
type KeyHandler = (code: string) => void;

let canvasEl: HTMLCanvasElement | null = null;
let pointerH: PointerHandler | null = null;
let keyH: KeyHandler | null = null;

export function initInput(canvas: HTMLCanvasElement): void {
  canvasEl = canvas;
  const route = (e: PointerEvent) => {
    if (e.type === "pointerdown") {
      e.preventDefault();
      try { canvas.setPointerCapture(e.pointerId); } catch { /* yok say */ }
    }
    if (pointerH) pointerH(e);
  };
  for (const t of ["pointerdown", "pointermove", "pointerup", "pointercancel"]) {
    canvas.addEventListener(t, route as EventListener, { passive: false });
  }
  window.addEventListener("keydown", (e) => {
    if (!keyH) return;
    if (e.code === "Space" || e.code === "ArrowUp") e.preventDefault();
    keyH(e.code);
  });
  document.addEventListener("contextmenu", (e) => e.preventDefault());
}

export function setHandlers(p: PointerHandler | null, k: KeyHandler | null): void {
  pointerH = p; keyH = k;
}

export function toWorld(e: PointerEvent, k = 1): { x: number; y: number } {
  const r = canvasEl ? canvasEl.getBoundingClientRect() : { left: 0, top: 0 };
  return { x: (e.clientX - r.left) / view.scale / k, y: (e.clientY - r.top) / view.scale / k };
}
