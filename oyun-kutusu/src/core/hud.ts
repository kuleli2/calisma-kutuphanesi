// Ortak çizim yardımcıları ve HUD parçaları (iki oyun aynı görsel dili kullanır).

export const PALET = {
  bg: "#0d0f15", panel: "#1b2030", text: "#ffffff", soft: "#a9b1c7",
  gold: "#ffcf6e", orange: "#ffb347", green: "#7cf29a", red: "#ff4b3a", blue: "#1d3f80",
  skin: "#f1c27d",
};

export function rrect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function font(ctx: CanvasRenderingContext2D, size: number, weight = "700"): void {
  ctx.font = `${weight} ${size}px system-ui, -apple-system, sans-serif`;
}

export function fitText(ctx: CanvasRenderingContext2D, text: string, maxW: number, size: number, weight = "800"): void {
  let s = size;
  font(ctx, s, weight);
  while (s > 9 && ctx.measureText(text).width > maxW) { s -= 1; font(ctx, s, weight); }
}

/** Sol üst skor bloğu: büyük skor + küçük alt satır. */
export function drawScore(ctx: CanvasRenderingContext2D, x: number, y: number, score: number, sub: string, size = 26): void {
  ctx.textBaseline = "top"; ctx.textAlign = "left";
  font(ctx, size, "900");
  ctx.fillStyle = "rgba(0,0,0,0.5)";
  ctx.fillText(String(score), x + 2, y + 2);
  ctx.fillStyle = PALET.text;
  ctx.fillText(String(score), x, y);
  font(ctx, Math.round(size / 2), "700");
  ctx.fillStyle = PALET.soft;
  ctx.fillText(sub, x, y + size + 4);
}

/** Yuvarlatılmış ilerleme çubuğu (0..1). */
export function drawBar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, v: number, color: string): void {
  ctx.fillStyle = "rgba(255,255,255,0.15)";
  rrect(ctx, x, y, w, h, h / 2); ctx.fill();
  ctx.fillStyle = color;
  rrect(ctx, x, y, Math.max(h, w * Math.max(0, Math.min(1, v))), h, h / 2); ctx.fill();
}

export function dangerColor(v: number): string {
  return v > 0.7 ? PALET.red : v > 0.45 ? PALET.orange : PALET.green;
}
