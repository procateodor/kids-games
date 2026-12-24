import { TAU, starPath } from './canvas';

/** The flags of a long run, one after another; none in the gold of what is gathered nor the red of a warning. */
const CLOTHS = ['#1c8ad6', '#9a5be0', '#e0569b', '#0f9f8f', '#4d63d8'] as const;
const DARK = '#3d3a4a';
const HOP_MS = 460;

/**
 * How far an endless run has come, told by the place: every so many metres (or pieces, for a snake) a flag goes by with
 * the number beside it, and the friend gives a small hop. A long run had nothing new to see after its first minute or
 * two. It is a picture only: no points, no rule and no pace hang on it, so records still compare, and the place itself
 * stays as it is (D-205). The flags differ in colour and in what is on them, so neither rests on the other.
 */
export class Milestones {
  private on = false;
  private next = 1;
  private hopAt = -Infinity;
  private label = '';
  private labelled = 0;

  constructor(readonly every: number) {}

  /** A new run; `on`: an endless one. */
  begin(on: boolean): void { this.on = on; this.next = 1; this.hopAt = -Infinity; }

  /** The run is `at` so far along: true at the step that passes a mark, once for each. */
  pass(at: number, now: number): boolean {
    if (!this.on || at < this.next * this.every) return false;
    this.next = Math.floor(at / this.every) + 1;
    this.hopAt = now;
    return true;
  }

  /** The mark between two places along the way (1 the first, 2 the second …), or 0. */
  seen(from: number, to: number): number {
    const n = this.on ? Math.floor(to / this.every) : 0;
    return n > 0 && n * this.every >= from ? n : 0;
  }

  /** How much bigger the friend is drawn just now: a hop, seen from above or from the side. */
  hop(now: number, still: boolean): number {
    const t = (now - this.hopAt) / HOP_MS;
    return still || !(t > 0 && t < 1) ? 1 : 1 + 0.13 * Math.sin(t * Math.PI);
  }

  /** The number of mark `n`, its middle at (x, y), as if painted there. */
  write(ctx: CanvasRenderingContext2D, n: number, x: number, y: number, size: number, font: string, color: string, alpha: number): void {
    if (n !== this.labelled) { this.labelled = n; this.label = String(n * this.every); }
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.font = `900 ${Math.round(size)}px ${font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.label, x, y);
    ctx.restore();
  }
}

/** The colour of mark `n`. */
export const clothOf = (n: number): string => CLOTHS[(n - 1) % CLOTHS.length]!;

/** Mark `n`'s flag, its foot at (x, y) and `size` tall, the cloth to the right, or to the left with `side` -1. */
export function drawFlag(ctx: CanvasRenderingContext2D, n: number, x: number, y: number, size: number, now: number, still: boolean, side: 1 | -1 = 1): void {
  const w = size * 0.62;
  const h = size * 0.42;
  const wave = still ? 0 : Math.sin(now / 260 + n) * size * 0.035;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(side, 1);
  ctx.fillStyle = DARK;
  ctx.beginPath(); ctx.roundRect(-size * 0.035, -size, size * 0.07, size, size * 0.035); ctx.fill();
  ctx.translate(size * 0.035, -size * 0.96);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(w * 0.5, wave * 2, w, wave);
  ctx.lineTo(w * 0.82, h / 2 + wave); ctx.lineTo(w, h + wave);
  ctx.quadraticCurveTo(w * 0.5, h + wave * 2, 0, h);
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(1.5, size * 0.05);
  ctx.strokeStyle = '#fff'; ctx.stroke();
  ctx.fillStyle = clothOf(n); ctx.fill();
  // what is on it: stripes, dots, a star, or nothing
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  const kind = n % 4;
  const mid = h / 2 + wave;
  if (kind === 1) { ctx.rect(w * 0.18, h * 0.08 + wave, w * 0.13, h * 0.84); ctx.rect(w * 0.46, h * 0.08 + wave, w * 0.13, h * 0.84); }
  else if (kind === 2) for (let i = 0; i < 3; i++) { const r = h * 0.13; const px = w * (0.2 + 0.2 * i); const py = mid + (i === 1 ? -h : h) * 0.2; ctx.moveTo(px + r, py); ctx.arc(px, py, r, 0, TAU); }
  else if (kind === 3) starPath(ctx, w * 0.4, mid, h * 0.36);
  ctx.fill();
  ctx.restore();
}
