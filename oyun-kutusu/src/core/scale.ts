// Canvas ölçekleme: dikey yerleşim her cihazda BASE_H = 540 mantıksal birim,
// geniş ekranlarda yatay alan (worldW) artar. DPR en fazla 2 (pil).

export const BASE_H = 540;

export interface View {
  cssW: number; cssH: number; dpr: number;
  scale: number;            // CSS piksel / mantıksal birim
  worldW: number; worldH: number;
  safe: { top: number; right: number; bottom: number; left: number }; // mantıksal birim
}

export const view: View = {
  cssW: 1, cssH: 1, dpr: 1, scale: 1, worldW: 960, worldH: BASE_H,
  safe: { top: 0, right: 0, bottom: 0, left: 0 },
};

let canvasEl: HTMLCanvasElement | null = null;
let onChange: (() => void) | null = null;
let pending = 0;

function cssVar(name: string): number {
  const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));
  return isFinite(v) ? v : 0;
}

export function measure(): void {
  if (!canvasEl) return;
  const w = Math.max(1, window.innerWidth), h = Math.max(1, window.innerHeight);
  view.cssW = w; view.cssH = h;
  view.dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvasEl.width = Math.round(w * view.dpr);
  canvasEl.height = Math.round(h * view.dpr);
  view.scale = h / BASE_H;
  view.worldW = w / view.scale;
  view.worldH = BASE_H;
  view.safe.top = cssVar("--sat") / view.scale;
  view.safe.right = cssVar("--sar") / view.scale;
  view.safe.bottom = cssVar("--sab") / view.scale;
  view.safe.left = cssVar("--sal") / view.scale;
}

function schedule(): void {
  if (pending) return;
  pending = requestAnimationFrame(() => { pending = 0; measure(); if (onChange) onChange(); });
}

export function initScale(canvas: HTMLCanvasElement, changed: () => void): void {
  canvasEl = canvas;
  onChange = changed;
  window.addEventListener("resize", schedule);
  if (window.visualViewport) window.visualViewport.addEventListener("resize", schedule);
  window.addEventListener("orientationchange", () => setTimeout(schedule, 250));
  measure();
}

/** Mantıksal birimle çizim için dönüşüm. k: oyunun kendi ek ölçeği. */
export function applyWorld(ctx: CanvasRenderingContext2D, k = 1, ox = 0, oy = 0): void {
  const s = view.dpr * view.scale * k;
  ctx.setTransform(s, 0, 0, s, ox * view.dpr, oy * view.dpr);
}

/** Ekran boyutunda offscreen canvas (statik arka planlar bir kez çizilir). */
export function makeLayer(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const c = document.createElement("canvas");
  c.width = Math.round(view.cssW * view.dpr);
  c.height = Math.round(view.cssH * view.dpr);
  return { canvas: c, ctx: c.getContext("2d") as CanvasRenderingContext2D };
}
