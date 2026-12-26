import type { OwnSign } from '../../kit/token';
import type { Palette } from './palette';

type G = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

/** The balloons' sign: one balloon, its knot and its string. */
export const balloonSign: OwnSign = (ctx, r) => {
  ctx.beginPath(); ctx.ellipse(0, -r * 0.2, r * 0.36, r * 0.44, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-r * 0.12, r * 0.36); ctx.lineTo(r * 0.12, r * 0.36); ctx.lineTo(0, r * 0.2); ctx.closePath(); ctx.fill();
  ctx.lineWidth = r * 0.11;
  ctx.beginPath(); ctx.moveTo(0, r * 0.34); ctx.quadraticCurveTo(r * 0.18, r * 0.48, 0, r * 0.64); ctx.stroke();
};

/** The last two of the three burst before the end: this long before it (ms). */
const BURST = [0, 1400, 2400] as const;

/**
 * The balloons over the car, tied to its body at (0, 0), `u` a cell; `left` (ms) says how many are still there, `sway`
 * leans them back as it goes, `open` (0 to 1) blows them up.
 */
export function drawBalloons(ctx: G, pal: Palette, u: number, left: number, sway: number, open: number, t: number): void {
  const at = [[0, -2.15], [-0.62, -1.75], [0.62, -1.75]] as const;
  const colors = [[pal.power.balloon, pal.flag], [pal.boost, pal.goldShade], [pal.power.shield, pal.power.shield]] as const;
  ctx.lineCap = 'round';
  for (let i = 2; i >= 0; i--) {
    if (left < BURST[i]!) continue;
    const [x, y] = at[i]!;
    const bx = (x + sway * (i ? 1 : 1.25) + Math.sin(t * 1.7 + i * 2) * 0.05) * u * open;
    const by = (y + Math.cos(t * 1.3 + i) * 0.04) * u * (0.5 + 0.5 * open);
    const r = u * 0.5 * open;
    ctx.strokeStyle = pal.pole;
    ctx.lineWidth = Math.max(1.5, u * 0.035);
    ctx.beginPath(); ctx.moveTo((i === 1 ? -0.35 : i ? 0.35 : 0) * u, 0); ctx.quadraticCurveTo(bx * 0.6, by * 0.4, bx, by + r * 1.15); ctx.stroke();
    ctx.fillStyle = colors[i]![0];
    ctx.beginPath(); ctx.ellipse(bx, by, r, r * 1.18, sway * 0.4, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(bx - r * 0.2, by + r * 1.38); ctx.lineTo(bx + r * 0.2, by + r * 1.38); ctx.lineTo(bx, by + r * 1.08); ctx.closePath(); ctx.fill();
    ctx.fillStyle = pal.white;
    ctx.globalAlpha *= 0.55;
    ctx.beginPath(); ctx.ellipse(bx - r * 0.38, by - r * 0.48, r * 0.17, r * 0.3, 0.6, 0, TAU); ctx.fill();
    ctx.globalAlpha /= 0.55;
  }
}

/**
 * The rainbow the road runs over, from `x0` to `x1` (cells): its bands one under the other from the wheels down, a
 * cloud at each foot, and a glitter that wanders along it. `sx` and `top` give where a place on the land is on screen.
 */
export function drawRainbow(ctx: G, pal: Palette, x0: number, x1: number, sx: (x: number) => number, top: (x: number) => number, u: number, now: number): void {
  const bands = pal.rainbow;
  const w = u * 0.17;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'butt';
  ctx.lineWidth = w * 1.12;
  for (let b = bands.length - 1; b >= 0; b--) {
    ctx.strokeStyle = bands[b]!;
    ctx.beginPath();
    for (let x = x0; x <= x1 + 0.01; x += 0.4) { const y = top(x) + w * (b + 0.5); if (x === x0) ctx.moveTo(sx(x), y); else ctx.lineTo(sx(x), y); }
    ctx.stroke();
  }
  ctx.fillStyle = pal.white;
  ctx.beginPath();
  for (let i = 0; i < 7; i++) {
    const t = now ? (now / 9000 + i / 7) % 1 : (i + 0.5) / 7;
    const x = sx(x0 + (x1 - x0) * t); const y = top(x0 + (x1 - x0) * t) + w * (1 + (i * 2.3) % 4);
    const r = u * 0.09 * (now ? Math.abs(Math.sin(now / 300 + i * 1.9)) : 0.8);
    ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r); ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r);
  }
  ctx.fill();
  for (const x of [x0, x1]) {
    const cx = sx(x); const cy = top(x) + u * 0.55;
    ctx.fillStyle = pal.cloud;
    ctx.beginPath();
    for (const [dx, dy, r] of [[-0.75, 0.1, 0.42], [-0.25, -0.12, 0.55], [0.35, -0.05, 0.5], [0.85, 0.14, 0.36]] as const) { ctx.moveTo(cx + (dx + r) * u, cy + dy * u); ctx.arc(cx + dx * u, cy + dy * u, r * u, 0, TAU); }
    ctx.fill();
  }
}
