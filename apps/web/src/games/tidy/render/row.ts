import { TAU, clamp01, easeInOut, lerp } from '../../kit/canvas';
import type { Bin, GameState, RoundDef } from '../engine/types';

/**
 * The full containers of a level, put away at the back of the pantry (D-192): when a round is done its containers go up
 * one after another and stand there, small, until the level ends, with all that is in them; pale places wait for those
 * to come. Each is painted once, small, and copied after that.
 */

/** A container that was filled, as its round had it: nothing of it changes any more. */
export interface Kept {
  bin: Bin;
  /** Which of its round's containers it was. */
  at: number;
  sized: boolean;
  base: GameState['base'];
  /** When it leaves the table, and when it came to stand here (0: it is not here yet). */
  t0: number;
  stood: number;
}

/** After the last thing of a round is let go its containers wait for it to land; then they leave one by one, each on its way for so long (ms). */
export const WAIT_MS = 340;
export const NEXT_MS = 60;
export const FLY_MS = 380;
/** A container gives a little as it lands, for so long; at the end of the level all hop, one after another. */
const LAND_MS = 220;
const HOP_MS = 320;

/** How many containers of a level are put away: all but those whose things come out again for another rule. */
export function placesOf(rounds: readonly RoundDef[]): number {
  let first = rounds[0]!;
  let n = 0;
  rounds.forEach((d, i) => {
    if (!d.same) first = d;
    if (rounds[i + 1]?.same) return;
    n += d.same ? first.vary?.[d.by[0]!] ?? first.bins : d.bins;
  });
  return n;
}

export class Row {
  readonly kept: Kept[] = [];
  /** The layout: the left edge, the board they stand on, the room of each and how high they may be. */
  x = 0;
  y = 0;
  gap = 30;
  h = 40;
  places = 1;
  private readonly picture = document.createElement('canvas');
  private key = '';
  private painted = 0;

  clear(): void { this.kept.length = 0; this.forget(); }
  /** All are painted anew (another theme, another look). */
  forget(): void { this.key = ''; }

  /** Lays `places` containers out between `x0` and `x1` on a board at `y`, `tall` pixels high at most. */
  lay(places: number, x0: number, x1: number, y: number, tall: number): void {
    this.places = Math.max(1, places, this.kept.length);
    this.gap = Math.min((x1 - x0) / this.places, tall * 0.95);
    this.h = Math.min(tall, this.gap * 1.24);
    this.x = x0;
    this.y = y;
  }

  /** The round is done and its containers go up; with `still` they are here once the next round's signs are. */
  take(s: GameState, now: number, still: boolean): void {
    s.bins.forEach((bin, at) => this.kept.push({ bin, at, sized: s.sized, base: s.base, t0: still ? Infinity : now + WAIT_MS + at * NEXT_MS, stood: 0 }));
    this.places = Math.max(this.places, this.kept.length);
  }
  /** The next round's containers are there: whatever is still on its way has come. */
  settle(now: number): void { for (const k of this.kept) if (!k.stood) { k.t0 = -1e9; k.stood = now - LAND_MS; } }

  /**
   * The one that container `at` of the round just done has become, once it has left the table; else null. It stays gone
   * from the table while the others are on their way, though it stands on the shelf already.
   */
  leaving(at: number, now: number): Kept | null {
    if (!this.busy()) return null;
    for (let n = this.kept.length - 1; n >= 0; n--) {
      const k = this.kept[n]!;
      if (k.at === at) return now >= k.t0 ? k : null;
    }
    return null;
  }
  /** Whether the round's containers are being put away (they are not on the table afterwards). */
  busy(): boolean { return this.kept.length > 0 && !this.kept[this.kept.length - 1]!.stood; }

  /** Where the `n`th stands: the middle of its foot. */
  spot(n: number): { x: number; y: number } { return { x: this.x + (n + 0.5) * this.gap, y: this.y }; }
  /** How large a container of `w` by `h` pixels is drawn here. */
  scale(w: number, h: number): number { return Math.min(this.h / h, (this.gap * 0.94) / w); }

  /** Whether the `n`th has just come to stand (true once): the picture then sparkles. */
  lands(n: number, now: number): boolean {
    const k = this.kept[n]!;
    if (k.stood || now - k.t0 < FLY_MS) return false;
    k.stood = now;
    return true;
  }

  /** The way of the `n`th from its place on the table (x0, y0) to its own here: where it is, and its size against what it was. */
  way(n: number, x0: number, y0: number, small: number, now: number): { x: number; y: number; k: number } {
    const f = clamp01((now - this.kept[n]!.t0) / FLY_MS);
    const e = easeInOut(f);
    return { x: lerp(x0, this.x + (n + 0.5) * this.gap, e), y: lerp(y0, this.y, e) - Math.sin(f * Math.PI) * this.h * 1.1, k: lerp(1, small, e) };
  }

  /** The pale places of those to come, for the still picture behind. */
  pale(ctx: CanvasRenderingContext2D, color: string): void {
    const { gap, h } = this;
    const w = Math.min(gap * 0.7, h * 0.62);
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let n = 0; n < this.places; n++) {
      const { x, y } = this.spot(n);
      ctx.roundRect(x - w / 2, y - h * 0.8, w, h * 0.8, w * 0.22);
      ctx.moveTo(x + w * 0.4, y - h * 0.9);
      ctx.roundRect(x - w * 0.42, y - h * 0.95, w * 0.84, h * 0.1, h * 0.05);
    }
    ctx.fill();
  }

  /** Those that stand here. `paint` draws one, its foot's middle at (0, 0); `party` is how long the feast has lasted (ms), or -1. */
  draw(ctx: CanvasRenderingContext2D, now: number, dpr: number, look: string, still: boolean, party: number, paint: (ctx: CanvasRenderingContext2D, k: Kept) => void): void {
    if (!this.kept.length) return;
    const { gap, h } = this;
    const top = h * 1.06;
    const cw = Math.ceil(gap * dpr);
    const ch = Math.ceil(h * 1.18 * dpr);
    const key = `${look}:${this.places}:${gap}:${h}:${dpr}`;
    if (key !== this.key) {
      this.key = key;
      this.painted = 0;
      this.picture.width = cw * this.places;
      this.picture.height = ch;
    }
    const off = this.painted < this.kept.length ? this.picture.getContext('2d') : null;
    for (; off && this.painted < this.kept.length; this.painted++) {
      off.setTransform(dpr, 0, 0, dpr, this.painted * cw + (gap * dpr) / 2, top * dpr);
      paint(off, this.kept[this.painted]!);
    }
    this.kept.forEach((k, n) => {
      if (!k.stood) return;
      const since = (now - k.stood) / LAND_MS;
      const give = still || since >= 1 ? 0 : Math.sin(clamp01(since) * Math.PI) * 0.12;
      const hop = still || party < 0 ? 0 : Math.sin(clamp01((party - n * 40) / HOP_MS) * Math.PI);
      const { x, y } = this.spot(n);
      const wide = gap * (1 + give * 0.6 - hop * 0.05);
      const high = h * 1.18 * (1 - give + hop * 0.08);
      ctx.drawImage(this.picture, n * cw, 0, cw, ch, x - wide / 2, y - high * (top / (h * 1.18)) - hop * h * 0.34, wide, high);
    });
  }

  /** A few golden sparks round where the `n`th landed. */
  sparks(n: number, spark: (x: number, y: number, angle: number) => void): void {
    const { x, y } = this.spot(n);
    for (let i = 0; i < 5; i++) spark(x + Math.cos((i / 5) * TAU) * this.gap * 0.3, y - this.h * 0.55, -Math.PI / 2 + (i - 2) * 0.5);
  }
}
