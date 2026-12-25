import { clamp } from '../../kit/canvas';

/**
 * A long thing's spine as it bends: a line from `from` to `to` (-1 to 1 along the thing, `half` pixels to a unit) that
 * turns along its length, partly everywhere and partly at one place, the crease. `at(u, v)` is the place `u` along it
 * and `v` pixels to its lower side, so whatever is drawn on the straight thing (its edges, its seeds, its light)
 * bends with it. Nothing is made while drawing.
 */
const N = 72;

export class Curve {
  private readonly xs = new Float32Array(N + 1);
  private readonly ys = new Float32Array(N + 1);
  private readonly turns = new Float32Array(N + 1);
  private from = -1;
  private span = 2;
  half = 100;
  /** What `at` wrote last. */
  x = 0;
  y = 0;
  turn = 0;

  /**
   * `angle`: how far each half turns from the crease, in radians (its ends down when above 0). `hinge` 0 to 1: how much
   * of that is at the crease itself. The longer side keeps the more level, and the whole hangs about its own middle.
   */
  bend(half: number, angle: number, crease = 0, hinge = 0.3, from = -1, to = 1): this {
    this.from = from; this.span = to - from; this.half = half;
    const { xs, ys, turns } = this;
    const total = angle * 2;
    const c = clamp((crease - from) / this.span, 0, 1);
    const w = 0.09;
    const share = (t: number) => {
      const k = clamp((t - c) / w + 0.5, 0, 1);
      return (1 - hinge) * t + hinge * k * k * (3 - 2 * k);
    };
    const lean = total * (share(c) + (c - 0.5) * (1 - hinge) * 0.5 + (0.5 - c) * 0.9);
    let x = 0; let y = 0; let sum = 0;
    const step = (this.span * half) / N;
    for (let i = 0; i <= N; i++) {
      const a = total * share(i / N) - lean;
      turns[i] = a;
      if (i) {
        const m = (a + turns[i - 1]!) / 2;
        x += Math.cos(m) * step; y += Math.sin(m) * step;
      }
      xs[i] = x; ys[i] = y; sum += y;
    }
    // about the place `u` = 0 across, and about its mean height, so it is neither thrown up nor dropped as it bends
    const mid = clamp((0 - from) / this.span, 0, 1) * N;
    const j = Math.min(N - 1, Math.floor(mid));
    const ox = xs[j]! + (xs[j + 1]! - xs[j]!) * (mid - j);
    const oy = sum / (N + 1);
    for (let i = 0; i <= N; i++) { xs[i] = xs[i]! - ox; ys[i] = ys[i]! - oy; }
    return this;
  }

  at(u: number, v: number): this {
    const p = ((u - this.from) / this.span) * N;
    const i = clamp(Math.floor(p), 0, N - 1);
    const k = p - i;
    // past an end it goes on straight (`k` outside 0 to 1)
    const a = this.turns[i]! + (this.turns[i + 1]! - this.turns[i]!) * clamp(k, 0, 1);
    this.turn = a;
    this.x = this.xs[i]! + (this.xs[i + 1]! - this.xs[i]!) * k - Math.sin(a) * v;
    this.y = this.ys[i]! + (this.ys[i + 1]! - this.ys[i]!) * k + Math.cos(a) * v;
    return this;
  }
}
