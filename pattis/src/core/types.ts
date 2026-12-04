import type { View } from "./scale.js";

/** Oyun bitince kabuğa bildirilen sonuç. */
export interface GameResult {
  score: number;
  title: string;          // ör. "Paris seni yakaladı!"
  detail?: string;        // ör. "Son geçilen durak: Ulus"
  next?: { label: string; params: Record<string, number> }; // ör. "Sonraki Seviye"
}

export interface GameContext {
  ctx: CanvasRenderingContext2D;
  view: View;
  params: Record<string, number>;
  /** Pointer olayını dünya koordinatına çevirir (k: oyunun ek iç ölçeği). */
  toWorld(e: PointerEvent, k?: number): { x: number; y: number };
  gameOver(result: GameResult): void;
}

export interface MiniGame {
  id: string;
  title: string;
  subtitle: string;        // menü kartında tek satır
  bestKey: string;
  start(ctx: GameContext): void;
  update(dt: number): void;
  render(): void;
  onPointer(e: PointerEvent): void;
  destroy(): void;
  // İsteğe bağlı eklentiler
  onKey?(code: string): void;
  onResize?(): void;
  drawPreview?(ctx: CanvasRenderingContext2D, w: number, h: number): void;
}
