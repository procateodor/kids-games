import type { OwnSign } from '../../kit/token';
import { clamp01, starPath, TAU } from '../../kit/canvas';

type G = CanvasRenderingContext2D;

/** The magic ring's sign: a ring of dots with a star in the middle. */
export const ringSign: OwnSign = (ctx, r) => {
  ctx.beginPath();
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU - Math.PI / 2; const x = Math.cos(a) * r * 0.55; const y = Math.sin(a) * r * 0.55; ctx.moveTo(x + r * 0.1, y); ctx.arc(x, y, r * 0.1, 0, TAU); }
  ctx.fill();
  ctx.beginPath(); starPath(ctx, 0, 0, r * 0.31);
  ctx.fill();
};

/** The line the snake draws under the ring's power: a dot on every cell it has been on, `line` as x, y pairs, brighter towards the head. */
export function drawTrail(ctx: G, line: readonly number[], cell: number, color: string, now: number): void {
  const n = line.length / 2;
  ctx.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const x = line[i * 2]!; const y = line[i * 2 + 1]!;
    const beat = now ? 1 + Math.sin(now / 150 - i * 0.8) * 0.22 : 1;
    ctx.globalAlpha = 0.95;
    ctx.beginPath(); starPath(ctx, x, y, cell * 0.19 * beat, now ? now / 900 + i : 0);
    ctx.fill();
    if (i + 1 >= n) break;
    ctx.globalAlpha = 0.6;
    ctx.beginPath(); ctx.arc((x + line[i * 2 + 2]!) / 2, (y + line[i * 2 + 3]!) / 2, cell * 0.06, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** How long a closed ring glows, ms. */
export const RING_GLOW = 1100;
/** A ring just closed: its cells light up from the middle outwards, a star on each, and fade. `cells` and `line` as x, y pairs. */
export function drawClosed(ctx: G, cells: readonly number[], line: readonly number[], cell: number, color: string, gold: string, age: number, still: boolean): void {
  let cx = 0; let cy = 0;
  const n = cells.length / 2;
  for (let i = 0; i < n; i++) { cx += cells[i * 2]! / n; cy += cells[i * 2 + 1]! / n; }
  const fade = clamp01((RING_GLOW - age) / 450);
  for (let i = 0; i < n; i++) {
    const x = cells[i * 2]!; const y = cells[i * 2 + 1]!;
    const up = still ? 1 : clamp01((age - (Math.hypot(x - cx, y - cy) / cell) * 60) / 240);
    if (!up) continue;
    const s = cell * (0.5 + 0.5 * up);
    ctx.globalAlpha = 0.34 * fade;
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.roundRect(x - s / 2, y - s / 2, s, s, cell * 0.2); ctx.fill();
    ctx.globalAlpha = fade;
    ctx.fillStyle = gold;
    ctx.beginPath(); starPath(ctx, x, y, cell * 0.26 * up, still ? 0 : age / 500);
    ctx.fill();
  }
  ctx.globalAlpha = fade;
  ctx.strokeStyle = color; ctx.lineWidth = cell * 0.13; ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i < line.length; i += 2) if (i) ctx.lineTo(line[i]!, line[i + 1]!); else ctx.moveTo(line[i]!, line[i + 1]!);
  ctx.closePath(); ctx.stroke();
  ctx.globalAlpha = 1;
}
