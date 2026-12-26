import type { Ghost } from '@/games/kit/duel';

/*
 * How one child's play is seen in the other's half: a soft shape of one colour with a thin line round it, about a third
 * as strong as the things that matter, and the same everywhere. A game says where and what; this file says how.
 */

/** How strong the shape is, and the line round it, which tells it apart where colours do not (a colour-blind eye, a busy ground). */
export const FACE = 0.24;
export const EDGE = 0.5;
const LINE = 1.75;
/** It comes and goes this softly. */
const FADE_MS = 350;

export interface Ink { face: string; edge: string }

/** Two small pictures the figures are made in, shared by both halves: each is finished before the next begins. */
let pads: [CanvasRenderingContext2D, CanvasRenderingContext2D] | null | undefined;
function padsOf(size: number): [CanvasRenderingContext2D, CanvasRenderingContext2D] | null {
  if (pads === undefined) {
    const make = () => document.createElement('canvas').getContext('2d');
    const [a, b] = [make(), make()];
    pads = a && b ? [a, b] : null;
  }
  for (const pad of pads ?? []) if (pad.canvas.width < size) pad.canvas.width = pad.canvas.height = size;
  return pads;
}
/** The pictures are let go with the match. */
export const dropPads = (): void => { pads = undefined; };

/** The four ways the line round a figure is drawn from it. */
const ROUND = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]] as const;

/** What a game draws the other child's play with, from what the other half tells of it. */
export class Shade implements Ghost {
  now: number[] = [];
  was: number[] = [];
  share = 1;
  /** Shown or not (the switch, a go that is over), and how far it has come or gone. */
  private strength = 0;
  private last = 0;

  constructor(private readonly ink: Ink, private readonly still: () => boolean) {}

  /** The next numbers, after a step; `fresh`: of a new go, whose first place is not on the way from the last one's. */
  tell(write: (into: number[]) => void, fresh: boolean): void {
    const next = this.was;
    this.was = this.now;
    next.length = 0;
    write(next);
    this.now = next;
    if (fresh || !this.was.length) this.was = next.slice();
  }

  /** For this frame, at `t` ms: itself, or null while there is nothing to see. */
  frame(shown: boolean, t: number): this | null {
    const gone = Math.min(100, t - this.last);
    this.last = t;
    const by = this.still() ? 1 : gone / FADE_MS;
    this.strength = Math.max(0, Math.min(1, this.strength + (shown && this.now.length ? by : -by)));
    return this.strength > 0 ? this : null;
  }

  at(i: number): number {
    const from = this.was[i] ?? this.now[i] ?? 0;
    return from + ((this.now[i] ?? from) - from) * this.share;
  }

  shape(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.globalAlpha = this.strength * FACE;
    ctx.fillStyle = this.ink.face;
    ctx.fill();
    ctx.globalAlpha = this.strength * EDGE;
    ctx.strokeStyle = this.ink.edge;
    ctx.lineWidth = LINE;
    ctx.stroke();
    ctx.restore();
  }

  band(ctx: CanvasRenderingContext2D, wide: number): void {
    ctx.save();
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.globalAlpha = this.strength * FACE;
    ctx.strokeStyle = this.ink.face;
    ctx.lineWidth = wide;
    ctx.stroke();
    ctx.globalAlpha = this.strength * EDGE;
    ctx.strokeStyle = this.ink.edge;
    ctx.lineWidth = Math.max(2, wide * 0.14);
    ctx.setLineDash([0.01, wide * 0.55]);
    ctx.stroke();
    ctx.restore();
  }

  figure(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, paint: (ctx: CanvasRenderingContext2D) => void): void {
    const dpr = Math.min(2, ctx.getTransform().a || 1);
    const half = Math.ceil((r + LINE * 2) * dpr);
    const size = half * 2;
    const two = padsOf(size);
    if (!two) return;
    const [a, b] = two;
    for (const pad of two) { pad.setTransform(1, 0, 0, 1, 0, 0); pad.globalCompositeOperation = 'source-over'; pad.globalAlpha = 1; pad.clearRect(0, 0, size, size); }
    // the figure as it is, then all of one colour
    a.save();
    a.setTransform(dpr, 0, 0, dpr, half, half);
    paint(a);
    a.restore();
    const tint = (pad: CanvasRenderingContext2D, ink: string) => { pad.globalCompositeOperation = 'source-in'; pad.fillStyle = ink; pad.fillRect(0, 0, size, size); };
    // the line round it: itself, moved a little every way, less itself
    for (const [dx, dy] of ROUND) b.drawImage(a.canvas, 0, 0, size, size, dx * LINE * dpr, dy * LINE * dpr, size, size);
    tint(b, this.ink.edge);
    b.globalCompositeOperation = 'destination-out';
    b.drawImage(a.canvas, 0, 0, size, size, 0, 0, size, size);
    tint(a, this.ink.face);
    ctx.save();
    ctx.globalAlpha = this.strength * FACE;
    ctx.drawImage(a.canvas, 0, 0, size, size, x - half / dpr, y - half / dpr, size / dpr, size / dpr);
    ctx.globalAlpha = this.strength * EDGE;
    ctx.drawImage(b.canvas, 0, 0, size, size, x - half / dpr, y - half / dpr, size / dpr, size / dpr);
    ctx.restore();
  }

  mark(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(9, 0); ctx.lineTo(-5, -9); ctx.quadraticCurveTo(-1, 0, -5, 9); ctx.closePath();
    this.shape(ctx);
    ctx.restore();
  }
}
