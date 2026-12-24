import { TAU, clamp, clamp01 } from './canvas';
import { blinkAt, drawFriend, newFace, type FriendId } from './cast';

/**
 * Who stands by and watches (D-212): the cast's friends, on their own or in rows beside a road or a path, and a string
 * of small flags over the start. None of it counts for anything: no points, nothing to miss, nothing in the way.
 * Nothing is made while drawing but the picture.
 */

type G = CanvasRenderingContext2D;

/** What a friend who watches feels: `joy` 0 to 1 (a hop and a smile), `gasp` at a hit; `still` for reduced motion. */
export interface Feeling { now: number; still: boolean; joy: number; gasp: boolean }

const face = newFace();
/** How high a friend is off the ground at this moment, 0 to 1. */
export const hopAt = (f: Readonly<Feeling>, key: number): number => (f.still ? 0 : Math.abs(Math.sin(f.now / 165 + key * 1.3)) * (f.gasp ? 0 : f.joy));

/** One friend who watches, its body's middle at (x, y) when it stands, looking (`lookX`, `lookY`) with its shadow under it; `key` keeps two from blinking and hopping together. */
export function drawWatcher(g: G, id: FriendId, x: number, y: number, u: number, key: number, f: Readonly<Feeling>, lookX: number, lookY: number, shade: string) {
  const joy = f.gasp ? 0 : f.joy;
  const hop = hopAt(f, key);
  face.blink = blinkAt(f.now, key * 0.7);
  face.mood = f.gasp ? 2 : joy > 0.1 ? 1 : 0.4;
  face.lookX = clamp(lookX, -1, 1);
  face.lookY = clamp(lookY, -1, 1);
  face.stretch = f.still ? 1 : 1 + (hop - 0.45 * joy) * 0.18;
  g.fillStyle = shade;
  g.beginPath(); g.ellipse(x, y + u, u * (0.95 - hop * 0.2), u * 0.25, 0, 0, TAU); g.fill();
  drawFriend(g, id, x, y - hop * u * 0.65, u, face, f.still ? 0 : f.now);
}

/** What is on screen of a road or a path that runs up it, and its two sides. */
export interface Way { x0: number; x1: number; y0: number; y1: number; left: number; right: number; cell: number }
/** What the friends beside it see: the one who drives or runs (on the screen), how glad they are of it (`cheer`, 1 to 0) and how far from it that reaches, in pixels. */
export interface Watched { now: number; still: boolean; x: number; y: number; cheer: number; gasp: boolean; won: boolean; near: number }
/** Where they stand along it, in the game's own measure: from `first` on every `dense` for the first `many` of a side, then every `far`; the other side's `shift` of a gap later. */
export interface Row { first: number; dense: number; many: number; far: number; shift: number; /** A friend's size in lanes, where there is room. */ size: number }

/** Smaller than this (half its width, in pixels) a friend is a speck: where there is no more room, nobody stands. */
const LEAST = 10;

/**
 * The friends along a road's two sides. `lay` says each frame where the road is; then `free` tells the scenery where a
 * bush or a tree would stand behind one of them (a green friend cannot be seen there), and `draw` draws them, whole on the screen.
 */
export class Watchers {
  private v!: Readonly<Way>;
  private zero = 0;
  private unit = 1;
  private readonly u = [0, 0];
  private readonly x = [0, 0];
  private readonly f: Feeling = { now: 0, still: false, joy: 0, gasp: false };

  constructor(private readonly who: readonly FriendId[], private readonly row: Readonly<Row>) {}

  /** `zero` is the height on the screen of the road's own start, `unit` the pixels to one of the row's measure. */
  lay(v: Readonly<Way>, zero: number, unit: number) {
    this.v = v; this.zero = zero; this.unit = unit;
    for (let side = 0; side < 2; side++) {
      const edge = side ? v.right : v.left;
      const room = side ? v.x1 - edge : edge - v.x0;
      const u = Math.min(v.cell * this.row.size, (room - v.cell * 0.05) / 2.2);
      this.u[side] = u < LEAST ? 0 : u;
      this.x[side] = edge + (side ? 1 : -1) * clamp(Math.min(room * 0.56, v.cell * 0.7), u * 1.1 + v.cell * 0.05, room - u * 1.1);
    }
  }
  private at(i: number, side: number): number {
    const { first, dense, many, far, shift } = this.row;
    return this.zero - this.unit * (i < many ? first + (i + side * shift) * dense : many * dense + (i - many + side * shift) * far);
  }
  /** The first one of a side that is at `y` or above it. */
  private from(y: number): number {
    const { dense, many, far } = this.row;
    const a = (this.zero - y) / this.unit;
    return a < many * dense ? Math.max(0, Math.floor(a / dense) - 1) : Math.max(0, many + Math.floor((a - many * dense) / far) - 1);
  }
  /** True where a round thing of radius `r` is behind none of them. */
  free(x: number, y: number, r: number): boolean {
    const side = x > this.v.left ? 1 : 0;
    const u = this.u[side]!;
    if (!u || Math.abs(x - this.x[side]!) > u + r) return true;
    const reach = u * 1.2 + r;
    for (let i = this.from(y + reach); ; i++) { const at = this.at(i, side); if (at < y - reach) return true; if (at < y + reach) return false; }
  }
  /** `extra` draws what one holds, before it is drawn. */
  draw(g: G, m: Readonly<Watched>, shade: string, except?: FriendId, extra?: (x: number, top: number, u: number, key: number, side: number, joy: number) => void) {
    const { v, f, who } = this;
    f.now = m.now; f.still = m.still; f.gasp = m.gasp;
    for (let side = 0; side < 2; side++) {
      const u = this.u[side]!; const x = this.x[side]!;
      if (!u) continue;
      for (let i = this.from(v.y1 + u * 2); ; i++) {
        const y = this.at(i, side);
        if (y < v.y0 - u * 2) break;
        if (y > v.y1 + u * 2) continue;
        const key = i * 2 + side;
        const far = Math.abs(y - m.y);
        f.joy = m.gasp ? 0 : m.won ? 1 : Math.max(clamp01(1.2 - far / m.near), m.cheer * clamp01(1.6 - far / (m.near * 2.2)));
        let id = who[key % who.length]!;
        // (the one who plays does not watch itself)
        if (id === except) id = who[(key + 3) % who.length]!;
        extra?.(x, y - hopAt(f, key) * u * 0.65, u, key, side, f.joy);
        drawWatcher(g, id, x, y, u, key, f, (m.x - x) / (v.cell * 1.5), (m.y - y) / (v.cell * 2.5), shade);
      }
    }
  }
}

/** A string of small flags over a way, hung from a post at (`a`, `y`) to one at (`b`, `y`): `sag` how deep it hangs, `n` how many, `long` a flag's length. */
export function drawFlags(g: G, a: number, b: number, y: number, sag: number, n: number, long: number, cell: number, post: string, colors: readonly [string, string, string], now: number, still: boolean) {
  const on = (t: number) => y + sag * 4 * t * (1 - t);
  g.strokeStyle = post; g.lineWidth = Math.max(1.5, cell * 0.033); g.lineCap = 'round';
  g.beginPath(); g.moveTo(a, y); g.quadraticCurveTo((a + b) / 2, y + sag * 2, b, y); g.stroke();
  const w = (b - a) / n;
  for (let c = 0; c < 3; c++) {
    g.fillStyle = colors[c]!;
    g.beginPath();
    for (let i = c; i < n; i += 3) {
      const t = (i + 0.5) / n; const x = a + (b - a) * t;
      const swing = still ? 0 : Math.sin(now / 420 + i * 0.7) * w * 0.16;
      g.moveTo(x - w * 0.42, on(t - 0.42 / n)); g.lineTo(x + w * 0.42, on(t + 0.42 / n)); g.lineTo(x + swing, on(t) + long); g.closePath();
    }
    g.fill();
  }
  const r = cell * 0.075;
  g.fillStyle = post;
  g.beginPath(); g.arc(a, y, r, 0, TAU); g.moveTo(b + r, y); g.arc(b, y, r, 0, TAU); g.fill();
}
