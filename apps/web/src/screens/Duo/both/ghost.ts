import type { Ghost } from '@/games/kit/duel';
import { onBack } from '@/games/kit/run';

/*
 * How one child's play is seen in the other's half: a soft shape of one colour with a thin line round it, about a third
 * as strong as the things that matter, and the same everywhere. A game says where and what; this file says how.
 */

/** How strong the shape is, and the line round it, which tells it apart where colours do not (a colour-blind eye, a busy ground). */
export const FACE = { light: 0.26, dark: 0.34 } as const;
export const EDGE = 0.5;
/** An orange figure on a sunlit path is nearly the path's own colour: it needs more of both to be found at a glance. */
export const WARM = { face: 0.38, edge: 0.65 } as const;
/** The line round a white figure, in the child's own colour (orange this faint on a night sky is brown, and a brown cloud with a face is no cloud). */
export const WHITE_EDGE = 0.85;
/** Of a figure that nothing can hit for a moment. */
const PALE = 0.45;
const LINE = 1.75;
/** It comes and goes this softly. */
const FADE_MS = 350;

export interface Ink { face: string; edge: string; dark: boolean; /** The orange one's. */ warm?: boolean }
/** One of the two colours, for the ground of this theme: the boards of high contrast are black, though its page is the light one (a dark blue line on them was not there at all). */
export function inkOf(name: 'blue' | 'orange', root: HTMLElement = document.documentElement): Ink {
  const css = getComputedStyle(root);
  const dark = root.classList.contains('dark') || root.dataset.theme === 'contrast';
  return { face: css.getPropertyValue(`--color-${name}-500`).trim(), edge: css.getPropertyValue(`--color-${name}-${dark ? 300 : 700}`).trim(), dark };
}

/** So many pictures of figures are kept: a stride, a jump and a slide of each of the two. With fewer than the two need, each is painted again and again. */
const KEPT = 60;
/** The figures as they are drawn faintly, each made once for a pose, a size and a colour: tinting and outlining one anew in every frame cost more than the whole other game. */
const pictures = new Map<string, HTMLCanvasElement>();
/** The pictures are let go with the match. */
export const dropPictures = (): void => { pictures.clear(); sheets = []; };
/** After the app was away they are painted anew, as every board's own are (kit/run.ts): Safari may have taken their memory, and the other child was then nowhere for the rest of the match. */
export const dropWhenBack = (): (() => void) => onBack(dropPictures);
const paper = (size: number, old?: CanvasRenderingContext2D | null): CanvasRenderingContext2D | null => { const c = old?.canvas ?? document.createElement('canvas'); c.width = c.height = size; return old ?? c.getContext('2d'); };
/** Two sheets to work on, the same for every picture (a sheet given a size is blank again). */
let sheets: (CanvasRenderingContext2D | null)[] = [];

/** The ways the line round a figure is drawn from it. */
const ROUND = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]] as const;

/** What a game draws the other child's play with, from what the other half tells of it. */
export class Shade implements Ghost {
  now: number[] = [];
  was: number[] = [];
  share = 1;
  /** Shown or not (the switch, a go that is over), and how far it has come or gone. */
  private strength = 0;
  private last = 0;
  private pale = false;
  private readonly face: number;

  constructor(private readonly ink: Ink, private readonly still: () => boolean) { this.face = ink.dark ? FACE.dark : FACE.light; }

  /** The next numbers, after a step; `fresh`: of a new go, whose first place is not on the way from the last one's. */
  tell(write: (into: number[]) => void, fresh: boolean, safe = false): void {
    this.pale = safe;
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
    const goal = !shown || !this.now.length ? 0 : this.pale ? PALE : 1;
    this.strength = goal > this.strength ? Math.min(goal, this.strength + by) : Math.max(goal, this.strength - by);
    return this.strength > 0 ? this : null;
  }

  at(i: number): number {
    const from = this.was[i] ?? this.now[i] ?? 0;
    return from + ((this.now[i] ?? from) - from) * this.share;
  }

  shape(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.globalAlpha = this.strength * this.face;
    ctx.fillStyle = this.ink.face;
    ctx.fill();
    ctx.globalAlpha = this.strength * EDGE;
    ctx.strokeStyle = this.ink.edge;
    ctx.lineWidth = LINE;
    ctx.stroke();
    ctx.restore();
  }

  band(ctx: CanvasRenderingContext2D, wide: number, share = 1): void {
    ctx.save();
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.globalAlpha = this.strength * this.face * share;
    ctx.strokeStyle = this.ink.face;
    ctx.lineWidth = wide;
    ctx.stroke();
    ctx.globalAlpha = this.strength * EDGE * share;
    ctx.strokeStyle = this.ink.edge;
    ctx.lineWidth = Math.max(2, wide * 0.14);
    ctx.setLineDash([0.01, wide * 0.55]);
    ctx.stroke();
    ctx.restore();
  }

  figure(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, look: string, paint: (ctx: CanvasRenderingContext2D) => void, size = 1, pale = 0): void {
    const dpr = Math.min(2, ctx.getTransform().a || 1);
    const half = Math.ceil((r + LINE * 2) * dpr);
    const key = `${this.ink.face} ${half} ${look}${pale ? ` pale ${pale}` : ''}`;
    let picture = pictures.get(key);
    if (picture) pictures.delete(key);
    else picture = this.picture(half, dpr, paint, pale);
    if (!picture) return;
    // (the one used longest ago goes first)
    pictures.set(key, picture);
    if (pictures.size > KEPT) pictures.delete(pictures.keys().next().value!);
    ctx.save();
    ctx.globalAlpha = this.strength;
    const reach = (half / dpr) * size;
    ctx.drawImage(picture, x - reach, y - reach, reach * 2, reach * 2);
    ctx.restore();
  }

  private picture(half: number, dpr: number, paint: (ctx: CanvasRenderingContext2D) => void, pale: number): HTMLCanvasElement | undefined {
    const size = half * 2;
    sheets = [paper(size, sheets[0]), paper(size, sheets[1])];
    const [[a, b], both] = [sheets, paper(size)];
    if (!a || !b || !both) return undefined;
    // the figure as it is, then all of one colour
    a.save();
    a.setTransform(dpr, 0, 0, dpr, half, half);
    paint(a);
    a.restore();
    const tint = (on: CanvasRenderingContext2D, ink: string) => { on.globalCompositeOperation = 'source-in'; on.fillStyle = ink; on.fillRect(0, 0, size, size); };
    // the line round it: itself, moved a little every way, less itself
    for (const [dx, dy] of ROUND) b.drawImage(a.canvas, dx * LINE * dpr, dy * LINE * dpr);
    tint(b, pale ? this.ink.face : this.ink.edge);
    b.globalCompositeOperation = 'destination-out';
    b.drawImage(a.canvas, 0, 0);
    tint(a, pale ? '#fff' : this.ink.face);
    const strong = pale ? { face: pale, edge: WHITE_EDGE } : this.ink.warm && !this.ink.dark ? WARM : { face: this.face, edge: EDGE };
    both.globalAlpha = strong.face;
    both.drawImage(a.canvas, 0, 0);
    both.globalAlpha = strong.edge;
    both.drawImage(b.canvas, 0, 0);
    return both.canvas;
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
