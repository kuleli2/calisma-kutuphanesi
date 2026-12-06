/** "KüpKüp" logo drawn from little cubes. */
const GLYPHS: Record<string, string[]> = {
  K: ['X...X', 'X..X.', 'X.X..', 'XX...', 'X.X..', 'X..X.', 'X...X', '.....', '.....'],
  ü: ['.X.X.', '.....', 'X...X', 'X...X', 'X...X', 'X..XX', '.XX.X', '.....', '.....'],
  p: ['.....', '.....', 'XXXX.', 'X...X', 'X...X', 'X...X', 'XXXX.', 'X....', 'X....'],
};
const COLORS = ['#ff5a5f', '#ffc83d', '#4cd07d', '#3fa7ff', '#b06cff', '#ff8a3d'];

function shade(hex: string, f: number): string {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.round(((n >> 16) & 255) * f));
  const g = Math.min(255, Math.round(((n >> 8) & 255) * f));
  const b = Math.min(255, Math.round((n & 255) * f));
  return `rgb(${r},${g},${b})`;
}

export function drawLogo(cube = 12): HTMLCanvasElement {
  const text = 'KüpKüp';
  const cols = text.length * 6 - 1, rows = 9;
  const depth = Math.round(cube * 0.45);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const c = document.createElement('canvas');
  const W = cols * cube + depth + 4, H = rows * cube + depth + 4;
  c.width = W * dpr; c.height = H * dpr;
  c.style.width = W + 'px';
  c.style.height = H + 'px';
  c.className = 'logo';
  const ctx = c.getContext('2d')!;
  ctx.scale(dpr, dpr);
  // draw back-to-front: bottom rows first so tops overlap correctly
  const cubes: [number, number, string][] = [];
  [...text].forEach((ch, li) => {
    const g = GLYPHS[ch];
    for (let r = 0; r < rows; r++) for (let k = 0; k < 5; k++) if (g[r][k] === 'X') cubes.push([li * 6 + k, r, COLORS[li % COLORS.length]]);
  });
  cubes.sort((a, b) => b[1] - a[1] || a[0] - b[0]);
  for (const [x, y, col] of cubes) {
    const px = x * cube + 2, py = y * cube + depth + 2;
    // right side
    ctx.fillStyle = shade(col, 0.62);
    ctx.beginPath();
    ctx.moveTo(px + cube, py); ctx.lineTo(px + cube + depth, py - depth); ctx.lineTo(px + cube + depth, py + cube - depth); ctx.lineTo(px + cube, py + cube);
    ctx.fill();
    // top
    ctx.fillStyle = shade(col, 1.3);
    ctx.beginPath();
    ctx.moveTo(px, py); ctx.lineTo(px + depth, py - depth); ctx.lineTo(px + cube + depth, py - depth); ctx.lineTo(px + cube, py);
    ctx.fill();
    // front
    ctx.fillStyle = col;
    ctx.fillRect(px, py, cube, cube);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(px + 2, py + 2, cube * 0.3, cube * 0.3);
  }
  return c;
}
